#!/usr/bin/env bash
# Print the verified tag object ID, never a mutable ref.
set -euo pipefail
tag=$1
commit=$2
ref="refs/tags/$tag"
fingerprint=AE701D7B27C3B5408D726FC693725AD4F6CA6F45
[[ "$commit" =~ ^[0-9a-f]{40}$ ]] || { echo "Expected the full approved commit ID" >&2; exit 1; }
git check-ref-format "$ref"
object=$(git rev-parse --verify "$ref")
test "$(git cat-file -t "$object")" = tag
test "$(git for-each-ref --format='%(objectname) %(tag) %(*objecttype) %(*objectname)' "$ref")" = "$object $tag commit $commit"
git merge-base --is-ancestor "$commit" origin/main

export GNUPGHOME
GNUPGHOME=$(mktemp -d)
trap 'rm -rf "$GNUPGHOME"' EXIT
gh api --hostname github.com --paginate users/dogitect/gpg_keys --jq '.[] | .raw_key // empty' |
  gpg --batch --import
for item in tag commit; do
  target=$commit
  if [ "$item" = tag ]; then target=$object; fi
  git "verify-$item" --raw "$target" 2> "$GNUPGHOME/status"
  grep -Fq "[GNUPG:] VALIDSIG $fingerprint " "$GNUPGHOME/status"
  if grep -Eq ' (EXPKEYSIG|EXPSIG|REVKEYSIG|KEYREVOKED) ' "$GNUPGHOME/status"; then exit 1; fi
done

# Rehearsals can verify signatures from before the PR convention. Never issue a pushable ID.
if [[ "$#" == 3 && "$3" == --historical ]]; then exit 0; fi
test "$#" = 2
test "$(git rev-parse HEAD)" = "$commit"
test "v$(jq -er .version theme/package.json)" = "$tag"
test "v$(jq -er '.dependencies["@dogitect/astro-hermit"]' starter/package.json)" = "$tag"

# Read the signed message verbatim. Git's subject formatter folds line breaks.
raw=$(git cat-file tag "$object")
message=${raw#*$'\n\n'}
subject=${message%%$'\n'*}
pr=${subject##*#}
if ! [[ "$pr" =~ ^[1-9][0-9]*$ && "$message" == "Publish $tag from PR #$pr"$'\n-----BEGIN PGP SIGNATURE-----\n'* ]]; then
  echo "Expected one signed line naming $tag and the merged PR" >&2
  exit 1
fi
test "$(git rev-parse "$ref")" = "$object"
repo=dogitect/astro-hermit
gh api --hostname github.com "repos/$repo/pulls/$pr" |
  jq -se --arg sha "$commit" --arg repo "$repo" --argjson pr "$pr" '
    length == 1 and (.[0] | .number == $pr and .merged == true and
      .base.repo.full_name == $repo and .base.ref == "main" and
      .head.repo.full_name == $repo and .head.sha == $sha and .merge_commit_sha == $sha)
  ' > /dev/null || { echo "PR #$pr did not integrate this exact commit into main" >&2; exit 1; }
printf '%s\n' "$object"

#!/usr/bin/env bash
# The name in the signed tag object matters as much as the ref that points to it.
set -euo pipefail
tag=$1
commit=$2
ref="refs/tags/$tag"
fingerprint=AE701D7B27C3B5408D726FC693725AD4F6CA6F45
test "$(git check-ref-format "$ref" && git cat-file -t "$ref")" = tag
test "$(git for-each-ref --format='%(tag)' "$ref")" = "$tag"
test "$(git rev-parse "$ref^{commit}")" = "$commit"
git merge-base --is-ancestor "$commit" origin/main

export GNUPGHOME
GNUPGHOME=$(mktemp -d)
trap 'rm -rf "$GNUPGHOME"' EXIT
curl -fsS --max-time 30 --retry 2 https://github.com/dogitect.gpg | gpg --batch --import
for item in tag commit; do
  object=$commit
  if [ "$item" = tag ]; then object=$ref; fi
  git "verify-$item" --raw "$object" 2> "$GNUPGHOME/status"
  grep -F "[GNUPG:] VALIDSIG $fingerprint " "$GNUPGHOME/status"
  if grep -Eq ' (EXPKEYSIG|EXPSIG|REVKEYSIG|KEYREVOKED) ' "$GNUPGHOME/status"; then exit 1; fi
done
echo "object=$(git rev-parse "$ref")" >> "$GITHUB_OUTPUT"

#!/usr/bin/env bash
# Run locally only after publication approval for this tag and full commit ID.
set -euo pipefail
if [[ "$#" != 2 ]]; then echo 'Usage: push-tag.sh <approved-tag> <approved-commit>' >&2; exit 1; fi
tag=$1
sha=$2
repo=dogitect/astro-hermit
remote=$(git remote get-url --push --all origin)
[[ "$remote" == "git@github.com:$repo.git" || "$remote" == "https://github.com/$repo.git" ]] || { echo "Unexpected push destination" >&2; exit 1; }
test "$(git branch --show-current)" = main
changes=$(git status --porcelain)
test -z "$changes" || { echo "Start from a clean main checkout" >&2; exit 1; }
test "$(git rev-parse origin/main)" = "$sha"
object=$(bash .github/release/verify-tag.sh "$tag" "$sha")
[[ "$object" =~ ^[0-9a-f]{40}$ ]] || exit 1
node .github/release/notes.mjs --check
printf '\n'
refs=$(gh api --hostname github.com "repos/$repo/git/matching-refs/tags/$tag")
jq -se --arg ref "refs/tags/$tag" '
  length == 1 and (.[0] | type == "array" and all(.[]; (.ref | type == "string") and .ref != $ref))
' <<< "$refs" > /dev/null || { echo "Cannot confirm that the tag is unused" >&2; exit 1; }
main=$(gh api --hostname github.com "repos/$repo/git/ref/heads/main" --jq .object.sha)
test "$main" = "$sha" || { echo "Remote main differs from the approved revision" >&2; exit 1; }

# Pin both sides of the refspec and override push.followTags even on a configured workstation.
git push --no-follow-tags origin "$object:refs/tags/$tag"
TAG_OBJECT=$object GITHUB_REF_NAME=$tag GITHUB_SHA=$sha bash .github/release/check-remote.sh

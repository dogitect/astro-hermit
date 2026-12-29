#!/usr/bin/env bash
# Refuse a stale revision, a moved tag or an indirect target, including on re-runs.
set -euo pipefail
repo=repos/dogitect/astro-hermit/git
[[ "$GITHUB_SHA" =~ ^[0-9a-f]{40}$ && "$TAG_OBJECT" =~ ^[0-9a-f]{40}$ ]] || exit 1
ref="tags/$GITHUB_REF_NAME"
remote=$(gh api --hostname github.com "$repo/ref/$ref" --jq '[.ref,.object.type,.object.sha] | join(" ")')
test "$remote" = "refs/$ref tag $TAG_OBJECT" || { echo "Remote tag object differs" >&2; exit 1; }
target=$(gh api --hostname github.com "$repo/tags/$TAG_OBJECT" --jq '[.sha,.tag,.object.type,.object.sha] | join(" ")')
test "$target" = "$TAG_OBJECT $GITHUB_REF_NAME commit $GITHUB_SHA" || { echo "Tag target differs" >&2; exit 1; }
main=$(gh api --hostname github.com "$repo/ref/heads/main" --jq .object.sha)
test "$main" = "$GITHUB_SHA" || { echo "Remote main differs from the release revision" >&2; exit 1; }

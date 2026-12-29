#!/usr/bin/env bash
set -euo pipefail
ref="refs/tags/$GITHUB_REF_NAME"
test -n "$TAG_OBJECT"
test -n "$GITHUB_SHA"
refs=$(git ls-remote --exit-code https://github.com/dogitect/astro-hermit.git "$ref" "$ref^{}")
test "$refs" = "$(printf '%s\t%s\n%s\t%s^{}' "$TAG_OBJECT" "$ref" "$GITHUB_SHA" "$ref")"

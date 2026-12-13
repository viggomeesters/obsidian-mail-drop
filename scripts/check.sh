#!/bin/sh
# Single check entrypoint: run locally and by .githooks/pre-push.
# Shared Obsidian plugin checks first, then this repository's own verify chain
# (lint, tests, build, native receiver build and review checks). The native
# receiver is built and self-tested on macOS only; elsewhere the run says
# NOT VERIFIED for that part and checks the plugin.
set -eu
cd "$(dirname "$0")/.."
./scripts/check-obsidian.sh "$@"
npm run verify

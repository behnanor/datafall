#!/bin/sh
# Builds and runs the save carry-over check. Usage: sh tools/save-check/save-check.sh [extra-save.json ...]
cd "$(dirname "$0")/../.." || exit 1
npx esbuild tools/save-check/run-save-check.ts --bundle --platform=node --outfile=tools/save-check/.save-check.cjs --define:import.meta.env='{}' \
  --alias:@=./client/src --alias:@assets=./attached_assets --loader:.mp3=empty --loader:.png=empty --loader:.css=empty --log-level=error \
  && node tools/save-check/.save-check.cjs "$@"

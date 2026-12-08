#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
output_path="${1:?usage: package-lambda.sh OUTPUT_ZIP}"
staging_dir="$(mktemp -d)"

cleanup() {
  rm -r "$staging_dir"
}

trap cleanup EXIT

mkdir -p "$staging_dir/backend/src" "$staging_dir/agent"
cp "$repo_root/backend/infra/lambda-package.json" "$staging_dir/package.json"
cp "$repo_root/backend/infra/lambda-entry.mjs" "$staging_dir/lambda.mjs"
cp "$repo_root/backend/src/"*.mjs "$staging_dir/backend/src/"
cp "$repo_root/agent/training-coach.js" "$staging_dir/agent/"
cp "$repo_root/agent/training-coach-boundary.json" "$staging_dir/agent/"
cp "$repo_root/agent/training-coach-evals.json" "$staging_dir/agent/"
cp "$repo_root/agent/training-coach-source-catalog.json" "$staging_dir/agent/"

(cd "$staging_dir" && npm install --omit=dev --ignore-scripts --no-package-lock)
mkdir -p "$(dirname "$output_path")"
(cd "$staging_dir" && zip -qr "$output_path" package.json lambda.mjs node_modules backend agent)

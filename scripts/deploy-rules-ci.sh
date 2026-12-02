#!/usr/bin/env bash
# Deploys firestore.rules and firestore.indexes.json to the live project (`--project live` in
# .firebaserc) from GitHub Actions, signed in as a service account (ADR-0013).
#
# The key comes from the FIREBASE_SERVICE_ACCOUNT secret (the service account's JSON key). It is
# written to the runner's temp folder only for the deploy and removed afterwards, whatever happens.
#
# Usage: deploy-rules-ci.sh [--optional]
#   --optional  With no key, warn and exit 0, so the site still deploys before the owner has added
#               the secret. Without it (the manual workflow) a missing key fails the run.
set -euo pipefail

if [[ -z "${FIREBASE_SERVICE_ACCOUNT:-}" ]]; then
  if [[ "${1:-}" == "--optional" ]]; then
    echo "::warning title=Firestore rules not deployed::Add the FIREBASE_SERVICE_ACCOUNT secret to deploy them with the site (docs/architecture/deployment.md)."
    exit 0
  fi
  echo "::error title=Missing secret::FIREBASE_SERVICE_ACCOUNT is not set (docs/architecture/deployment.md)."
  exit 1
fi

key_file="$(mktemp "${RUNNER_TEMP:-/tmp}/firebase-sa-XXXXXX.json")"
trap 'rm -f "$key_file"' EXIT
# printf, not echo: the key holds escaped newlines that must reach the file unchanged.
printf '%s' "$FIREBASE_SERVICE_ACCOUNT" > "$key_file"
chmod 600 "$key_file"

GOOGLE_APPLICATION_CREDENTIALS="$key_file" npm run deploy:rules -- --non-interactive

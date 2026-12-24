#!/bin/bash
# Runs the backend Go tests with the ginkgo CLI pinned in tests/backend/go.mod.
# Infra values come from tests/backend/infra.env (written by backend-infra-standalone.sh);
# env vars already set win. All arguments go to ginkgo, e.g. --focus, --junit-report.
# LABEL_FILTER  ginkgo label filter (default: standalone)
set -euo pipefail
# A FLEET_REPO_DIR given by the caller is relative to the caller's directory
[ -z "${FLEET_REPO_DIR:-}" ] || FLEET_REPO_DIR="$(cd "${FLEET_REPO_DIR}" && pwd)"
cd "$(dirname "$0")/../backend"

if [ -f infra.env ]; then
  while IFS='=' read -r k v; do
    [ -n "${!k+x}" ] || export "${k}=${v}"
  done < infra.env
fi
: "${FLEET_REPO_DIR:?run backend-infra-standalone.sh first, or set FLEET_REPO_DIR}"
export FLEET_REPO_DIR

rm -f go.work go.work.sum
go work init . "${FLEET_REPO_DIR}"
exec go tool ginkgo -v --label-filter="${LABEL_FILTER:-standalone}" "$@" .

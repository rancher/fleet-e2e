#!/bin/bash
# Infra for the backend Go tests, Fleet standalone (README steps 2-5):
# Fleet checkout at FLEET_VER, k3d clusters, Fleet install, downstream registration.
# Writes tests/backend/infra.env, read by backend-run.sh.
#
# FLEET_VER, K3S_VER, FLEET_E2E_DS_CLUSTER_COUNT  required
# FLEET_DIR    existing Fleet checkout at FLEET_VER (CI); when unset, a worktree
#              <FLEET_CLONE>-<FLEET_VER> of FLEET_CLONE is used or added
# FLEET_CLONE  rancher/fleet clone (default: fleet next to this repository)
# WITH_GIT_SERVER, WITH_HELM_REGISTRY  true: also set up the test git server / ChartMuseum
set -euo pipefail

: "${FLEET_VER:?}" "${K3S_VER:?}" "${FLEET_E2E_DS_CLUSTER_COUNT:?}"
export FLEET_E2E_DS_CLUSTER_COUNT
E2E_TESTS="$(cd "$(dirname "$0")/.." && pwd)"

if [ -z "${FLEET_DIR:-}" ]; then
  FLEET_CLONE="${FLEET_CLONE:-${E2E_TESTS}/../../fleet}"
  FLEET_DIR="${FLEET_CLONE}-${FLEET_VER}"
  if [ ! -d "${FLEET_DIR}" ]; then
    git -C "${FLEET_CLONE}" fetch origin tag "${FLEET_VER}"
    git -C "${FLEET_CLONE}" worktree add --detach "${FLEET_DIR}" "${FLEET_VER}"
  fi
fi
FLEET_DIR="$(cd "${FLEET_DIR}" && pwd)"
git -C "${FLEET_DIR}" describe --tags --exact-match --match "${FLEET_VER}"
cd "${FLEET_DIR}"

export k3d_args="--servers 1 --network fleet --image docker.io/rancher/k3s:${K3S_VER}"
./dev/setup-k3d
./dev/setup-k3ds-downstream

./.github/scripts/deploy-fleet.sh "rancher/fleet:${FLEET_VER}" "rancher/fleet-agent:${FLEET_VER}"

./dev/setup-fleet-managed-downstream
timeout 300 bash -c 'until [[ $(kubectl get clusters.fleet.cattle.io -n fleet-default | grep -c "1/1") -eq ${FLEET_E2E_DS_CLUSTER_COUNT} ]]; do sleep 2; done'
kubectl label clusters.fleet.cattle.io -n fleet-default --all env=test

# Test git server and ChartMuseum in the upstream cluster, set up the way Fleet's e2e CI does
GIT_HTTP_USER=fleet-ci
GIT_HTTP_PASSWORD=foo
CI_OCI_CERTS_DIR="${FLEET_DIR}/FleetCI-RootCA"
if [ "${WITH_GIT_SERVER:-false}" = true ] || [ "${WITH_HELM_REGISTRY:-false}" = true ]; then
  ./.github/scripts/create-zot-certs.sh FleetCI-RootCA
  ./.github/scripts/create-secrets.sh FleetCI-RootCA
  GIT_HTTP_PASSWORD="${GIT_HTTP_PASSWORD}" FORCE_GIT_SERVER_BUILD=yes ./dev/import-images-tests-k3d
  CI_OCI_CERTS_DIR="${CI_OCI_CERTS_DIR}" go run ./e2e/testenv/infra setup \
    --git-server="${WITH_GIT_SERVER:-false}" --helm-registry="${WITH_HELM_REGISTRY:-false}"
fi

DOWNSTREAM=""
[ "${FLEET_E2E_DS_CLUSTER_COUNT}" -gt 0 ] && DOWNSTREAM=k3d-downstream1
cat > "${E2E_TESTS}/backend/infra.env" <<EOF
FLEET_REPO_DIR=${FLEET_DIR}
FLEET_E2E_DS_CLUSTER_COUNT=${FLEET_E2E_DS_CLUSTER_COUNT}
FLEET_E2E_CLUSTER_DOWNSTREAM=${DOWNSTREAM}
GIT_HTTP_USER=${GIT_HTTP_USER}
GIT_HTTP_PASSWORD=${GIT_HTTP_PASSWORD}
CI_OCI_CERTS_DIR=${CI_OCI_CERTS_DIR}
EOF
cat "${E2E_TESTS}/backend/infra.env"

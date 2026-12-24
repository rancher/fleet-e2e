# Backend (Go) tests

Fleet tests written in Go with Ginkgo. They talk to the clusters with `kubectl`; there is no browser and no UI. The Cypress UI tests live in `tests/cypress/` and are unrelated.

## How it works

Nothing from Fleet is copied into this repository. Everything comes from the public `rancher/fleet` repository, checked out at the tag of the Fleet version under test. A tag never moves, so scripts, charts and helpers are fixed for that version.

| From the Fleet checkout | Used for |
|---|---|
| `dev/setup-k3d`, `dev/setup-k3ds-downstream` | create the k3d clusters |
| `.github/scripts/deploy-fleet.sh` | install Fleet with Helm, the same way Fleet's own CI does |
| `dev/setup-fleet-managed-downstream` | register the downstream clusters |
| `charts/` | the Fleet charts that get installed |
| `e2e/testenv`, `pkg/apis` | Go test helpers and Fleet types used by the tests |

Fleet images are the released ones (`rancher/fleet:v<version>`, `rancher/fleet-agent:v<version>`), so nothing is built.

Two scripts in `tests/scripts/`, infra and tests kept apart:

| Script | Does |
|---|---|
| `backend-infra-standalone.sh` | steps 2-6 below, then writes `tests/backend/infra.env` (Fleet folder, downstream count and context, git server credentials, certs folder) |
| `backend-run.sh` | reads `infra.env`, writes `go.work` linking this module to the Fleet checkout, runs `go tool ginkgo` (version pinned in `go.mod`). Every argument goes to ginkgo |

`infra.env`, `go.work` and `go.work.sum` are git-ignored. Tests are selected with Ginkgo labels: `standalone` (Fleet without Rancher) and `rancher`.

## Run locally (Fleet standalone)

Needs `docker`, `k3d`, `kubectl`, `helm`, `jq`, `git`, `go`, and a clone of `https://github.com/rancher/fleet` next to this repository (`../fleet`). Fleet is used from a worktree of that clone at the tested tag; the clone itself is not changed.

`dev/setup-k3d` binds host ports 443, 8080-8082, 4343 and 36443. Stop anything that already uses them, for example a host k3s running Rancher.

### Two calls

From this repository (fleet-e2e). Infra:

```bash
FLEET_VER=v0.17.1 K3S_VER=v1.36.8-k3s1 FLEET_E2E_DS_CLUSTER_COUNT=1 \
  tests/scripts/backend-infra-standalone.sh
```

Fleet clone elsewhere: add `FLEET_CLONE=/path/to/fleet`. Existing checkout at the tag, no worktree: add `FLEET_DIR=/path/to/checkout`.

Test git server and ChartMuseum (Helm registry) are not deployed by default. Add one or both:

```bash
WITH_GIT_SERVER=true WITH_HELM_REGISTRY=true FLEET_VER=v0.17.1 K3S_VER=v1.36.8-k3s1 FLEET_E2E_DS_CLUSTER_COUNT=1 \
  tests/scripts/backend-infra-standalone.sh
```

Both run in the upstream cluster, namespace `default`: git server on ports 8080 (HTTP) and 4343 (HTTPS), user `fleet-ci`, password `foo`; ChartMuseum on 8081 with the `sleeper-chart` already uploaded. The Zot OCI registry is not set up in this round. OCI registry tests are planned against SUSE Private Registry (Harbor) instead, which serves the same purpose.

Tests, as often as needed on the same infra:

```bash
tests/scripts/backend-run.sh
tests/scripts/backend-run.sh --focus='local cluster'
tests/scripts/backend-run.sh --dry-run
tests/scripts/backend-run.sh --junit-report=junit.xml
LABEL_FILTER='standalone && smoke' tests/scripts/backend-run.sh
```

The label filter comes from `LABEL_FILTER` (default `standalone`); a `--label-filter` argument overrides it. A value from `infra.env` can be overridden with an env var, e.g. `FLEET_E2E_CLUSTER_DOWNSTREAM= tests/scripts/backend-run.sh`. A relative `--junit-report` path is relative to `tests/backend`.

Clean up with step 8.

### Step by step

1. From this repository (fleet-e2e), set the versions and the downstream cluster count. The K3s version must be in `catalog.cattle.io/kube-version` of `charts/fleet/Chart.yaml`:

   ```bash
   export E2E_DIR="${PWD}"
   export FLEET_CLONE="${PWD}/../fleet"
   export FLEET_VER=v0.17.1
   export K3S_VER=v1.36.8-k3s1
   export FLEET_E2E_DS_CLUSTER_COUNT=1
   export FLEET_WT="${FLEET_CLONE}-${FLEET_VER}"
   ```

2. Add a worktree at the tag and enter it. Skip `worktree add` if it already exists:

   ```bash
   git -C "${FLEET_CLONE}" fetch origin tag "${FLEET_VER}"
   git -C "${FLEET_CLONE}" worktree add --detach "${FLEET_WT}" "${FLEET_VER}"
   cd "${FLEET_WT}"
   ```

3. Create the clusters, one node each (`dev/setup-k3d` makes 3 upstream nodes for Fleet's sharding tests, `--servers 1` overrides it):

   ```bash
   export k3d_args="--servers 1 --network fleet --image docker.io/rancher/k3s:${K3S_VER}"
   ./dev/setup-k3d
   ./dev/setup-k3ds-downstream
   ```

4. Install Fleet with the released images:

   ```bash
   ./.github/scripts/deploy-fleet.sh "rancher/fleet:${FLEET_VER}" "rancher/fleet-agent:${FLEET_VER}"
   ```

5. Register the downstream clusters, wait until all show `1/1`, label them:

   ```bash
   ./dev/setup-fleet-managed-downstream
   timeout 300 bash -c 'until [[ $(kubectl get clusters.fleet.cattle.io -n fleet-default | grep -c "1/1") -eq ${FLEET_E2E_DS_CLUSTER_COUNT} ]]; do sleep 2; done'
   kubectl label clusters.fleet.cattle.io -n fleet-default --all env=test
   ```

6. Optional: test git server and ChartMuseum. Skip the last flag you don't need:

   ```bash
   ./.github/scripts/create-zot-certs.sh FleetCI-RootCA
   ./.github/scripts/create-secrets.sh FleetCI-RootCA
   GIT_HTTP_PASSWORD=foo FORCE_GIT_SERVER_BUILD=yes ./dev/import-images-tests-k3d
   CI_OCI_CERTS_DIR="${FLEET_WT}/FleetCI-RootCA" go run ./e2e/testenv/infra setup --git-server=true --helm-registry=true
   ```

7. Run the tests:

   ```bash
   FLEET_REPO_DIR="${FLEET_WT}" FLEET_E2E_CLUSTER_DOWNSTREAM=k3d-downstream1 \
     GIT_HTTP_USER=fleet-ci GIT_HTTP_PASSWORD=foo CI_OCI_CERTS_DIR="${FLEET_WT}/FleetCI-RootCA" \
     "${E2E_DIR}/tests/scripts/backend-run.sh"
   ```

8. Clean up (upstream and all downstream clusters; the worktree stays for the next run):

   ```bash
   k3d cluster delete upstream $(k3d cluster list -o json | jq -r '.[].name | select(startswith("downstream"))')
   ```

## Variables

| Variable | Read by | Default | Meaning |
|---|---|---|---|
| `FLEET_VER`, `K3S_VER`, `FLEET_E2E_DS_CLUSTER_COUNT` | infra | none, required | Fleet tag, K3s image tag, number of downstream clusters |
| `FLEET_CLONE` | infra | `../fleet` | rancher/fleet clone, the worktree is `<FLEET_CLONE>-<FLEET_VER>` |
| `FLEET_DIR` | infra | empty | existing Fleet checkout at `FLEET_VER`, used instead of a worktree (CI) |
| `WITH_GIT_SERVER`, `WITH_HELM_REGISTRY` | infra | `false` | `true`: also deploy the test git server / ChartMuseum |
| `GIT_HTTP_USER`, `GIT_HTTP_PASSWORD` | tests | from `infra.env` | git server credentials (`fleet-ci` / `foo`) |
| `CI_OCI_CERTS_DIR` | tests | from `infra.env` | folder with the test CA and git server / ChartMuseum certs |
| `FLEET_REPO_DIR` | tests | from `infra.env` | Fleet checkout or worktree |
| `LABEL_FILTER` | tests | `standalone` | Ginkgo label filter, e.g. `rancher` or `standalone && smoke` |
| `FLEET_E2E_DS_CLUSTER_COUNT` | tests | from `infra.env`, else `0` | number of downstream clusters that must be ready before tests start |
| `FLEET_E2E_CLUSTER_DOWNSTREAM` | tests | from `infra.env`, else empty | kube context of one downstream cluster; when set, workloads are also checked there |
| `FLEET_E2E_CLUSTER` | tests | `k3d-upstream` | kube context of the upstream cluster |
| `FLEET_E2E_NS` | tests | `fleet-local` | namespace of the local cluster |
| `FLEET_E2E_NS_DOWNSTREAM` | tests | `fleet-default` | namespace of the downstream clusters |

## CI

`.github/workflows/backend-go-standalone.yaml` runs one job per Fleet minor line (0.14 to 0.18) as a matrix, each with a K3s version inside that line's supported range. Dispatch input `lane` runs all lines or one; with one lane, `fleet_version` (exact tag, e.g. `0.17.2-rc.1`) and `k3s_version` override the defaults. A minor line resolves to its newest published release. Checkboxes `with_git_server` and `with_helm_registry` (default off) also deploy the test git server and ChartMuseum in every lane.

Each job calls `.github/workflows/master-backend-go-standalone.yaml`: shallow clone of `rancher/fleet` at the tag, then the same two scripts as locally (`FLEET_DIR=fleet`). The JUnit report is uploaded as an artifact.

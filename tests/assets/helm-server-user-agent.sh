#!/bin/bash
# Deploy (default) or delete the plain HTTP Helm repository used by the Fleet User-Agent test.
set -euo pipefail

MANIFEST="$PWD/assets/helm-server-user-agent.yaml"

if [ "${1:-apply}" = "delete" ]; then
  echo "Deleting the user-agent Helm repository"
  kubectl delete helmops.fleet.cattle.io test-fleet-user-agent -n fleet-local --ignore-not-found --wait=false
  kubectl delete namespace fleet-ua-test --ignore-not-found --wait=false
  exit 0
fi

# Start from a fresh namespace so the nginx access log holds no requests from a previous run.
echo "Removing any leftover user-agent Helm repository"
kubectl delete helmops.fleet.cattle.io test-fleet-user-agent -n fleet-local --ignore-not-found
kubectl delete namespace fleet-ua-test --ignore-not-found --wait=true --timeout=180s

echo "Deploying the user-agent Helm repository"
kubectl apply -f "$MANIFEST"
kubectl -n fleet-ua-test rollout status deployment/nginx-ua-helm-repo --timeout=180s

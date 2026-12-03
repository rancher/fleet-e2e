#!/usr/bin/env bash
# Create the QASE run of a CI lane under a milestone, so the reporter only appends results to it.
# cypress-qase-reporter has no milestone setting, hence the run is created here through the API.
#
# Milestone: only when MILESTONE is set (2.15.4 or v2.15.4). Empty = exit; the reporter creates the run without a milestone.
# The milestone is created in QASE when missing. One that cannot be found/created never fails the job: the run is simply
# not created here and the reporter creates it as before (no milestone).
#
# Env: QASE_API_TOKEN, MILESTONE, RUN_TITLE, RUN_DESCRIPTION
# Writes qase_run_id to $GITHUB_OUTPUT / QASE_TESTOPS_RUN_ID to $GITHUB_ENV, and a block to $GITHUB_STEP_SUMMARY.

set -euo pipefail
shopt -s inherit_errexit

QASE_PROJECT_CODE="${QASE_PROJECT_CODE:-FLEET}"
API="https://api.qase.io/v1"

summary() { echo -e "$*" >> "${GITHUB_STEP_SUMMARY:-/dev/stderr}"; }
skip() { # skip <reason>: report and carry on without milestone
  echo "::warning::QASE milestone: $*"
  summary "\n### QASE Milestone\nNot set: $*"
  exit 0
}

[[ -n "${QASE_API_TOKEN:-}" ]] || skip "QASE_API_TOKEN is not set"

qase() { # qase <path> [curl args...]
  local path=$1; shift
  curl --silent --show-error --fail -H "Token: ${QASE_API_TOKEN}" -H "Accept: application/json" \
    "$@" "${API}/${path}"
}

MILESTONE="${MILESTONE:-}"
MILESTONE="${MILESTONE//[[:space:]]/}"
[[ -n "$MILESTONE" ]] || exit 0
title="v${MILESTONE#v}"
milestone_note=""

find_milestone() { # find_milestone <title> -> id or empty (exact title match, paginated)
  local offset=0 page id count
  while :; do
    page=$(qase "milestone/${QASE_PROJECT_CODE}?limit=100&offset=${offset}") || return 1
    id=$(jq -r --arg t "$1" '[.result.entities[] | select(.title == $t) | .id][0] // empty' <<<"$page")
    if [[ -n "$id" ]]; then echo "$id"; return 0; fi
    count=$(jq '.result.entities | length' <<<"$page")
    [[ "$count" -lt 100 ]] && return 0
    offset=$((offset + 100))
  done
}

milestone_id=$(find_milestone "$title") || skip "QASE milestone lookup failed"
if [[ -z "$milestone_id" ]]; then
  # Milestone not in QASE yet: create it. Lanes of the same minor can start
  # together, so on failure look it up again before giving up.
  milestone_id=$(qase "milestone/${QASE_PROJECT_CODE}" -X POST -H "Content-Type: application/json" \
    --data "$(jq -n --arg t "$title" '{title: $t}')" | jq -r '.result.id // empty' || true)
  if [[ -z "$milestone_id" ]]; then
    milestone_id=$(find_milestone "$title" || true)
  else
    milestone_note=" (milestone created)"
  fi
fi
[[ -n "$milestone_id" ]] || skip "milestone '${title}' could not be found or created in QASE project ${QASE_PROJECT_CODE}"

[[ -n "${RUN_TITLE:-}" ]] || skip "RUN_TITLE is empty"
body=$(jq -n --arg title "${RUN_TITLE:-}" --arg desc "${RUN_DESCRIPTION:-}" \
  --argjson milestone_id "$milestone_id" \
  '{title: $title, description: $desc, milestone_id: $milestone_id, is_autotest: true, include_all_cases: false}')
run_id=$(qase "run/${QASE_PROJECT_CODE}" -X POST -H "Content-Type: application/json" --data "$body" \
  | jq -r '.result.id // empty') || skip "QASE run creation failed"
[[ -n "$run_id" ]] || skip "QASE run creation returned no id"

echo "qase_run_id=${run_id}" >> "${GITHUB_OUTPUT:-/dev/null}"
echo "QASE_TESTOPS_RUN_ID=${run_id}" >> "${GITHUB_ENV:-/dev/null}"
summary "\n### QASE Milestone\nRun ${run_id} created under milestone **${title}**${milestone_note}."

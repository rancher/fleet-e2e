#!/usr/bin/env bash
# Create the QASE case for each `qase(0, 'Fleet-XXX: title')` placeholder in the specs a PR changes and suggest the
# real ID on the PR as a one-click suggested change. Safe to re-run; never fails the job (problems are warnings).
# Env: QASE_API_TOKEN (required), QASE_PROJECT_CODE (default FLEET), SPEC_FILES, BASE_SHA, STEPS_FILE,
#      PR_NUMBER, GITHUB_REPOSITORY, PR_HEAD_SHA, PR_BODY, DRY_RUN=1, POST=0, QASE_API.

set -euo pipefail
shopt -s inherit_errexit

QASE_PROJECT_CODE="${QASE_PROJECT_CODE:-FLEET}"
API="${QASE_API:-https://api.qase.io/v1}"
DRY_RUN="${DRY_RUN:-0}"
POST="${POST:-1}"
STEPS_FILE="${STEPS_FILE:-}"
PR_NUMBER="${PR_NUMBER:-}"
PR_BODY="${PR_BODY:-}"
REPO="${GITHUB_REPOSITORY:-}"

summary_lines=()
note() { echo "$*"; summary_lines+=("$*"); }
finish() {
  if [[ ${#summary_lines[@]} -gt 0 ]]; then
    { echo -e "\n### QASE placeholders"; printf -- '- %s\n' "${summary_lines[@]}"; } >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
  fi
}
trap finish EXIT
skip() { echo "::warning::QASE placeholders: $*"; summary_lines+=("Skipped: $*"); exit 0; }

if [[ -n "${SPEC_FILES:-}" ]]; then
  mapfile -t specs < <(tr -s ' \n' '\n' <<<"$SPEC_FILES" | sed '/^$/d')
else
  mapfile -t specs < <(git diff --name-only --diff-filter=AM "${BASE_SHA:-origin/main}...HEAD" -- 'tests/cypress/e2e/**/*.spec.ts' 2>/dev/null || true)
fi

placeholders=()
for f in "${specs[@]}"; do
  [[ -f "$f" ]] || continue
  while IFS=: read -r ln _; do placeholders+=("$f:$ln"); done < <(grep -nE 'qase\(0,' "$f" || true)
done
if [[ ${#placeholders[@]} -eq 0 ]]; then
  echo "No qase(0, ...) placeholder in the changed specs, nothing to do."
  exit 0
fi

[[ -n "${QASE_API_TOKEN:-}" ]] || skip "QASE_API_TOKEN is not set (fork PR?)"

qase() {
  local path=$1; shift
  curl --silent --show-error --fail -H "Token: ${QASE_API_TOKEN}" -H "Accept: application/json" "$@" "${API}/${path}"
}

strip_prefix() { sed -E 's/^Fleet-[A-Za-z0-9]+:[[:space:]]*//' <<<"$1"; }

find_case() {
  local bare=$1 page
  page=$(qase "case/${QASE_PROJECT_CODE}?limit=100&search=$(jq -rn --arg s "$bare" '$s|@uri')") || return 1
  jq -r --arg t "$bare" '[.result.entities[] | select((.title | sub("^Fleet-[A-Za-z0-9]+:[[:space:]]*"; "")) == $t) | .id][0] // empty' <<<"$page"
}

steps_json() {
  if [[ -z "$STEPS_FILE" || ! -f "$STEPS_FILE" ]]; then echo "[]"; return; fi
  awk '
    /^[[:space:]]*[0-9]+[.)][[:space:]]+/ { sub(/^[[:space:]]*[0-9]+[.)][[:space:]]+/, ""); print "A\t" $0; next }
    /^[[:space:]]*[-*]?[[:space:]]*Expected:/ { sub(/^[[:space:]]*[-*]?[[:space:]]*Expected:[[:space:]]*/, ""); print "E\t" $0 }
  ' "$STEPS_FILE" | jq -Rn '
    [inputs | split("\t") as [$k, $v] | {k: $k, v: $v}]
    | reduce .[] as $i ([]; if $i.k == "A" then . + [{action: $i.v, expected_result: ""}]
                            elif length > 0 then .[-1].expected_result = $i.v else . end)'
}

issue_link() {
  local f=$1 ln=$2 start ref
  start=$((ln > 10 ? ln - 10 : 1))
  ref=$(sed -n "${start},${ln}p" "$f" | grep -oE 'Ref:[[:space:]]*https?://[^[:space:]]+' | tail -1 | sed -E 's/^Ref:[[:space:]]*//' || true)
  [[ -n "$ref" ]] || ref=$(grep -oE 'https://github\.com/[^/ ]+/[^/ ]+/issues/[0-9]+' <<<"$PR_BODY" | head -1 || true)
  echo "$ref"
}

create_case() {
  local body
  body=$(jq -n --arg t "$1" --arg d "$2" --argjson s "$(steps_json)" \
    '{title: $t, description: $d, automation: 2} + (if ($s | length) > 0 then {steps: $s} else {} end)')
  qase "case/${QASE_PROJECT_CODE}" -X POST -H "Content-Type: application/json" --data "$body" | jq -r '.result.id // empty'
}

rename_case() {
  qase "case/${QASE_PROJECT_CODE}/$1" -X PATCH -H "Content-Type: application/json" \
    --data "$(jq -n --arg t "$2" '{title: $t}')" > /dev/null
}

for p in "${placeholders[@]}"; do
  file=${p%:*}; ln=${p##*:}
  line=$(sed -n "${ln}p" "$file")
  q=$(sed -E "s/.*qase\(0,[[:space:]]*(['\"\`]).*/\1/" <<<"$line")
  full=$(sed -E "s/.*qase\(0,[[:space:]]*${q}([^${q}]*)${q}.*/\1/" <<<"$line")
  if [[ "$full" == "$line" || -z "$full" ]]; then
    note "$p: title is not on the qase(0, '...') line, cannot read it, skipped"; continue
  fi
  bare=$(strip_prefix "$full")

  id=$(find_case "$bare") || { note "$p: QASE search failed, skipped"; continue; }
  if [[ -n "$id" ]]; then
    state="case already exists"
  else
    issue=$(issue_link "$file" "$ln")
    desc="Issue: ${issue:-not linked (add \`// Ref: <issue url>\` above the test)}"
    [[ -n "$REPO" && -n "$PR_NUMBER" ]] && desc+=$'\n'"Automated in: https://github.com/${REPO}/pull/${PR_NUMBER}"
    if [[ -z "$STEPS_FILE" || ! -f "$STEPS_FILE" ]]; then desc+=$'\n\n'"Steps are not present."; fi
    if [[ "$DRY_RUN" == "1" ]]; then
      note "$p: [dry-run] would create case '${bare}' with description: ${desc//$'\n'/ | }"; continue
    fi
    id=$(create_case "$full" "$desc") || { note "$p: creating the case failed, skipped"; continue; }
    [[ -n "$id" ]] || { note "$p: QASE returned no case id, skipped"; continue; }
    rename_case "$id" "Fleet-${id}: ${bare}" || echo "::warning::could not rename case $id"
    state="case created"
  fi

  new=$(sed -E "0,/qase\(0,/s//qase(${id},/; 0,/Fleet-[A-Za-z0-9]+:/s//Fleet-${id}:/; 0,/@fleet-[A-Za-z0-9]+/s//@fleet-${id}/" <<<"$line")
  tag_note=""
  grep -q '@fleet-' <<<"$line" || tag_note=$'\n\n'"The tag is not on this line: also set \`tags: '@fleet-${id}'\`."
  marker="<!-- qase-suggest:${file}:${id} -->"
  body=$'Case **FLEET-'"${id}"$'** ('"${state}"$') in QASE. Commit the suggestion to use it:\n\n```suggestion\n'"${new}"$'\n```'"${tag_note}"$'\n'"${marker}"
  note "$p: FLEET-${id} (${state})"

  if [[ "$DRY_RUN" == "1" || "$POST" == "0" || -z "$PR_NUMBER" || -z "$REPO" ]]; then
    echo "---- suggestion for $p ----"; echo "$body"; continue
  fi
  if gh api "repos/${REPO}/pulls/${PR_NUMBER}/comments" --paginate --jq '.[].body' | grep -qF "$marker"; then
    echo "$p: suggestion already posted"; continue
  fi
  gh api "repos/${REPO}/pulls/${PR_NUMBER}/comments" -f body="$body" -f commit_id="${PR_HEAD_SHA:?PR_HEAD_SHA missing}" \
    -f path="$file" -F line="$ln" -f side=RIGHT > /dev/null \
    || { echo "::warning::inline suggestion failed for $p (line not in the diff?), posting a plain comment"
         gh api "repos/${REPO}/issues/${PR_NUMBER}/comments" -f body="${file}:${ln}"$'\n\n'"${body}" > /dev/null || true; }
done

#!/usr/bin/env bash
#
# Starts the container image given as $1 and asserts it actually serves
# a request: health, readiness and metrics on the metrics listener, and
# the pages and the contact card download on the public one. Run by the
# docker-build job in .github/workflows/checks.yaml right after it builds
# and loads the image, so this never needs a registry.
#
# The statuses below are the ones cmd/website/build_test.go pins against the
# real frontend build (TestStatusesOfTheSmokeTest).
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "usage: $0 <image-ref>" >&2
  exit 1
fi

image="$1"
container="more-ostendorf-link-smoke-$$"
base_url="http://127.0.0.1:8080"
metrics_url="http://127.0.0.1:9090"
ready_timeout=30
fail=0

cleanup() {
  local status=$?
  if [[ $status -ne 0 ]]; then
    echo "---- ${container} logs ----" >&2
    docker logs "$container" 2>&1 || true
    echo "---- end ${container} logs ----" >&2
  fi
  docker rm --force "$container" >/dev/null 2>&1 || true
  exit "$status"
}
trap cleanup EXIT

# ALLOW_PLAIN_HTTP drops the HSTS header, which a smoke test over plain HTTP
# has no use for. The server refuses to start without the five required
# OPERATOR_* values, so the run sets example ones, and one optional value.
docker run \
  --detach \
  --name "$container" \
  --env ALLOW_PLAIN_HTTP=true \
  --env OPERATOR_NAME="Example Operator" \
  --env OPERATOR_STREET="Example Street 1" \
  --env OPERATOR_POSTAL_CODE=12345 \
  --env OPERATOR_CITY="Example City" \
  --env OPERATOR_EMAIL=contact@example.org \
  --env OPERATOR_PHONE="+49 30 0000000" \
  --publish "127.0.0.1:8080:8080" \
  --publish "127.0.0.1:9090:9090" \
  "$image" >/dev/null

# wait_for_health polls /healthz on the metrics listener for up to
# ready_timeout seconds, failing immediately once the container itself
# has exited rather than waiting out the full timeout for a process that
# is already gone.
wait_for_health() {
  local elapsed=0 state exit_code
  while ((elapsed < ready_timeout)); do
    state="$(docker inspect --format '{{.State.Running}}' "$container" 2>/dev/null || echo false)"
    if [[ $state != "true" ]]; then
      exit_code="$(docker inspect --format '{{.State.ExitCode}}' "$container" 2>/dev/null || echo unknown)"
      echo "${container} exited early with code ${exit_code}" >&2
      return 1
    fi
    if curl --fail --silent --show-error --max-time 2 "${metrics_url}/healthz" >/dev/null 2>&1; then
      return 0
    fi
    sleep 1
    elapsed=$((elapsed + 1))
  done
  echo "timed out after ${ready_timeout}s waiting for /healthz" >&2
  return 1
}

if ! wait_for_health; then
  exit 1
fi

# assert_status records a failure and keeps going, checking every route
# rather than stopping at the first failure. It defaults to base_url, the
# public listener. A third argument points at the metrics listener instead.
assert_status() {
  local path="$1" want="$2" url="${3:-$base_url}" got
  got="$(curl --silent --output /dev/null --write-out '%{http_code}' "${url}${path}")" || got=""
  if [[ $got != "$want" ]]; then
    echo "GET ${url}${path}: want status ${want}, got \"${got}\"" >&2
    fail=1
  fi
}

# assert_header records a failure when a response header of path does not
# contain the wanted text.
assert_header() {
  local path="$1" header="$2" want="$3" got
  got="$(curl --silent --output /dev/null --dump-header - "${base_url}${path}" | grep -i "^${header}:" || true)"
  if [[ $got != *"$want"* ]]; then
    echo "GET ${base_url}${path}: want ${header} containing \"${want}\", got \"${got}\"" >&2
    fail=1
  fi
}

assert_status "/healthz" "200" "$metrics_url"
assert_status "/readyz" "200" "$metrics_url"
assert_status "/metrics" "200" "$metrics_url"

# The public listener never answers /metrics: health and metrics only
# live on the metrics listener above.
assert_status "/metrics" "404"

# The root redirects to the language of the visitor, and the language roots redirect to the
# vtech page. Both profiles serve in both languages.
assert_status "/" "302"
assert_status "/de/" "301"
assert_status "/en/" "301"
assert_status "/de/vtech" "200"
assert_status "/en/vtech" "200"
assert_status "/de/dev" "200"
assert_status "/en/dev" "200"

# The legal pages: the fixed routes redirect, the language pages serve.
assert_status "/imprint" "302"
assert_status "/en/imprint" "200"
assert_status "/de/privacy" "200"

# The contact card download.
assert_status "/contact.vcf" "200"
assert_header "/contact.vcf" "Content-Type" "text/vcard"
assert_header "/contact.vcf" "Content-Disposition" "attachment"

# /index.html is not in the route table and is not served from the
# assets directory either, so it is an unknown path: the site's own 404
# page, the same as any other path this site does not serve.
assert_status "/index.html" "404"

if [[ $fail -ne 0 ]]; then
  echo "smoke test failed" >&2
  exit 1
fi

echo "smoke test passed"

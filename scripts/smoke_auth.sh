#!/usr/bin/env bash
set -euo pipefail

### Config ###
BASE_URL="${BASE_URL:-http://localhost:5000}"
ISSUER="${ISSUER:-auth-service}"
NAME="${NAME:-Smoke Test User}"
PASS="${PASS:-Secret123!}"
EMAIL="smoke_$(date +%s)@example.com"

### Helpers ###
say() { printf "\n\033[1m[%s]\033[0m %s\n" "$1" "${2:-}"; }
fail() { echo "❌ $1"; exit 1; }
node_json_get() { # node_json_get <json-string> <key>
  local JSON="$1" KEY="$2"
  node -e 'const j=JSON.parse(process.argv[1]); const k=process.argv[2]; console.log(j?.[k] ?? "");' "$JSON" "$KEY"
}
node_json_has_key() { # node_json_has_key <json-string> <key>
  local JSON="$1" KEY="$2"
  node -e 'const j=JSON.parse(process.argv[1]); const k=process.argv[2]; console.log(Object.prototype.hasOwnProperty.call(j,k)?"yes":"no");' "$JSON" "$KEY"
}

curl_json() { # curl_json <method> <url> [data]
  local METHOD="$1" URL="$2" DATA="${3:-}"
  if [[ -n "$DATA" ]]; then
    curl -sS -X "$METHOD" "$URL" -H "Content-Type: application/json" -d "$DATA"
  else
    curl -sS -X "$METHOD" "$URL"
  fi
}

### 1) Health ###
say "Health" "GET $BASE_URL/health"
HEALTH="$(curl_json GET "$BASE_URL/health")"
[[ "$(node_json_has_key "$HEALTH" status)" == "yes" ]] || fail "health missing status"
echo "✅ $HEALTH"

### 2) JWKS ###
say "JWKS" "GET $BASE_URL/.well-known/jwks.json"
JWKS="$(curl_json GET "$BASE_URL/.well-known/jwks.json")"
# Ensure keys array exists and non-empty
node -e 'const j=JSON.parse(process.argv[1]); if(!Array.isArray(j.keys)||j.keys.length<1) process.exit(1);' "$JWKS" || fail "jwks has no keys"
echo "✅ JWKS looks good"

### 3) Register new user (unique email each run) ###
say "Register" "POST /auth/register  email=$EMAIL"
REG_DATA="{\"name\":\"$NAME\",\"email\":\"$EMAIL\",\"password\":\"$PASS\",\"role\":\"tenant\"}"
REG="$(curl_json POST "$BASE_URL/auth/register" "$REG_DATA" || true)"

# Handle "already registered" gracefully if clock-collision happens
if [[ "$(node_json_has_key "$REG" id)" == "yes" ]]; then
  echo "✅ Registered: $REG"
else
  MSG="$(node_json_get "$REG" message)"
  if [[ "$MSG" == "Email already registered" ]]; then
    echo "ℹ️  Email already registered (unexpected for smoke). Continuing."
  else
    echo "Response: $REG"
    fail "register failed"
  fi
fi

### 4) Login ###
say "Login" "POST /auth/login"
LOGIN="$(curl_json POST "$BASE_URL/auth/login" "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")"
AT="$(node_json_get "$LOGIN" accessToken)"
RT="$(node_json_get "$LOGIN" refreshToken)"
[[ -n "$AT" && -n "$RT" ]] || { echo "Response: $LOGIN"; fail "login failed"; }
ROLE="$(node -e 'const j=JSON.parse(process.argv[1]); console.log(j.user?.role||"")' "$LOGIN")"
[[ "$ROLE" == "tenant" ]] || fail "unexpected role: $ROLE"
echo "✅ Access/Refresh tokens issued"

### 5) Introspect (active:true) ###
say "Introspect" "POST /auth/introspect"
INTROSPECT="$(curl_json POST "$BASE_URL/auth/introspect" "{\"token\":\"$AT\"}")"
ACTIVE="$(node_json_get "$INTROSPECT" active)"
ISS="$(node_json_get "$INTROSPECT" iss)"
[[ "$ACTIVE" == "true" ]] || { echo "Response: $INTROSPECT"; fail "introspect not active"; }
[[ "$ISS" == "$ISSUER" ]] || fail "issuer mismatch: expected $ISSUER got $ISS"
echo "✅ Introspection OK"

### 6) Refresh rotation ###
say "Refresh Rotate" "POST /auth/refresh"
NEW="$(curl_json POST "$BASE_URL/auth/refresh" "{\"refreshToken\":\"$RT\"}")"
NEW_AT="$(node_json_get "$NEW" accessToken)"
NEW_RT="$(node_json_get "$NEW" refreshToken)"
[[ -n "$NEW_AT" && -n "$NEW_RT" ]] || { echo "Response: $NEW"; fail "refresh failed"; }
echo "✅ Rotated refresh token"

### 7) Old refresh should fail now ###
say "Old Refresh Reuse" "POST /auth/refresh with old RT (should fail)"
REUSE="$(curl_json POST "$BASE_URL/auth/refresh" "{\"refreshToken\":\"$RT\"}" || true)"
# Expect either 401/400 payload or {message: "..."} – treat presence of new accessToken as failure
HAS_NEW="$(node_json_get "$REUSE" accessToken)"
[[ -z "$HAS_NEW" ]] || { echo "Response: $REUSE"; fail "old refresh token was accepted"; }
echo "✅ Old refresh rejected"

### 8) Bad password should 401 (not 500) ###
say "Bad Password" "POST /auth/login wrong password"
BAD="$(curl_json POST "$BASE_URL/auth/login" "{\"email\":\"$EMAIL\",\"password\":\"WrongPass!\"}" || true)"
# expect no accessToken field
HAS_AT="$(node_json_get "$BAD" accessToken)"
[[ -z "$HAS_AT" ]] || { echo "Response: $BAD"; fail "bad password unexpectedly succeeded"; }
echo "✅ Wrong password correctly rejected"

### 9) Tampered token should be inactive ###
say "Tamper Token" "POST /auth/introspect with mutated token"
BAD_AT="${NEW_AT%?}x"
INT_BAD="$(curl_json POST "$BASE_URL/auth/introspect" "{\"token\":\"$BAD_AT\"}")"
ACTIVE_BAD="$(node_json_get "$INT_BAD" active)"
[[ "$ACTIVE_BAD" == "false" || -z "$ACTIVE_BAD" ]] || { echo "Response: $INT_BAD"; fail "tampered token considered active"; }
echo "✅ Tampered token rejected"

say "DONE" "All auth-service smoke tests passed ✔"

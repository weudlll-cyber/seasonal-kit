#!/usr/bin/env bash
# @file   ops/test/website-route.test.sh
# @brief  The route-file step against the real nginx and Caddy, imported the way the website's own
#         configuration imports it (K72).
#
# Responsibility: for both proxies, the route file `ops/lib/website-route.sh` writes is put in the
#                 folder the website includes (nginx: `include /etc/seasonal/routes/*.conf;` in
#                 the server block, website deploy/install/lib/games.sh; Caddy:
#                 `import /etc/caddy/routes/*.caddy` in the site block, website
#                 deploy/site/Caddyfile; both at cc743b9), the proxy accepts it, and a stand-in
#                 website (authorize) and app in the same container prove what reaches whom: forged
#                 identity headers and secrets are cleared, only the sign-in route carries the
#                 identity and the secret, the website never sees the secret, its session cookie
#                 never reaches the app, a refusal goes to the login route, metrics are 404; since
#                 v0.57.1, every one of the website's ten identity headers (its own list here, not
#                 the route's) is cleared when the browser sends it on any path and comes from the
#                 website's answer on the sign-in route, and a game's own list that leaves one out
#                 is refused with its name. Also:
#                 settings that could add a directive are refused, the comments name the trusted
#                 range and why metrics are refused, and a file the proxy refuses is
#                 taken back. Run: NGINX_IMAGE=… CADDY_IMAGE=… bash ops/test/website-route.test.sh
#                 (CI job `ops`; needs Docker). Containers and files it made are removed.
set -euo pipefail

: "${NGINX_IMAGE:?set NGINX_IMAGE to the pinned nginx image}"
: "${CADDY_IMAGE:?set CADDY_IMAGE to the pinned Caddy image}"

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
# shellcheck source=SCRIPTDIR/../lib/website-route.sh
source "$root/ops/lib/website-route.sh"

work=$(mktemp -d)
containers=()
cleanup() {
  local c
  for c in "${containers[@]-}"; do [[ -z $c ]] || docker rm -f "$c" >/dev/null 2>&1 || true; done
  rm -rf "$work"
}
trap cleanup EXIT

# Git Bash must not rewrite container paths.
docker() { MSYS_NO_PATHCONV=1 command docker "$@"; }
host_path() { if command -v cygpath >/dev/null; then cygpath -w "$1"; else printf '%s' "$1"; fi; }

failures=0
ok() { printf '  ok   %s\n' "$1"; }
bad() { printf '  FAIL %s\n' "$1"; failures=$((failures + 1)); }
# check <what> <section> <pattern>: the section's answer holds the pattern (an extended regex).
# grep reads a here-string, not a pipe: under pipefail an early `grep -q` could fail the pipe (SC2337).
check() {
  if grep -Eq -- "$3" <<< "$(section "$2")"; then ok "$1"; else bad "$1: $(section "$2" | tr '\n' ' ')"; fi
}
refute() {
  if grep -Eq -- "$3" <<< "$(section "$2")"; then bad "$1: $(section "$2" | tr '\n' ' ')"; else ok "$1"; fi
}
section() { awk -v want="== $1" '$0 == want {on=1; next} /^== /{on=0} on' "$work/answers"; }

# The website's identity headers, written out here on purpose and not taken from the route's own
# list: a header the route leaves out must turn this test red (since v0.57.1, the sabotage proof).
# tests/route-headers.test.ts keeps this list equal to identity.ts and to the route's.
ALL_IDENTITY='X-Acting-User-Id X-Acting-User X-Acting-User-Roles X-Acting-User-Email-Verified
X-Acting-User-Can-Host X-Acting-User-Can-Test X-Acting-User-Steps X-Acting-User-Figure
X-Acting-Guest X-Game-Testers-Only'
# The headers besides Id and Guest, whose values the checks above already name.
OTHERS=$(printf '%s' "$ALL_IDENTITY" | tr -s ' \n' '\n' | grep -v -x -e X-Acting-User-Id -e X-Acting-Guest)
lower() { printf '%s' "$1" | tr 'A-Z-' 'a-z_'; }
# fill <file> <site> <echo>: the stand-ins' @SITE@ and @ECHO@ lines filled in.
fill() {
  local text
  text=$(<"$1")
  text=${text//@SITE@/$2}
  printf '%s\n' "${text//@ECHO@/$3}" >"$1"
}

export SK_ROUTE_GAME=mini-games SK_ROUTE_BASE=/games/mini-games
export SK_ROUTE_SECRET_HEADER=X-Smg-Proxy-Secret SK_ROUTE_SECRET=test-only-proxy-secret
export SK_ROUTE_APP=127.0.0.1:8082 SK_ROUTE_WEBSITE=127.0.0.1:8081

# The requests, raw, so no client adds or hides a header; run inside the proxy's container.
# `reqf <name> <path> <header>…` is `req` with every identity header added, each "forged".
{
  printf 'reqf() {\n  set -- "$@"'
  for h in $ALL_IDENTITY; do printf ' "%s: forged"' "$h"; done
  printf '\n  req "$@"\n}\n'
} >"$work/probe.sh"
cat >>"$work/probe.sh" <<'EOF'
req() {
  name=$1 path=$2
  shift 2
  printf '== %s\n' "$name"
  # The request stays open until the answer is in: a client that closes its side at once is a gone
  # client (Caddy answers 499 and drops the call), and a fixed sleep guesses how long the answer
  # takes. nc ends when the proxy closes (HTTP/1.0); the writer waits for that, at most 5 s.
  fifo=$(mktemp -u) && mkfifo "$fifo"
  nc 127.0.0.1 8080 <"$fifo" >"$fifo.out" &
  pid=$!
  {
    printf 'GET %s HTTP/1.0\r\nHost: localhost\r\n' "$path"
    for h in "$@"; do printf '%s\r\n' "$h"; done
    printf '\r\n'
    n=0
    while kill -0 "$pid" 2>/dev/null && [ $n -lt 100 ]; do n=$((n + 1)); sleep 0.05; done
  } >"$fifo"
  kill "$pid" 2>/dev/null || true
  tr -d '\r' <"$fifo.out"
  rm -f "$fifo" "$fifo.out"
  printf '\n'
}
b=/games/mini-games
req guest $b/auth/website "X-Acting-User-Id: 999" "X-Smg-Proxy-Secret: forged" "Cookie: se.sid=none; own=keep"
req member $b/auth/website "Cookie: __Host-se.sid=member; own=1"
req other $b/api "X-Acting-User-Id: 999" "X-Acting-Guest: true" "X-Smg-Proxy-Secret: forged" "Cookie: se.sid=member; own=2"
req onlysession $b/api "Cookie: se.sid=member"
req refused "$b/auth/website?next=%2Fx" "Cookie: se.sid=banned"
req metrics $b/metrics
req bare $b
req site /page
reqf forgedother $b/api
reqf forgedguest $b/auth/website
reqf forgedmember $b/auth/website "Cookie: se.sid=member"
EOF

run_checks() {
  check 'a guest signs in as a guest, with the secret' guest 'id= guest=true secret=test-only-proxy-secret'
  check "the guest's own cookie stays, the website's goes" guest 'cookie=own=keep'
  check "a member's identity comes from the website" member 'id=42 guest= secret=test-only-proxy-secret cookie=own=1'
  check 'every other path clears forged identity and secret' other 'id= guest= secret= cookie=own=2'
  check 'a cookie of the website alone is not sent' onlysession 'id= guest= secret= cookie=$'
  check 'a refusal goes to the login route with the query' refused '^(Location|location): .*/games/mini-games/auth/website/login\?next=%2Fx$'
  check 'metrics are 404' metrics '^HTTP/1\.[01] 404'
  check 'the bare base redirects' bare '^HTTP/1\.[01] 308'
  check "the website's own pages are untouched" site '^site$'
  # The stand-in website answers 500 if the secret reaches it, so no sign-in may be a 500.
  refute 'the website never receives the secret' member '^HTTP/1\.[01] 500'
  # Every identity header the browser sends is cleared on every path; on the sign-in route each
  # one the website answers reaches the app with the website's value (since v0.57.1).
  refute 'every forged identity header is cleared on other paths' forgedother 'forged'
  refute "every forged identity header is cleared on a guest's sign-in" forgedguest 'forged'
  refute "every forged identity header is cleared on a member's sign-in" forgedmember 'forged'
  check "the forged member still gets the website's id" forgedmember 'id=42 guest= '
  local h
  for h in $OTHERS; do
    check "$h comes from the website's answer" forgedmember "hdr $(lower "$h")=site( |$)"
    refute "$h is not invented for a guest" forgedguest "hdr $(lower "$h")=[^ ]"
  done
}

# in_proxy <image> <command> <host file>:<container path>…: runs the proxy with the files, and
# keeps what its probes answered.
in_proxy() {
  local image=$1 command=$2 id pair
  shift 2
  id=$(docker create "$image" sh -c "$command")
  containers+=("$id")
  for pair in "$@"; do docker cp "$(host_path "${pair%%:*}")" "$id:${pair#*:}" >/dev/null; done
  docker start -a "$id" >"$work/answers" 2>&1 || { cat "$work/answers"; return 1; }
}

echo nginx
mkdir -p "$work/seasonal/routes"
sk_route_nginx >"$work/seasonal/routes/mini-games.conf"
# The stand-in website answers every other identity header for a member (@SITE@) and the app
# echoes them all (@ECHO@); both are filled in after the quoted text.
cat >"$work/nginx.conf" <<'EOF'
error_log stderr crit;
events {}
http {
  access_log off;
  server {
    listen 127.0.0.1:8081;
    location = /api/games/mini-games/authorize {
      if ($http_x_original_method = "") { return 403; }
      if ($http_x_smg_proxy_secret != "") { return 500; }
      if ($http_cookie ~ "se\.sid=banned") { return 403; }
      set $member "";
      set $guest "true";
      set $site "";
      if ($http_cookie ~ "se\.sid=member") { set $member 42; set $guest ""; set $site "site"; }
      add_header X-Acting-User-Id $member always;
      add_header X-Acting-Guest $guest always;
@SITE@
      return 204;
    }
  }
  server {
    listen 127.0.0.1:8082;
    location / {
      default_type text/plain;
      return 200 "id=$http_x_acting_user_id guest=$http_x_acting_guest secret=$http_x_smg_proxy_secret cookie=$http_cookie
@ECHO@";
    }
  }
  server {
    listen 8080;
    include /etc/seasonal/routes/*.conf;
    location / { return 200 "site"; }
  }
}
EOF
site='' echo=''
for h in $OTHERS; do
  site+="      add_header $h \$site always;"$'\n'
  echo+="hdr $(lower "$h")=\$http_$(lower "$h") "
done
fill "$work/nginx.conf" "${site%$'\n'}" "$echo"
in_proxy "$NGINX_IMAGE" 'nginx -t -q && nginx && sh /probe.sh' \
  "$work/nginx.conf:/etc/nginx/nginx.conf" "$work/seasonal:/etc/seasonal" "$work/probe.sh:/probe.sh"
run_checks

echo caddy
mkdir -p "$work/caddy/routes"
sk_route_caddy >"$work/caddy/routes/mini-games.caddy"
cat >"$work/caddy/Caddyfile" <<'EOF'
{
	admin off
	auto_https off
}
:8081 {
	route {
		@nomethod not header X-Original-Method *
		respond @nomethod 403
		@secret header X-Smg-Proxy-Secret *
		respond @secret 500
		@banned header_regexp Cookie se\.sid=banned
		respond @banned 403
		@member header_regexp Cookie se\.sid=member
		header @member X-Acting-User-Id 42
@SITE@
		respond @member 204
		header X-Acting-Guest true
		respond 204
	}
}
:8082 {
	respond "id={header.X-Acting-User-Id} guest={header.X-Acting-Guest} secret={header.X-Smg-Proxy-Secret} cookie={header.Cookie}
@ECHO@" 200
}
:8080 {
	import /etc/caddy/routes/*.caddy
	handle {
		respond "site" 200
	}
}
EOF
site='' echo=''
for h in $OTHERS; do
  site+=$'\t\t'"header @member $h site"$'\n'
  echo+="hdr $(lower "$h")={header.$h} "
done
fill "$work/caddy/Caddyfile" "${site%$'\n'}" "$echo"
# The $n of the wait is the container shell's, not this one's.
# shellcheck disable=SC2016
in_proxy "$CADDY_IMAGE" 'caddy start --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 &&
  n=0 && until nc -z 127.0.0.1 8080 || [ $n -ge 100 ]; do n=$((n + 1)); sleep 0.1; done && sh /probe.sh' \
  "$work/caddy/Caddyfile:/etc/caddy/Caddyfile" "$work/caddy/routes:/etc/caddy/routes" "$work/probe.sh:/probe.sh"
run_checks

echo settings
for setting in 'SK_ROUTE_SECRET=a"; return 200;' 'SK_ROUTE_APP=127.0.0.1:1;evil' 'SK_ROUTE_BASE=/games/x {' \
  'SK_ROUTE_GAME=Bad Name' 'SK_ROUTE_SECRET_HEADER=Cookie' 'SK_ROUTE_IDENTITY_HEADERS=X-A; x' 'SK_ROUTE_AUTHORIZE=/a b' \
  $'SK_ROUTE_TRUSTED=10.0.0.1\nlocation / { }' 'SK_ROUTE_TRUSTED=10.0.0.1; x'; do
  if out=$( (export "${setting?}"; sk_route_nginx) 2>&1); then bad "refused: ${setting%%=*}"; else
    if [[ $out == *"test-only-proxy-secret"* ]]; then bad "the refusal of ${setting%%=*} says the secret"; else ok "refused: ${setting%%=*}"; fi
  fi
done

echo 'a game list of its own'
# Missing one of the website's headers is refused and names it (since v0.57.1); every name but
# in other case, plus one of the game's own, passes.
for gone in X-Acting-User-Can-Test X-Acting-User-Figure X-Game-Testers-Only; do
  list=$(printf '%s' "$ALL_IDENTITY" | tr -s ' \n' '\n' | grep -v -x -e "$gone" | tr '\n' ' ')
  for proxy in nginx caddy; do
    if out=$(SK_ROUTE_IDENTITY_HEADERS=$list "sk_route_$proxy" 2>&1); then bad "$proxy: a list without $gone is refused"; else
      if [[ $out == *"leaves out $gone"* ]]; then ok "$proxy: a list without $gone is refused and names it"; else bad "$proxy: the refusal names $gone: $out"; fi
    fi
  done
done
own="${ALL_IDENTITY,,} X-Game-Own"
for proxy in nginx caddy; do
  if out=$(SK_ROUTE_IDENTITY_HEADERS=$own "sk_route_$proxy" 2>&1) && [[ $out == *X-Game-Own* ]]; then
    ok "$proxy: a full list of its own, with an extra header, is written"
  else bad "$proxy: a full list of its own: $out"; fi
done

echo comments
for proxy in nginx caddy; do
  out=$(SK_ROUTE_TRUSTED='172.18.0.0/16, 10.0.0.1' "sk_route_$proxy")
  if [[ $out == *$'# The app takes the proxy secret only from these addresses: 172.18.0.0/16, 10.0.0.1\n'* &&
    $out == *'# /metrics is refused here:'* ]]; then ok "$proxy: names the trusted range and why metrics are refused"; else
    bad "$proxy: the comments"; fi
  if [[ $("sk_route_$proxy") != *'only from these addresses'* ]]; then ok "$proxy: no range named, none written"; else
    bad "$proxy: a range without the setting"; fi
done

echo install
route="$work/routes/mini-games.conf"
mkdir -p "$work/routes"
export SK_ROUTE_MODE=nginx SK_ROUTE_FILE=$route SK_ROUTE_CHECK_CMD=true
export SK_ROUTE_RELOAD_CMD="touch '$work/reloaded'"
said=$(sk_route_install)
if grep -q 'location = /games/mini-games/auth/website' "$route" && [[ -e $work/reloaded ]]; then ok 'written and reloaded'; else bad 'install'; fi
if [[ $said != *"$SK_ROUTE_SECRET"* ]]; then ok 'the install never prints the secret'; else bad 'secret printed'; fi
if [[ $(uname) != Linux || $(stat -c %a "$route") == 600 ]]; then ok 'the file is 0600'; else bad "mode $(stat -c %a "$route")"; fi
echo 'the earlier file' >"$route"
rm "$work/reloaded"
if SK_ROUTE_CHECK_CMD=false sk_route_install 2>/dev/null; then bad 'a refused file is an error'; else ok 'a refused file is an error'; fi
if [[ $(cat "$route") == 'the earlier file' && ! -e $work/reloaded ]]; then ok 'the earlier file is back, nothing reloaded'; else bad 'restore'; fi
rm "$route"
SK_ROUTE_CHECK_CMD=false sk_route_install 2>/dev/null || true
if [[ ! -e $route && -z $(ls "$work/routes") ]]; then ok 'a refused first file leaves nothing behind'; else bad "left: $(ls "$work/routes")"; fi

[[ $failures -eq 0 ]] || { echo "$failures checks failed"; exit 1; }
echo 'all checks passed'

#!/usr/bin/env bash
# Verify known-host routing directly against mgmweb before relying on DNS caches.
set -euo pipefail

if [[ $# != 2 || ! "$2" =~ ^(acme|https)$ ]]; then
  printf 'Usage: %s <IPv4 address> acme|https\n' "$0" >&2
  exit 2
fi
ip=$1
phase=$2
hosts=(osaid.io forum.osaid.io chat.osaid.io auth.osaid.io mm.osaid.io)
marker=osaid-edge-readiness

for host in "${hosts[@]}"; do
  if [[ "$phase" == acme ]]; then
    body=$(curl -fsS --noproxy '*' --max-time 10 --resolve "$host:80:$ip" \
      "http://$host/.well-known/acme-challenge/$marker")
    [[ "$body" == "$marker" ]]
    status=$(curl -sS --noproxy '*' --max-time 10 --resolve "$host:80:$ip" \
      -o /dev/null -w '%{http_code}' "http://$host/")
    [[ "$status" == 503 ]]
  else
    curl -fsS --noproxy '*' --max-time 10 --resolve "$host:443:$ip" \
      -o /dev/null "https://$host/"
    status=$(curl -sS --noproxy '*' --max-time 10 --resolve "$host:80:$ip" \
      -o /dev/null -w '%{http_code}' "http://$host/")
    [[ "$status" == 308 ]]
  fi
  printf '%s %s OK\n' "$host" "$phase"
done

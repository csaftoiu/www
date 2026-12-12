#!/usr/bin/env bash
# Run before DNS cutover to verify the named ACME and SNI routes directly.
set -euo pipefail

if [[ $# != 1 ]]; then
  printf 'Usage: %s <mgmweb IPv4 address>\n' "$0" >&2
  exit 2
fi
ip=$1
marker=osaid-edge-readiness
hosts=(osaid.io forum.osaid.io chat.osaid.io auth.osaid.io mm.osaid.io)

for host in "${hosts[@]}"; do
  http=(curl -fsS --noproxy '*' --max-time 10 --resolve "$host:80:$ip")
  url="http://$host/.well-known/acme-challenge/$marker"
  [[ "$("${http[@]}" "$url")" == "$marker" ]]
  status=$(curl -sS --noproxy '*' --max-time 10 --resolve "$host:80:$ip" \
    -o /dev/null -w '%{http_code}' "http://$host/")
  [[ "$status" == 503 ]]
  # nginx rejects this SNI at TLS negotiation, before HTTP or certificate validation.
  if curl -ksS --noproxy '*' --max-time 10 --resolve "$host:443:$ip" \
      -o /dev/null "https://$host/" 2>/dev/null; then
    printf 'Unexpected completed TLS handshake for %s\n' "$host" >&2
    exit 1
  else
    [[ $? == 35 ]]
  fi
  printf '%s ACME ready, TLS handshake held\n' "$host"
done

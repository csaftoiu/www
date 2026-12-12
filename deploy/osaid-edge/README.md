# OSAID HTTPS edge on mgmweb

Use [CERTIFICATE.md](CERTIFICATE.md) first for the HTTP-01 stage. Ship the
live vhosts from a clean approved main checkout after DNS, a certificate
covering the enabled names, and the five application routes are ready. The
new config files sort after existing vhosts and declare no default server.

## Inputs and checks

- The apex reaches the independently built canonical www upstream on its
  assigned loopback port. Obtain the actual port from the www process owner.
- `forum.osaid.io` proxies to
  `osai-forummagnum.csaftoiu.workers.dev` with that exact SNI and Host and
  normal public-CA certificate verification. nginx replaces the two private
  headers, clears forwarding headers, and preserves raw path and query.
  Deploy the staged Worker with the matching upstream and public origins
  and a Worker secret before exposing the vhost. Verify an unauthenticated
  direct Worker request is rejected.
- `chat.osaid.io` uses the Rocket app, OAuth adapter, and public reader on
  ports 8874, 8875 and 8876. Confirm the canonical Rocket origin, login,
  historical deep links and legacy callbacks with the Rocket owner before
  switching traffic. Keep the existing theme asset location backed by the
  Rocket release.
- `auth.osaid.io` accepts GET/HEAD. Its root reaches `/sso/account`, and the
  four fixed auth paths redirect to the v2 provider on `mm.osaid.io`.
  Provider owns validation of return destinations and sign-in state.
- `mm.osaid.io` reaches the same Mattermost on port 8872, with its sign-out
  cookie, guest reader, and SSO plugin routes. Confirm the plugin version,
  WebSocket/API origin configuration and old/new OAuth callbacks. Keeping
  a legacy SiteURL requires allowing the exact new public origin in the
  existing Mattermost application configuration.

Render outside the repo. Substitute the approved www port through the
`OSAI_WWW_EDGE_PORT` environment variable.

```sh
python3 render.py "$staging_dir" \
  --forum-worker-host osai-forummagnum.csaftoiu.workers.dev \
  --www-port "${OSAI_WWW_EDGE_PORT:?set the approved www loopback port}" \
  --rocket-port 8874 --rocket-auth-port 8875 --rocket-public-port 8876
```

Install the rendered `tls.inc` and `local-proxy.inc` into
`/etc/nginx/osaid-edge/`. In that directory provision a root-owned 0600
`forum-proxy-token.inc` containing a single `proxy_set_header` directive
for `X-Osai-Forum-Proxy-Token`. Provision the same high-entropy secret to the
Worker through its secret store. Never store the secret in the repo or shell
history. Use a character-safe random token such as hexadecimal. Treat nginx
config dumps as sensitive after this file is installed.

Replace only `zz-osaid-edge-http.conf` and `zz-osaid-edge-https.conf` with
the rendered live configs. Run `nginx -t` before reload. On failure,
restore the two previously working files before making any reload. Check
certificate coverage and HTTPS routing directly with
`./check.sh 95.217.200.110 https`. Then verify real browser sign-in/sign-out,
Rocket and Mattermost upgraded connections, forum health and public links,
and compare the incumbent Zapto URLs against preflight. Basic status checks
do not validate application sessions.

Enable only the `osaid-edge-renew.timer` and matching service from this
folder. First verify `certbot renew --cert-name osaid.io --dry-run` with the
HTTP-01 location kept active. The renewal service deploy hook validates
nginx before reload. Existing certificate renewal lineages use their
existing units.

## Rollback

Install the bootstrapping port-80 file and replace the public TLS file with
`https-hold.conf` (when the certificate covers the enabled names). Run
`nginx -t` and reload. The hold preserves named SNI and serves 503 while
cached DNS is in flight. If a valid certificate is unavailable, use
`https-bootstrap.conf` to reject the handshake just for these names.
Restore DNS only for names being rolled back as described in
[CERTIFICATE.md](CERTIFICATE.md). Keep the existing host configurations
and the certificate lineage while clients can still resolve the edge.

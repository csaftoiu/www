# OSAID certificate bootstrap on mgmweb

The bootstrap handles exactly `osaid.io`, `forum.osaid.io`, `chat.osaid.io`,
`auth.osaid.io`, and `mm.osaid.io`. Port 80 serves the shared ACME webroot and
holds all other requests with 503. Port 443 rejects the TLS handshake for these
exact SNI names until a certificate and the verified live vhosts are ready.

## Stage before touching DNS

From a clean checkout at the approved main commit, confirm the two destination
files are unclaimed and no existing vhost names any of the five hosts. Record
responses from the legacy hosts before and after the reload. Operate on only
the two named files.

```sh
set -eu
sudo install -m 0644 http-bootstrap.conf /etc/nginx/conf.d/zz-osaid-edge-http.conf
sudo install -m 0644 https-bootstrap.conf /etc/nginx/conf.d/zz-osaid-edge-https.conf
sudo nginx -t
sudo systemctl reload nginx
sudo install -d -m 0755 /var/lib/osai-acme/.well-known/acme-challenge
printf %s osaid-edge-readiness | sudo tee \
  /var/lib/osai-acme/.well-known/acme-challenge/osaid-edge-readiness >/dev/null
```

From an independent client, run `./check-bootstrap.sh 95.217.200.110`. It
checks both ports for the five exact names without relying on DNS and fails
if a TLS handshake succeeds. Remove only the synthetic marker after this
check. If preflight fails, remove the two new files, run `nginx -t`, and reload
the incumbent configuration. Do not request DNS changes until the preflight
passes.

## Squarespace DNS

In the authorized [Squarespace domains dashboard](https://account.squarespace.com/domains),
add these custom records with TTL 300 (or the lowest offered TTL).

| Name | Type | Data |
| --- | --- | --- |
| forum | A | 95.217.200.110 |
| chat | A | 95.217.200.110 |
| auth | A | 95.217.200.110 |
| mm | A | 95.217.200.110 |

For the apex, the intended isolated change is to replace only the four apex
A values with `@ A 95.217.200.110` and remove the apex HTTPS record carrying
Squarespace address hints. Save the original records before editing. If the
dashboard groups these changes with other defaults, leave the group intact
and ask the DNS owner how to make the apex-only change. The four subdomains
can proceed independently. Verify each authoritative nameserver answers with
the intended record and that public recursive DNS has caught up before ACME.
Neither a nameserver change nor a provider migration is part of this sequence.

## Issue the certificate after DNS

With all five names directed to the verified server, use HTTP-01 in the
existing webroot. The staging request checks the same SANs before production
issuance. Run the two commands individually so staging must succeed first.

```sh
sudo certbot certonly --dry-run --webroot -w /var/lib/osai-acme --cert-name osaid.io \
  -d osaid.io -d forum.osaid.io -d chat.osaid.io -d auth.osaid.io -d mm.osaid.io
sudo certbot certonly --webroot -w /var/lib/osai-acme --cert-name osaid.io \
  -d osaid.io -d forum.osaid.io -d chat.osaid.io -d auth.osaid.io -d mm.osaid.io
```

If only the four subdomains are ready, omit the apex SAN in both commands.
Later re-run for all five with the same certificate name and `--expand`.
A successful ACME issue alone does not open HTTPS. Leave the exact SNI hold
in place until the corresponding live vhosts are approved and the installed
certificate covers their names. Configure lineage-scoped unattended renewal
before serving traffic.

## Rollback

Restore only changed DNS records. For the apex, the pre-cutover A values
were `198.49.23.144`, `198.49.23.145`, `198.185.159.144` and
`198.185.159.145`, TTL 14400. The apex HTTPS resource data was
`1 . alpn="h2,http/1.1" ipv4hint=198.185.159.144,198.185.159.145,198.49.23.144,198.49.23.145`
with TTL 14400. Remove only newly added subdomain records that are being rolled
back. Keep the two hold files active while clients could still have the mgmweb
record cached. Once the prior DNS state has propagated, remove the two new
files, validate with `nginx -t`, and reload.

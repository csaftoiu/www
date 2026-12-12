#!/usr/bin/env python3
"""Render nginx configuration for the approved OSAID hosts, without secrets."""
import argparse
from pathlib import Path
import re
import shutil


def port(value):
    number = int(value)
    if not 1024 <= number <= 65535:
        raise argparse.ArgumentTypeError("expected an unprivileged loopback port")
    return str(number)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--forum-worker-host", required=True)
    parser.add_argument("--www-port", required=True, type=port)
    parser.add_argument("--rocket-port", required=True, type=port)
    parser.add_argument("--rocket-auth-port", required=True, type=port)
    parser.add_argument("--rocket-public-port", required=True, type=port)
    args = parser.parse_args()
    if not re.fullmatch(r"osai-forummagnum\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.workers\.dev",
                        args.forum_worker_host):
        parser.error("expected the exact osai-forummagnum.<account>.workers.dev hostname")

    source = Path(__file__).resolve().parent
    args.output.mkdir()
    tls = (source / "https.conf.in").read_text()
    for setting in ("forum_worker_host", "www_port", "rocket_port",
                    "rocket_auth_port", "rocket_public_port"):
        tls = tls.replace(f"@{setting.upper()}@", getattr(args, setting))
    (args.output / "https.conf").write_text(tls)
    for name in ("http-live.conf", "https-hold.conf", "local-proxy.inc", "tls.inc"):
        shutil.copyfile(source / name, args.output / name)


if __name__ == "__main__":
    main()

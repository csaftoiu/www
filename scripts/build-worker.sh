#!/bin/sh
set -eu
export PUBLIC_SITE_URL=https://osaid.io
export PUBLIC_FORUM_URL=https://forum.osaid.io
if [ "$#" -gt 1 ]; then
  echo "Usage: $0 [--direct-mm]" >&2
  exit 2
fi
case "${1-}" in
  "")
    export PUBLIC_AUTH_URL=https://auth.osaid.io
    export PUBLIC_CHAT_URL=https://mm.osaid.io
    export PUBLIC_ROCKET_URL=https://chat.osaid.io
    unset PUBLIC_DIRECT_MM_AUTH
    ;;
  --direct-mm)
    unset PUBLIC_AUTH_URL
    export PUBLIC_DIRECT_MM_AUTH=1
    export PUBLIC_CHAT_URL=https://osai-defense-chat.zapto.org
    export PUBLIC_ROCKET_URL=https://osai-defense-rocket.zapto.org
    ;;
  *)
    echo "Usage: $0 [--direct-mm]" >&2
    exit 2
    ;;
esac
exec npm run build

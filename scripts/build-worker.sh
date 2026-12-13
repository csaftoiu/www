#!/bin/sh
set -eu
if [ "$#" -ne 0 ]; then
  echo "Usage: $0" >&2
  exit 2
fi
export PUBLIC_SITE_URL=https://osaid.io
export PUBLIC_FORUM_URL=https://forum.osaid.io
export PUBLIC_AUTH_URL=https://auth.osaid.io
export PUBLIC_CHAT_URL=https://mm.osaid.io
export PUBLIC_ROCKET_URL=https://chat.osaid.io
exec npm run build

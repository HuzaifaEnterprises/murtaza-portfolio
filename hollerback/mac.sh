#!/bin/bash
# Installs Hollerback on a Mac (beta). Everything goes in ~/.claude-pager.
set -euo pipefail

URL="https://murtazamustafa.vercel.app/hollerback/downloads/hollerback-mac.zip"
SHA256="8389df15652bb3855d52e2f0e6042e529703ad30fc087518fd8e52191e27bc36"
APP="$HOME/.claude-pager/app"

if [ "$(uname)" != "Darwin" ]; then
  echo "This installer is for Mac. On Windows, use the download button on the website."
  exit 1
fi

if ! python3 -c 'import sys; sys.exit(sys.version_info < (3, 9))' >/dev/null 2>&1; then
  echo "Hollerback needs Python, which comes with Apple's free developer tools."
  echo "A window will ask to install them. When it finishes, run this command again."
  xcode-select --install >/dev/null 2>&1 || true
  exit 1
fi

TEMP="$(mktemp -d)"
trap 'rm -rf "$TEMP"' EXIT

echo "Downloading Hollerback..."
curl -fsSL "$URL" -o "$TEMP/hollerback.zip"
echo "$SHA256  $TEMP/hollerback.zip" | shasum -a 256 -c - >/dev/null || {
  echo "The download didn't arrive intact, so nothing was installed. Please try again."
  exit 1
}

# Close an older copy before replacing it.
if [ -d "$APP" ]; then
  (cd "$APP" && python3 -m pager.mac_app --quit) >/dev/null 2>&1 || true
  sleep 1
  rm -rf "$APP"
fi
mkdir -p "$APP"
unzip -q "$TEMP/hollerback.zip" -d "$APP"

cd "$APP"
python3 -m pager.mac_app --install

#!/bin/bash
# Installs Hollerback on a Mac (beta). Everything goes in ~/.hollerback.
set -euo pipefail

URL="https://murtazamustafa.vercel.app/hollerback/downloads/hollerback-mac.zip"
SHA256="68ec021d9729c8aac00c7e95b8b7844744a8e45a40208ab3311692d0ef37ecbc"
APP="$HOME/.hollerback/app"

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

# Unpack and check the new copy before touching the old one.
NEW="$APP.new"
OLD="$APP.old"
rm -rf "$NEW"
mkdir -p "$NEW"
unzip -q "$TEMP/hollerback.zip" -d "$NEW"
if ! (cd "$NEW" && python3 -m pager.mac_app --selftest >/dev/null); then
  echo "The new copy wouldn't start on this Mac, so nothing was changed."
  echo "Please send the lines above to the person who shared Hollerback with you."
  rm -rf "$NEW"
  exit 1
fi

# Close an older copy, then swap the folders.
if [ -d "$APP" ]; then
  (cd "$APP" && python3 -m pager.mac_app --quit) >/dev/null 2>&1 || true
  sleep 1
  rm -rf "$OLD"
  mv "$APP" "$OLD"
fi
mv "$NEW" "$APP"

cd "$APP"
python3 -m pager.mac_app --install

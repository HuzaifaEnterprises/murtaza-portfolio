#!/bin/bash
# Builds ../reel-pocket.apk. Ubuntu: apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java
# KEYSTORE is the signing key (never commit it). A different key means uninstalling the old app first.
set -e
cd "$(dirname "$0")"
J=/usr/lib/android-sdk/platforms/android-23/android.jar; O=$(mktemp -d); : "${KEYSTORE:?set KEYSTORE}" "${KEYPASS:?set KEYPASS}"
mkdir "$O/gen" "$O/cls"
aapt package -f -m -J "$O/gen" -M AndroidManifest.xml -S res -I $J -0 arsc -F "$O/a.apk"
javac -nowarn --release 8 -cp $J -d "$O/cls" $(find src "$O/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output="$O/classes.dex" "$O/cls"
(cd "$O" && aapt add a.apk classes.dex >/dev/null)
zipalign -f 4 "$O/a.apk" "$O/b.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --min-sdk-version 26 --out ../reel-pocket.apk "$O/b.apk"
rm -f ../reel-pocket.apk.idsig; rm -rf "$O"

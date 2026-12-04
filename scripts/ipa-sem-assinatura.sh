#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."

npm ci --ignore-scripts --no-audit --no-fund
npm run ios:sync
out="$PWD/build"
mkdir -p "$out"
stage="$(mktemp -d "$out/package.XXXXXX")"
trap 'rm -rf "$stage"' EXIT
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release \
  -sdk iphoneos -destination 'generic/platform=iOS' -derivedDataPath "$out/Xcode" \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY= \
  AD_HOC_CODE_SIGNING_ALLOWED=NO build

mkdir -p "$stage/Payload"
app="$stage/Payload/App.app"
ditto "$out/Xcode/Build/Products/Release-iphoneos/App.app" "$app"

# Some linkers and precompiled frameworks can supply an ad hoc signature.
while IFS= read -r -d '' file; do
  if [[ "$(file -b "$file")" == *Mach-O* ]] && codesign -d "$file" 2>/dev/null; then
    codesign --remove-signature "$file"
  fi
done < <(find "$app" -type f -print0)
find "$app" -depth -type d -name _CodeSignature -exec rm -rf {} +
find "$app" -name embedded.mobileprovision -delete

ipa="$out/CMA-1-01.212.05-unsigned.ipa"
(cd "$stage" && /usr/bin/zip -qry game.ipa Payload)
mv "$stage/game.ipa" "$ipa"
python3 scripts/verificar-ipa.py "$ipa"

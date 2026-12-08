#!/usr/bin/env bash
# Builds GreeterModule.xcframework, the native half of this module, from Sources/ against the
# Nacre framework in the app's node_modules. The app's npm run build:module runs it; run it again
# after changing the Swift code. Needs Xcode and XcodeGen (brew install xcodegen).
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
APP="$(cd "$HERE/.." && pwd)"
NACRE="$APP/node_modules/@nacrejs/ios/Nacre.xcframework"
[ -d "$NACRE" ] || { echo "No $NACRE: run npm install in $APP first" >&2; exit 1; }
command -v xcodegen > /dev/null || { echo "XcodeGen is not installed: brew install xcodegen" >&2; exit 1; }

BUILD="$HERE/build"
rm -rf "$BUILD"
mkdir -p "$BUILD"
ln -s "$NACRE" "$BUILD/Nacre.xcframework"
(cd "$HERE" && xcodegen generate --quiet --spec project.yml)

# One archive per platform, then both slices go into one .xcframework
for platform in "iOS" "iOS Simulator"; do
  echo "Building GreeterModule for $platform"
  xcodebuild archive -quiet -project "$HERE/Greeter.xcodeproj" -scheme GreeterModule -configuration Release \
    -destination "generic/platform=$platform" -archivePath "$BUILD/$platform.xcarchive" \
    SKIP_INSTALL=NO BUILD_LIBRARY_FOR_DISTRIBUTION=YES CODE_SIGNING_ALLOWED=NO
done
rm -rf "$HERE/GreeterModule.xcframework"
xcodebuild -create-xcframework -output "$HERE/GreeterModule.xcframework" \
  -framework "$BUILD/iOS.xcarchive/Products/Library/Frameworks/GreeterModule.framework" \
  -framework "$BUILD/iOS Simulator.xcarchive/Products/Library/Frameworks/GreeterModule.framework"
echo "Built $HERE/GreeterModule.xcframework"

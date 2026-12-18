#!/bin/sh
set -eu
cd "$(dirname "$0")"
node --test tests/*.test.js
if [ "$(uname -s)" = Linux ]; then node --test bridge/bridge.test.js; fi
mkdir -p build/tests
# Android supplies org.json. The host tests use this pinned, test-only implementation.
jar=${JSON_JAR:-build/tests/json-20240303.jar}
if [ ! -f "$jar" ]; then
  curl -fsSL --max-time 45 -o "$jar.tmp" https://repo.maven.apache.org/maven2/org/json/json/20240303/json-20240303.jar
  mv "$jar.tmp" "$jar"
fi
hash=3cf6cd6892e32e2b4c1c39e0f52f5248a2f5b37646fdfbb79a66b46b618414ed
if command -v sha256sum >/dev/null 2>&1; then
  echo "$hash  $jar" | sha256sum -c -
else
  echo "$hash  $jar" | shasum -a 256 -c -
fi
src=app/src/main/java/io/github/ondondon/tideboard
javac -cp "$jar" -d build/tests "$src/Routes.java" "$src/AiProvider.java" "$src/AiTransport.java" \
  "$src/EvidenceSearch.java" "$src/EvidenceSources.java" tests/EvidenceTest.java \
  "$src/PocketPalClient.java" tests/PocketPalClientTest.java "$src/ReaderPolicy.java" tests/ReaderPolicyTest.java "$src/RouterSession.java" tests/RoutesTest.java tests/AiProviderTest.java tests/RouterSessionTest.java
for name in RoutesTest AiProviderTest RouterSessionTest EvidenceTest PocketPalClientTest ReaderPolicyTest; do
  java -cp "build/tests:$jar" "io.github.ondondon.tideboard.$name"
done
if [ "$#" -eq 0 ]; then set -- assembleDebug lintDebug; fi
"${GRADLE:-./gradlew}" "$@"

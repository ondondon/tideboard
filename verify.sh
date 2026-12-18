#!/bin/sh
set -eu
cd "$(dirname "$0")"
node --test tests/*.test.js
mkdir -p build/routes
javac -d build/routes app/src/main/java/io/github/ondondon/tideboard/Routes.java tests/RoutesTest.java
java -cp build/routes io.github.ondondon.tideboard.RoutesTest
./gradlew assembleDebug lintDebug

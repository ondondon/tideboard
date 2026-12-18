#!/usr/bin/env bash
# Linux builds. The APK receives only one arm64-v8a JNI library and license notices.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p build
cd build

revision=4762ad7316dcdec20016ab5985fb46a27902204d   # ggml-org/llama.cpp b6000
digest=06b6a3a1c2d12becc05d02c701274ab1f6d033399b4a20a166b919289e19233c
if [[ ! -f llama.tar.gz ]]; then
    curl --proto '=https' --proto-redir '=https' -fsSL --max-time 120 \
        "https://codeload.github.com/ggml-org/llama.cpp/tar.gz/$revision" -o llama.tar.gz.part
    echo "$digest  llama.tar.gz.part" | sha256sum -c -
    mv llama.tar.gz.part llama.tar.gz
fi
echo "$digest  llama.tar.gz" | sha256sum -c -
mkdir -p llama
tar --no-same-owner -xzf llama.tar.gz --strip-components=1 -C llama

# No model downloader, CLI, server, network library, dynamic backends or GPU code.
options=(
    -DCMAKE_BUILD_TYPE=Release -DCMAKE_POSITION_INDEPENDENT_CODE=ON
    -DBUILD_SHARED_LIBS=OFF -DLLAMA_BUILD_COMMON=OFF -DLLAMA_CURL=OFF
    -DLLAMA_BUILD_NUMBER=6000 -DLLAMA_BUILD_COMMIT="$revision"
    -DGGML_NATIVE=OFF -DGGML_OPENMP=OFF -DGGML_BLAS=OFF -DGGML_CCACHE=OFF
    -DGGML_LLAMAFILE=OFF -DGGML_CPU_KLEIDIAI=OFF -DGGML_BACKEND_DL=OFF
)
cpp=../../app/src/main/cpp/local_engine.cpp
includes=(-Illama/include -Illama/ggml/include)
jobs=${JOBS:-3}

if [[ ${1:-} == host ]]; then
    : "${JAVA_HOME:?Set JAVA_HOME to a JDK 17 installation}"
    : "${MODEL:?Set MODEL to the absolute GGUF path}"
    smaller=74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db
    larger=6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e
    actual=$(sha256sum "$MODEL" | cut -d' ' -f1)
    [[ "$MODEL" == /* && ( "$actual" == "$smaller" || "$actual" == "$larger" ) ]] ||
        { echo 'Model missing or wrong SHA-256' >&2; exit 1; }
    cmake -S llama -B host "${options[@]}"
    cmake --build host -j"$jobs" --target llama
    g++ -shared -o host/liboddsbeam.so -fPIC -std=c++17 -pthread -O2 \
        -I"$JAVA_HOME/include" -I"$JAVA_HOME/include/linux" "${includes[@]}" "$cpp" \
        -Wl,--start-group host/src/libllama.a host/ggml/src/libggml*.a -Wl,--end-group \
        -ldl -lm -Wl,--no-undefined
    "$JAVA_HOME/bin/javac" -d host ../../app/src/main/java/io/github/ondondon/tideboard/LocalEngine.java \
        ../../tests/LocalEngineSmoke.java
    exec "$JAVA_HOME/bin/java" -Djava.library.path=host -cp host io.github.ondondon.tideboard.LocalEngineSmoke "$MODEL"
fi

ndkroot=${ANDROID_NDK_HOME:-"${ANDROID_HOME:?Set ANDROID_HOME or ANDROID_NDK_HOME}/ndk/28.2.13676358"}
NDK="$ndkroot/toolchains/llvm/prebuilt/linux-x86_64"
[[ -f "$NDK/sysroot/usr/include/jni.h" && -d "$NDK/lib/clang/19/lib" ]] ||
    { echo 'Install Android NDK 28.2.13676358 for Linux.' >&2; exit 1; }
if [[ "$PWD$NDK" =~ [[:space:]] ]]; then
    echo 'Use checkout and NDK paths without spaces.' >&2
    exit 1
fi
if [[ $(uname -m) == x86_64 ]]; then
    LLVM="$NDK/bin"
    options+=(-DCMAKE_AR="$LLVM/llvm-ar" -DCMAKE_RANLIB="$LLVM/llvm-ranlib")
else
    # The Linux NDK ships x86_64 executables. On arm64 hosts use native Clang
    # and LLD 19 with the same Android sysroot, C++ runtime and ARM builtins.
    LLVM=${LLVM_BIN:-/usr/lib/llvm-19/bin}
    [[ -x "$LLVM/clang++" && -x "$LLVM/ld.lld" ]] ||
        { echo 'Set LLVM_BIN to the absolute path of LLVM 19 bin.' >&2; exit 1; }
fi
export CC="$LLVM/clang" CXX="$LLVM/clang++"
mkdir -p ndk-clang
ln -sfn "$("$CC" -print-resource-dir)/include" ndk-clang/include
ln -sfn "$NDK/lib/clang/19/lib" ndk-clang/lib
# CMake generates portable static archives. Clang sets the Android triple on
# every compilation, configure check and link, including on an arm64 host.
flags="--target=aarch64-linux-android26 --sysroot=$NDK/sysroot -resource-dir=$PWD/ndk-clang"
flags+=" -fvisibility=hidden -ffunction-sections -fdata-sections"
flags+=" -ffile-prefix-map=$PWD=. -ffile-prefix-map=$NDK=ndk -ffile-prefix-map=$PWD/../../app=app"
flags+=" -D_FORTIFY_SOURCE=2 -fstack-protector-strong -fno-omit-frame-pointer"
export CFLAGS="$flags" CXXFLAGS="$flags -fvisibility-inlines-hidden"
export LDFLAGS="--rtlib=compiler-rt -static-libstdc++ -lunwind"
cmake -S llama -B arm64 "${options[@]}" \
    -DCMAKE_SYSTEM_NAME=Linux -DCMAKE_SYSTEM_PROCESSOR=aarch64 \
    -DCMAKE_C_FLAGS="$CFLAGS" -DCMAKE_CXX_FLAGS="$CXXFLAGS" -DCMAKE_EXE_LINKER_FLAGS="$LDFLAGS" \
    -DCMAKE_C_FLAGS_RELEASE="-O2 -DNDEBUG" -DCMAKE_CXX_FLAGS_RELEASE="-O2 -DNDEBUG" \
    -DGGML_CPU_ARM_ARCH=armv8-a
cmake --build arm64 -j"$jobs" --target llama
lib=liboddsbeam.so
"$CXX" $CXXFLAGS -std=c++17 -shared -s -fPIC -O2 -DNDEBUG \
    "${includes[@]}" "$cpp" \
    -Wl,--start-group arm64/src/libllama.a arm64/ggml/src/libggml*.a -Wl,--end-group \
    $LDFLAGS -lm -ldl -llog -Wl,-soname,liboddsbeam.so -Wl,--exclude-libs,ALL \
    -Wl,--no-undefined,--gc-sections,-z,now,-z,relro,-z,max-page-size=16384 -o "$lib"
readelf -h "$lib" | grep 'Machine:.*AArch64'
readelf -lW "$lib" | awk '/ LOAD / {if ($NF != "0x4000") exit 1; n++} END {if (n==0) exit 1}'
nm -D --defined-only "$lib" | grep 'Java_io_github_ondondon_tideboard_LocalEngine_infer$'
nm -D --defined-only "$lib" | grep 'Java_io_github_ondondon_tideboard_LocalEngine_stop$'
mkdir -p assets/licenses jniLibs/arm64-v8a
cp llama/LICENSE assets/licenses/llama.cpp.txt
cp "$ndkroot/NOTICE" assets/licenses/Android-NDK.txt
cp "$ndkroot/NOTICE.toolchain" assets/licenses/Android-Toolchain.txt
mv "$lib" "jniLibs/arm64-v8a/$lib"
sha256sum "jniLibs/arm64-v8a/$lib"

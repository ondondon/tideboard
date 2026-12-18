# On-device inference

OddsBeam uses [llama.cpp b6000](https://github.com/ggml-org/llama.cpp/tree/4762ad7316dcdec20016ab5985fb46a27902204d) via a small JNI wrapper for **arm64-v8a**. The build pins the source revision and archive SHA-256. The APK includes the engine, its MIT notice and Android toolchain notices. No model is bundled.

The optional local models are [Qwen2.5 0.5B Instruct](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF) and [Qwen2.5 1.5B Instruct](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF) in Q4_K_M format. The app downloads only the chosen, pinned file into private storage. A matching byte size and SHA-256 digest are required before inference. Model files from other sources, adapters and arbitrary local paths are not supported.

## Android build

Use Linux, CMake 3.22+, GNU Make, binutils, Git, GNU tar, curl, sha256sum and Android NDK **28.2.13676358**. Install the NDK under the Android SDK and set `ANDROID_HOME`, or set `ANDROID_NDK_HOME` to the installed NDK directory. Keep the project and SDK paths free of spaces. From the repository root run the following.

```sh
native/build.sh
./gradlew assembleDebug
```

On x86-64 Linux the script uses the NDK compiler. On arm64 Linux install native Clang 19, its resource headers, and LLD 19 as well. Set `LLVM_BIN` to their bin directory if it differs from `/usr/lib/llvm-19/bin`. The compiler targets Android API 26 with the NDK sysroot, libc++, libunwind and compiler builtins. The engine uses baseline Armv8-A CPU instructions. Its ELF load segments are aligned for 16 KiB pages. The only Android library output is `native/build/jniLibs/arm64-v8a/liboddsbeam.so`. Check the final APK's alignment separately. To build a viewer without native inference run `./gradlew -Pportable assembleDebug`.

The first build downloads the source. For offline builds put the verified source archive in `native/build/llama.tar.gz` first. Use a fresh build directory after a compiler or dependency change. Set `JOBS` to control compile parallelism. All generated files and native dependencies stay under the ignored `native/build/` directory.

## Optional Linux smoke test

Install g++ and JDK 17 and set `JAVA_HOME`. Supply an absolute path to one of the two exact GGUF files. The script checks the digest before loading it, compiles a Linux version of the same JNI wrapper, checks invalid inputs, and exercises consecutive English and Chinese prompts. The prompts use sample data. The test does not check factual accuracy or Android device performance.

```sh
MODEL=/absolute/path/to/model.gguf native/build.sh host
```

## Inference boundaries

- Each call maps one verified model and releases its context, sampler and model when it finishes. One call at a time, three CPU threads, a 4,096-token context including ChatML framing and a grammar-constrained two-character classification (up to four generation steps). The 120-second limit is cooperative and may be exceeded while an operation completes.
- Untrusted input is tokenized separately from the fixed role markers. Only the wrapper can supply ChatML special tokens. The model receives text. It cannot invoke functions, fetch URLs, submit orders or select another provider. The optional online source lookup happens separately in the app.
- The model selects one verification priority and optionally a source to inspect. A model can select an irrelevant check or source. Quotes and forecast values come directly from the snapshot and validated lookup. Check primary sources, dates and market rules independently.

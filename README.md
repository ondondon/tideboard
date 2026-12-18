# OddsBeam AI

**AI-Powered Prediction Market Tools** · AI 預測市場分析助手

An independent Android viewer for public **Polymarket** events. Find a market, inspect both sides of the book and get an optional AI review inside OddsBeam AI.

[Download Android ARM64](https://github.com/ondondon/tideboard/releases/download/v0.4.0/OddsBeam-AI-0.4.0.apk) · [Portable APK without local inference](https://github.com/ondondon/tideboard/releases/download/v0.4.0/OddsBeam-AI-0.4.0-portable.apk) · [Release notes and checksums](https://github.com/ondondon/tideboard/releases) · [繁體中文](#繁體中文)

Previously **Tideboard**. Install the new APK over your existing copy. The Android application ID, signing certificate, local storage and GitHub repository address are unchanged. Keep the existing app installed to preserve its local data.

English · 繁體中文 · 日本語 · Español · Deutsch

<p>
  <img src="docs/markets.png" width="30%" alt="A Traditional Chinese weather search with a starred event">
  <img src="docs/history.png" width="30%" alt="Price history and five levels of bids and asks">
  <img src="docs/review.png" width="30%" alt="Preview a market snapshot and request an analysis">
</p>

*Mobile-size browser previews with real public data from 18 December 2026. AI account connections and responses are simulated. Prices are historical snapshots. Dates and times use the device time zone.*

## Explore

- Browse trending, weather, politics, sports, crypto and technology events. Search within a category or tap a city in Weather.
- Star events to keep a watchlist on this device. Refresh for a new snapshot.
- Choose a market and outcome. Drag across a day, week, month or the available history. Compare up to five price levels on each side and read the original resolution rules.
- Share a clean event link or open the international event page. Choose the market and outcome again on the official site. No order or price is passed along.

OddsBeam AI is independent of Polymarket. It has no wallet, Polymarket sign-in, order submission, affiliate tracking or analytics SDK. Eligibility, access and fees depend on the destination. Check [platform restrictions](https://docs.polymarket.com/api-reference/geoblock) and local requirements. Prices can be delayed and you can lose the entire stake.

## Get an AI review

Choose **About** or **Analyze with AI** on a market. Switch between the phone and a saved API connection. No provider key is bundled. Opening the settings makes no inference request.

<p>
  <img src="docs/setup.png" width="31%" alt="Choose an offline Qwen model">
  <img src="docs/api.png" width="31%" alt="API key setup with a preset model">
  <img src="docs/advice.png" width="31%" alt="Simulated local review and a Hong Kong forecast example">
</p>

### On device

Use the ARM64 APK on a compatible Android phone. Choose **On device**, select Qwen2.5 Instruct 0.5B (491 MB) or 1.5B (1.12 GB) and download over Wi-Fi. Keep the app open. No sign-in, API key, PC or Linux bridge is needed. A cancelled or interrupted transfer restarts from the beginning. You can delete each model separately. The [engine](native/README.md) and the downloaded weights are separate. The model comes directly from Hugging Face. The app verifies its size and SHA-256 before storing it and checks it again before inference.

The local model compares the rule excerpt and selected sources to prioritize one verification question and optionally a numbered source. Small models misinterpreted temperatures and prices during testing, so the interface renders only a constrained classification. The spread, historical range and matching Hong Kong forecast are derived from the retrieved data independently of the model. A forecast cannot establish a final result. Local inference has no cloud fallback. Market data, model downloads and online search still need internet access.

### API key

Select **API key → provider → Enter API key**. The endpoint and an editable model ID are preset for OpenAI, Anthropic, Google Gemini, DeepSeek, Groq, Mistral, Hugging Face and OpenRouter. Enter a dedicated key in the Android dialog. This saves the connection locally. The first real analysis checks access and may cost money. Keys must have model access and sufficient API quota. A consumer chat subscription may have separate billing, as [OpenAI explains](https://help.openai.com/en/articles/8156019).

- For **Hugging Face Inference**, use a fine-grained token with Inference Providers permission and a [supported model](https://huggingface.co/models?inference_provider=all).
- For **OpenAI-compatible API**, specify a trusted HTTPS Chat Completions endpoint and model. A bare hostname with HTTPS defaults to /v1/chat/completions. No redirects are followed.
- **OpenRouter** accepts an API key or a separate optional [browser sign-in](https://openrouter.ai/docs/guides/overview/auth/oauth). Browser authorization returns via a random loopback port on your phone. The default openrouter/free has usage limits. Other models can spend credits. Revoke unused keys [at OpenRouter](https://openrouter.ai/keys).
- An existing v0.3 [CLI connection](bridge/README.md) still works with its original snapshot format, without online excerpts. New CLI setup has been removed. Switching to local mode leaves the saved connection intact. Saving a new remote connection replaces it.

### Optional search

Edit the suggested keywords and tap **Search**. This sends those words to [GDELT](https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/), Wikipedia and potentially [Hacker News via Algolia](https://hn.algolia.com/api). Hong Kong weather topics also fetch the [Hong Kong Observatory nine-day forecast](https://www.hko.gov.hk/en/wxinfo/currwx/fnd.htm) via DATA.GOV.HK without the search words. Never put private information in this box. The search returns up to five results. It can miss relevant sources or be rate limited.

GDELT headlines carry discovery times. Hacker News titles carry submission times. Wikipedia excerpts link to the original article for attribution and licensing under [CC BY-SA](https://creativecommons.org/licenses/by-sa/4.0/). The app shortens excerpts and removes markup. It never reads full articles automatically. Open sources in the external browser, uncheck irrelevant entries and **Preview model input** before analyzing. Search does not itself send anything to an inference provider. Neither model output nor the query can set a destination URL.

Prefer a personal backend with restricted credentials for high-value accounts. [OpenAI recommends keeping API keys off mobile clients](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety). Device encryption reduces exposure at rest. It cannot protect an unlocked compromised device. Never use a shared production key, wallet secret or account password. Use usage limits and revoke unused credentials.

### Cloud analysis

Choose an outcome. Check the refreshed snapshot and expand **Preview model input**. Only **Analyze now** or **Analyze again** sends an inference request. It may cost money. The selected provider or bridge receives public market text, the event URL, an outcome token, available prices, timestamps, selected excerpts where supported, a history summary and a bounded excerpt of the resolution rules. A router can forward requests to a downstream model provider.

The reply appears here automatically. OddsBeam AI checks the final structured suggestion against the selected outcome and accepts only a watch suggestion or a hypothetical buy limit. It hides buy suggestions for stale snapshots, missing quotes or inactive markets. These checks cannot validate claims, estimates, fees, profitability or market ticks. Read the original rules and independently check current evidence.

Leaving the analysis page discards the result. The provider may still process and bill the request. No code from the model is executed and no order is submitted.

## Install and verify

Android 8.0+ with a current Android System WebView. Download the APK and SHA256SUMS from the same release. On a computer with Android SDK Build Tools, check both the file digest and signing identity.

```sh
sha256sum --ignore-missing -c SHA256SUMS
apksigner verify --verbose --print-certs OddsBeam-AI-0.4.0.apk
```

Release signing certificate SHA-256

```text
854ff4238bfef392c3c784813b2db1695b096ba656de71f96ac7bb703a2006d9
```

Both Qwen models ran on Linux ARM64 with the same JNI source. Downloads and integrity checks were exercised, as were Wikipedia, HKO and Hacker News lookups. GDELT returned HTTP 429 during live testing. Its parsing was tested with fixtures. Provider calls, UI previews and OAuth callbacks used simulations. Physical Android hardware, real provider authorization and paid inference remain unverified. Target API 34. The app conservatively requires available storage without trying to reclaim other apps' caches.

## Build and test

Use JDK 17, Android SDK Platform 34, Build Tools 34.0.0 and Node.js 22+ for tests. On Linux or macOS, verify.sh fetches a checksum-pinned org.json test jar from Maven Central. Linux also runs the CLI bridge tests. Set ANDROID_HOME or configure local.properties. The wrapper pins Gradle 8.7 with a SHA-256 checksum. No API keys, npm packages or signing keys are needed to build a debug APK.

```sh
git clone https://github.com/ondondon/tideboard.git
cd tideboard
# See native/README.md for Linux NDK prerequisites.
native/build.sh
./verify.sh
# app/build/outputs/apk/debug/app-debug.apk
./gradlew assembleRelease
# app/build/outputs/apk/release/app-release-unsigned.apk
```

For a portable build without local inference, skip the native build and run `./verify.sh -Pportable assembleDebug lintDebug`. For a device smoke test, change languages, open Weather, save an event, restart and verify the watchlist. Try both outcomes, all chart ranges and the official event link. Check the AI preview, cancel sign-in, verify settings and remove a connection. Use dedicated test credentials if checking an actual provider. No trade is needed.

## Data and privacy

- Local HTML, CSS and JavaScript in [assets](app/src/main/assets) run in Android WebView. The [native layer](app/src/main/java/io/github/ondondon/tideboard) serves packaged resources, checks API routes and handles external links. Only the Android internet permission is requested.
- Public GET requests go directly to [Gamma](https://docs.polymarket.com/api-reference/events/list-events) for events and search, [Data API v2](https://docs.polymarket.com/api-reference/markets/get-a-tokens-price-history) for history, and CLOB for the book. Event images load from Polymarket's image host. Those services receive ordinary network metadata, including your IP, and the queries you request.
- Local storage holds the selected mode, model size, language and watchlist titles and slugs. A separate encrypted profile holds the AI configuration and credential, protected with AES-GCM and Android Keystore. Credentials are handled in native code. The UI sees configuration metadata and analysis text.
- The optional AI connection sends requests to the selected destination. It may retain data under its own policies. API keys do not go to Polymarket. Clearing application storage removes local settings and credentials.

## 繁體中文

OddsBeam AI（原名 Tideboard）係獨立開源 Android 睇盤 App。請直接覆蓋安裝更新，唔使先移除舊版。右上角可以切換繁體中文、英文、日文、西班牙文同德文。市場題目同結算規則保留原文。

1. 喺「天氣」揀城市，或者搜尋市場。撳星號加入自選。
2. 揀市場同結果，睇走勢、買賣盤同結算規則。
3. 喺「關於 → 手機運行」揀 Qwen 0.5B（491 MB）或 1.5B（1.12 GB），用 Wi-Fi 下載，毋須登入或 API 金鑰。手機需要支援 ARM64。其他裝置可裝 portable 版睇盤同使用 API。
4. 有金鑰就去「關於 → API 金鑰」，揀平台，保留預填模型，撳「輸入 API 金鑰」再儲存。唔使開電腦或登入 CLI。自訂相容 API 要填埋網址同模型。平台會按 API 額度收費。
5. 撳「交畀 AI 分析」，可以先改關鍵字，撳「搜尋」，開原文核對，剔走無關資料，再預覽 AI 會收到嘅內容。搜尋會連線，關鍵字會送到搜尋服務。
6. 撳「立即分析」。本地模型只會揀出需核對嘅問題同參考來源，程式會另外列出買賣差價、歷史價格範圍同適用日期嘅天文台預報。API 模式可提供文字分析。兩者都有機會出錯。
7. 如要交易，請自行核對資格、價格同費用，再到 Polymarket 官網處理。App 唔會代你落單。

## Related open-source work

[SmolChat](https://github.com/shubham0204/SmolChat-Android) illustrates JNI inference on Android. [PocketPal AI](https://github.com/a-ghorbani/pocketpal-ai) and [Pocket AI](https://github.com/Airuxn/Pocket-AI) show local models with optional search. OddsBeam uses its own UI and search workflow and builds [llama.cpp](https://github.com/ggml-org/llama.cpp) under its MIT license.

## License

Original code is released under the [MIT license](LICENSE). The Gradle wrapper is distributed under [Apache 2.0](gradle/LICENSE). Third-party market data, images and marks remain with their respective owners.

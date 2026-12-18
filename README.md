# OddsBeam AI

**AI-Powered Prediction Market Tools** · AI 預測市場分析助手

An independent Android viewer for public **Polymarket** events. Find a market, inspect both sides of the book and get an optional AI review inside OddsBeam AI.

[Download OddsBeam AI for Android](https://github.com/ondondon/tideboard/releases/download/v0.5.1/OddsBeam-AI-0.5.1.apk) · [Release notes and checksums](https://github.com/ondondon/tideboard/releases) · [繁體中文](#繁體中文)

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

### Read public sources in the app

Tap **Read event in app** on an event or open a search result to read it without switching apps. The read-only browser displays public market data, weather forecasts and extracted article text. It runs separately from the AI settings. It blocks page scripts, cookies, embedded forms and downloads. Reading a page contacts the source and does not add its full text to the AI prompt. On Android 9 and later you can follow supported links on the same site. Android 8 shows plain text. Some sites block readers or require JavaScript. Use **Open externally** for the full site, account access or trading.

## Get an AI review

Choose **About** or **Analyze with AI** on a market. Choose PocketPal on this device or a saved cloud API connection. No provider key is bundled. Opening the settings makes no inference request.

<p>
  <img src="docs/setup.png" width="31%" alt="Connect to PocketPal on this phone">
  <img src="docs/api.png" width="31%" alt="API key setup with a preset model">
  <img src="docs/advice.png" width="31%" alt="Simulated local review and a Hong Kong forecast example">
</p>

### PocketPal on this phone

1. Install [PocketPal AI separately](https://github.com/a-ghorbani/pocketpal-ai/releases/tag/v1.25.1). The GitHub Android build includes its [local API](https://github.com/a-ghorbani/pocketpal-ai/blob/v1.25.1/docs/local-api-server.md). Download and load a text chat model in PocketPal.
2. In PocketPal **Settings**, turn **Auto Offload/Load** off. Open **Local API server** and enable **Serve the loaded model**. Leave **Allow other devices on the network** off.
3. In OddsBeam AI choose **About → PocketPal → Connect and check model**. The default is `127.0.0.1:8080`. If needed, match the port and enter the separate PocketPal key under **Port and optional key**. Check the model name before analyzing.
4. Select an outcome, check the inputs and tap **Analyze now**. If Android stops PocketPal or you load another model, reconnect. Turn off serving in PocketPal when finished.

Other apps on this phone can reach the same port or claim it while PocketPal is stopped. Confirm PocketPal is serving first. Set a unique local key and never reuse a cloud key. Checking a model name cannot authenticate the app behind a port. OddsBeam calls only the loopback address for this mode. It never switches to a cloud provider automatically. Markets, article reading and source search use the internet.

OddsBeam AI no longer downloads models or includes an inference engine. Upgrades from v0.4 preserve previous model files until you remove them in the PocketPal settings panel in OddsBeam AI. PocketPal manages its own models separately. Model responses can be wrong. The spread, history range and matching Hong Kong forecast are derived separately from public data. A forecast cannot establish a final result.

### API key

Select **API key → provider → Enter API key**. The endpoint and an editable model ID are preset for OpenAI, Anthropic, Google Gemini, DeepSeek, Groq, Mistral, Hugging Face and OpenRouter. Enter a dedicated key in the Android dialog. This saves the connection locally. The first real analysis checks access and may cost money. Keys must have model access and sufficient API quota. A consumer chat subscription may have separate billing, as [OpenAI explains](https://help.openai.com/en/articles/8156019).

- For **Hugging Face Inference**, use a fine-grained token with Inference Providers permission and a [supported model](https://huggingface.co/models?inference_provider=all).
- For **OpenAI-compatible API**, specify a trusted HTTPS Chat Completions endpoint and model. A bare hostname with HTTPS defaults to /v1/chat/completions. No redirects are followed.
- **OpenRouter** accepts an API key or a separate optional [browser sign-in](https://openrouter.ai/docs/guides/overview/auth/oauth). Browser authorization returns via a random loopback port on your phone. The default openrouter/free has usage limits. Other models can spend credits. Revoke unused keys [at OpenRouter](https://openrouter.ai/keys).
- An existing v0.3 [CLI connection](bridge/README.md) still works with its original snapshot format, without online excerpts. New CLI setup has been removed. Switching to local mode leaves the saved connection intact. Saving a new remote connection replaces it.

### Optional search

Edit the suggested keywords and tap **Search**. This sends those words to [GDELT](https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/), Wikipedia and potentially [Hacker News via Algolia](https://hn.algolia.com/api). Hong Kong weather topics also fetch the [Hong Kong Observatory nine-day forecast](https://www.hko.gov.hk/en/wxinfo/currwx/fnd.htm) via DATA.GOV.HK without the search words. Never put private information in this box. The search returns up to five results. Only an official Hong Kong Observatory forecast covering the exact date of a Hong Kong temperature event is initially selected. When available, only the matching day goes into the prompt. Refreshing prices preserves your selected sources. Search again to refresh the excerpts. It can miss relevant sources or be rate limited.

GDELT headlines carry discovery times. Hacker News titles carry submission times. Wikipedia excerpts link to the original article for attribution and licensing under [CC BY-SA](https://creativecommons.org/licenses/by-sa/4.0/). The app shortens excerpts and removes markup. It never reads full articles automatically. Read sources in the app, select relevant entries and **Preview model input** before analyzing. Search does not itself send anything to an inference provider. Neither model output nor the query can set a destination URL.

Prefer a personal backend with restricted credentials for high-value accounts. [OpenAI recommends keeping API keys off mobile clients](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety). Device encryption reduces exposure at rest. It cannot protect an unlocked compromised device. Never use a shared production key, wallet secret or account password. Use usage limits and revoke unused credentials.

### Cloud analysis

Choose an outcome. Check the refreshed snapshot and expand **Preview model input**. Only **Analyze now** or **Analyze again** sends an inference request. It may cost money. The selected provider or bridge receives public market text, the event URL, an outcome token, available prices, timestamps, selected excerpts where supported, a history summary and a bounded excerpt of the resolution rules. A router can forward requests to a downstream model provider.

The reply appears here automatically. OddsBeam AI checks the final structured suggestion against the selected outcome and accepts only a watch suggestion or a hypothetical buy limit. It hides buy suggestions for stale snapshots, missing quotes or inactive markets. These checks cannot validate claims, estimates, fees, profitability or market ticks. Read the original rules and independently check current evidence.

Leaving the analysis page discards the result. The provider may still process and bill the request. No code from the model is executed and no order is submitted.

## Install and verify

Android 8.0+ with a current Android System WebView. Download the APK and SHA256SUMS from the same release. On a computer with Android SDK Build Tools, check both the file digest and signing identity.

```sh
sha256sum --ignore-missing -c SHA256SUMS
apksigner verify --verbose --print-certs OddsBeam-AI-0.5.1.apk
```

Release signing certificate SHA-256

```text
854ff4238bfef392c3c784813b2db1695b096ba656de71f96ac7bb703a2006d9
```

The PocketPal protocol, error cases, provider responses and OAuth callbacks were tested with simulations. The reader was checked against public Polymarket, Wikipedia and Hong Kong Observatory data. Authenticated model discovery, source selection, the reader and a PocketPal response were checked on Android. A small model incorrectly treated a forecast mismatch as proof. When the rules specify an HKO Daily Extract field, the app identifies it separately from the model output. Local requests have a three-minute deadline and a 144-token response limit. Check any incomplete response against the sources. Paid API access remains unverified. Target API 34.

## Build and test

Use JDK 17, Android SDK Platform 34, Build Tools 34.0.0 and Node.js 22+ for tests. On Linux or macOS, verify.sh fetches a checksum-pinned org.json test jar from Maven Central. Linux also runs the CLI bridge tests. Set ANDROID_HOME or configure local.properties. The wrapper pins Gradle 8.7 with a SHA-256 checksum. No API keys, npm packages or signing keys are needed to build a debug APK.

```sh
git clone https://github.com/ondondon/tideboard.git
cd tideboard
./verify.sh
# app/build/outputs/apk/debug/app-debug.apk
./gradlew assembleRelease
# app/build/outputs/apk/release/app-release-unsigned.apk
```

For a device smoke test, change languages, open Weather, save an event, restart and verify the watchlist. Try both outcomes, all chart ranges and the official event link. Open the reader and a source. Connect PocketPal, change the loaded model and check that a new connection is required. Check the AI preview, cancel sign-in, verify settings and remove a connection. Use dedicated test credentials if checking an actual provider. No trade is needed.

## Data and privacy

- Local HTML, CSS and JavaScript in [assets](app/src/main/assets) run in Android WebView. The [native layer](app/src/main/java/io/github/ondondon/tideboard) serves packaged resources, checks API routes and handles external links. Only the Android internet permission is requested.
- Public GET requests go directly to [Gamma](https://docs.polymarket.com/api-reference/events/list-events) for events and search, [Data API v2](https://docs.polymarket.com/api-reference/markets/get-a-tokens-price-history) for history, and CLOB for the book. Event images load from Polymarket's image host. Those services receive ordinary network metadata, including your IP, and the queries you request.
- Local storage holds the selected mode, language and watchlist titles and slugs. Separate local and remote AI profiles protect credentials using AES-GCM and Android Keystore. Credentials are handled in native code. The UI sees configuration metadata and analysis text.
- The optional AI connection sends requests to the selected destination. It may retain data under its own policies. API keys do not go to Polymarket. Clearing application storage removes local settings and credentials.

## 繁體中文

OddsBeam AI（原名 Tideboard）係獨立開源 Android 睇盤 App。請直接覆蓋安裝更新，唔使先移除舊版。右上角可以切換繁體中文、英文、日文、西班牙文同德文。市場題目同結算規則保留原文。

1. 喺「天氣」揀城市，或者搜尋市場。撳星號加入自選。
2. 揀市場同結果，睇走勢、買賣盤同結算規則。
3. 撳「用內置瀏覽器睇事件」，或者開啟搜尋結果，喺 App 內閱讀公開資料。登入同交易要去外部瀏覽器。
4. 想喺手機分析，另外安裝 [PocketPal AI](https://github.com/a-ghorbani/pocketpal-ai/releases/tag/v1.25.1)，喺入面下載同載入模型。去 Settings 關閉 Auto Offload/Load，再去 Local API server 開啟 Serve the loaded model。保持 Allow other devices on the network 關閉。
5. 返 OddsBeam AI「關於 → PocketPal」，撳「連接並檢查模型」。預設只連呢部手機嘅 127.0.0.1:8080。同機其他 App 都可能連到或佔用呢個埠，建議先喺 PocketPal 設定專用金鑰，確認服務開咗先輸入。唔好重用雲端金鑰。斷線唔會自動轉用雲端。
6. 如果用雲端，喺「關於 → API 金鑰」揀平台，保留預填模型，撳「輸入 API 金鑰」再儲存。唔使裝 PocketPal 或登入 CLI。自訂相容 API 要填網址同模型。供應商可能按用量收費。
7. 撳「交畀 AI 分析」，可以先搜尋、剔選有關資料、預覽內容，再撳「立即分析」。只預選符合香港氣溫市場日期嘅天文台預報。預報唔可以用嚟判定結果，結算要按規則查最終實測紀錄。更新報價會保留勾選，想更新摘錄就再搜尋。搜尋會將關鍵字送到搜尋服務。AI 可能出錯，請自己核實原文。App 唔會代你落單。
8. 新版已移除內置模型引擎。之前喺 v0.4 下載嘅模型會保留，可以去 OddsBeam AI 嘅 PocketPal 設定自行刪除。兩個 App 嘅模型檔案各自獨立。

## Related open-source work

[PocketPal AI](https://github.com/a-ghorbani/pocketpal-ai) runs as a separate application. OddsBeam AI uses its public local API. Other examples of mobile model interfaces include [SmolChat](https://github.com/shubham0204/SmolChat-Android) and [Pocket AI](https://github.com/Airuxn/Pocket-AI).

## License

Original code is released under the [MIT license](LICENSE). The Gradle wrapper is distributed under [Apache 2.0](gradle/LICENSE). Third-party market data, images and marks remain with their respective owners.

# OddsBeam AI

**AI-Powered Prediction Market Tools** · AI 預測市場分析助手

An independent Android viewer for public **Polymarket** events. Find a market, inspect both sides of the book and get an optional AI review inside OddsBeam AI.

[Download the signed APK](https://github.com/ondondon/tideboard/releases/download/v0.3.0/OddsBeam-AI-0.3.0.apk) · [Release notes and checksums](https://github.com/ondondon/tideboard/releases) · [繁體中文](#繁體中文)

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

Open **About → Connect AI**, or open a market and choose **Analyze with AI**. One connection is saved at a time. No developer key is bundled with the APK.

<p>
  <img src="docs/setup.png" width="31%" alt="Antigravity CLI setup with personal bridge instructions">
  <img src="docs/advice.png" width="31%" alt="A simulated watch suggestion displayed inside OddsBeam AI">
</p>

### Sign in with OpenRouter

Choose **OpenRouter → Sign in with OpenRouter**. Review the destination and spending limits on the official page, authorize in your browser and return to OddsBeam AI. The [PKCE flow](https://openrouter.ai/docs/guides/overview/auth/oauth) uses a random port on the phone's loopback interface for up to five minutes. The browser may show a 127.0.0.1 address. No separate app registration is needed. If the app restarts or the browser blocks the callback, retry from the app.

The initial choice is [openrouter/free](https://openrouter.ai/openrouter/free), which chooses from available free models. Rate limits and availability vary. Model shortcuts are examples. Enter another supported model ID or select a shortcut and tap **Save model** to switch without signing in again. Other models can spend credits. Removing a connection clears the local copy. Revoke unused grants at [OpenRouter Keys](https://openrouter.ai/keys).

### Other connections

- **API keys** — OpenAI Responses, Anthropic Messages, Google Gemini, DeepSeek, Groq and Mistral. Sign in to the provider's official dashboard to manage keys. Enter the model ID, then enter a dedicated API key in the Android dialog. These connections require API access even if you already pay for a consumer chat subscription.
- **Compatible API** — enter a trusted HTTPS Chat Completions endpoint and model ID. A bare host defaults to `/v1/chat/completions`. The destination receives the bearer key you enter. No redirects are followed.
- **Hugging Face Inference** — enter a model ID from the [catalog](https://huggingface.co/models?inference_provider=all) and a fine-grained token with only the Inference Providers permission. Eligible accounts can use [included monthly credits](https://huggingface.co/docs/inference-providers/pricing) through the Hugging Face router. Check usage and spending controls before sending a request.

### Personal CLI connections

Install the matching [OddsBeam AI Bridge](bridge/README.md) release on your own Linux computer or VPS. If you run an older bridge, update it before selecting a new CLI. Sign in on that host. In the phone app, select a CLI and enter the bridge HTTPS URL ending in `/v1/analyze` plus its private connection token. No shared login or public relay is provided. Each tap requests one analysis of a specific public snapshot.

- **Google Antigravity CLI** uses the official [headless mode](https://antigravity.google/docs/cli/headless/). Use only your own account and check [plan limits and overage settings](https://antigravity.google/docs/plans/). Keep Google credentials inside the official CLI. The [Google FAQ](https://antigravity.google/docs/faq/) explains permitted integrations.
- **GitHub Copilot CLI** uses the [official CLI](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference) on the host. Check your GitHub AI credit allowance and spending limits.
- **Codex CLI** supports an API key or a dedicated device login on the host. **Claude Code CLI** uses a separate Anthropic API key in this bridge.

Prefer a personal backend with restricted credentials for high-value accounts. [OpenAI recommends keeping API keys off mobile clients](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety). Device encryption reduces exposure at rest. It cannot protect an unlocked compromised device. Never use a shared production key, wallet secret or account password. Use usage limits and revoke unused credentials.

### Analyze

Choose an outcome. Check the refreshed snapshot and expand **Preview data to be sent**. Only **Analyze now** or **Analyze again** sends an inference request. It may cost money. The selected provider or bridge receives public market text, the event URL, an outcome token, available prices, timestamps, a history summary and a bounded excerpt of the resolution rules. A router can forward requests to a downstream model provider.

The reply appears here automatically. OddsBeam AI checks the final structured suggestion against the selected outcome and accepts only a watch suggestion or a hypothetical buy limit. It hides buy suggestions for stale snapshots, missing quotes or inactive markets. These checks cannot validate claims, estimates, fees, profitability or market ticks. No live news or forecast retrieval is supplied. Read the original rules and independently check current evidence.

Leaving the analysis page discards the result. The provider may still process and bill the request. No code from the model is executed and no order is submitted.

## Install and verify

Android 8.0+ with a current Android System WebView. Download the APK and SHA256SUMS from the same release. On a computer with Android SDK Build Tools, check both the file digest and signing identity.

```sh
sha256sum -c SHA256SUMS
apksigner verify --verbose --print-certs OddsBeam-AI-0.3.0.apk
```

Release signing certificate SHA-256

```text
854ff4238bfef392c3c784813b2db1695b096ba656de71f96ac7bb703a2006d9
```

This release has been compiled and tested with simulated provider responses and local OAuth callbacks. Physical Android hardware, real provider authorization and paid inference remain unverified. Android lint flags the older target API 34.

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

For a device smoke test, change languages, open Weather, save an event, restart and verify the watchlist. Try both outcomes, all chart ranges and the official event link. Check the AI preview, cancel sign-in, verify settings and remove a connection. Use dedicated test credentials if checking an actual provider. No trade is needed.

## Data and privacy

- Local HTML, CSS and JavaScript in [assets](app/src/main/assets) run in Android WebView. The [native layer](app/src/main/java/io/github/ondondon/tideboard) serves packaged resources, checks API routes and handles external links. Only the Android internet permission is requested.
- Public GET requests go directly to [Gamma](https://docs.polymarket.com/api-reference/events/list-events) for events and search, [Data API v2](https://docs.polymarket.com/api-reference/markets/get-a-tokens-price-history) for history, and CLOB for the book. Event images load from Polymarket's image host. Those services receive ordinary network metadata, including your IP, and the queries you request.
- Local storage holds language and watchlist titles and slugs. A separate encrypted profile holds the AI configuration and credential, protected with AES-GCM and Android Keystore. Credentials are handled in native code. The UI sees configuration metadata and analysis text.
- The optional AI connection sends requests to the selected destination. It may retain data under its own policies. API keys do not go to Polymarket. Clearing application storage removes local settings and credentials.

## 繁體中文

OddsBeam AI（原名 Tideboard）係獨立開源 Android 睇盤 App。請直接覆蓋安裝更新，唔使先移除舊版。右上角可以切換繁體中文、英文、日文、西班牙文同德文。市場題目同結算規則保留原文。

1. 喺「天氣」揀城市，或者搜尋市場。撳星號加入自選。
2. 揀市場同結果，睇走勢、買賣盤同結算規則。
3. 去「關於 → 連接 AI」揀 OpenRouter，用瀏覽器授權後返回。預設 openrouter/free 會揀可用嘅免費模型。轉用其他模型可能扣點。
4. 亦可用自己嘅 OpenAI、Anthropic、Gemini、DeepSeek、Groq、Mistral 或其他相容 API 金鑰。Hugging Face 可用有推理權限嘅權杖及合資格計劃嘅每月點數。
5. Antigravity、GitHub Copilot、Codex、Claude Code 要[自架連接程式](bridge/README.md)。登入留喺自己嘅 Linux 電腦或 VPS，手機只需填入連接網址同連接碼。額度及額外收費按平台設定，Claude Code 呢個接法用 API 另計。
6. 撳「交畀 AI 分析」預覽資料，再撳「立即分析」。建議直接喺 App 顯示，唔使分享或貼返答案。AI 未必有最新消息，請自行核實。
7. 如要交易，撳「前往 Polymarket 官網」，喺官方事件頁重新揀選結果、核對價錢同費用。App 唔會代你落單。

## License

Original code is released under the [MIT license](LICENSE). The Gradle wrapper is distributed under [Apache 2.0](gradle/LICENSE). Third-party market data, images and marks remain with their respective owners.

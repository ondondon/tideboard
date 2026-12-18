# Tideboard 🌊

An independent Android viewer for public **Polymarket** events. Find a market, inspect both sides of the book and take a question to an AI app you choose.

[Download the signed APK](https://github.com/ondondon/tideboard/releases/download/v0.1.0/Tideboard-0.1.0.apk) · [Release notes and checksums](https://github.com/ondondon/tideboard/releases) · [繁體中文](#繁體中文)

English · 繁體中文 · 日本語 · Español · Deutsch

<p>
  <img src="docs/markets.png" width="30%" alt="A Traditional Chinese weather search with a starred event">
  <img src="docs/history.png" width="30%" alt="Price history and five levels of bids and asks">
  <img src="docs/review.png" width="30%" alt="Preview a public snapshot before sharing">
</p>

*Browser previews of the bundled interface using public data on 18 December 2026. Prices are historical snapshots. Dates and times use the device time zone.*

## Explore

- Browse trending, weather, politics, sports, crypto and technology events. Search within a category or tap a city in Weather.
- Star events to keep a watchlist on this device. Refresh for a new snapshot.
- Choose a market and outcome. Drag across a day, week, month or the available history. Compare up to five price levels on each side and read the original resolution rules.
- Share a clean event link or open the international event page. Choose the market and outcome again on the official site. No order or price is passed along.

Tideboard is independent of Polymarket. It has no wallet, authentication, order submission, affiliate code or analytics SDK. Eligibility, access and fees depend on the destination. Check [platform restrictions](https://docs.polymarket.com/api-reference/geoblock) and local requirements. Prices can be delayed and you can lose the entire stake.

## Optional AI review

1. Select an outcome, wait for the chart and order book to load and tap **Analyze with AI**.
2. Inspect the exact text. **Choose AI app** opens the Android share sheet. You can also select and copy the preview manually if your preferred AI client does not handle shared text. Check its privacy policy and costs.
3. Read the response critically. Paste only its final JSON line into **Check a suggestion**. The app checks the selected outcome token and accepts only a watch suggestion or a hypothetical buy limit in US cents. It never executes a suggestion.

The prompt includes public market text, a link, an outcome identifier, available prices, timestamps, a chart summary and a bounded excerpt of the resolution rules. Missing data is marked null. AI can misinterpret the rules or follow misleading market text. The format check cannot validate evidence, freshness, market ticks, fees or profitability.

## Install and verify

Android 8.0+ with a current Android System WebView. Download the APK and SHA256SUMS from the same release. On a computer with Android SDK Build Tools, check both the file digest and signing identity.

```sh
sha256sum -c SHA256SUMS
apksigner verify --verbose --print-certs Tideboard-0.1.0.apk
```

Release signing certificate SHA-256

```text
854ff4238bfef392c3c784813b2db1695b096ba656de71f96ac7bb703a2006d9
```

The first release has been compiled and signature-verified. The interface has been exercised in a mobile-size browser preview. Physical device integration, including Android sharing and external app handoff, remains unverified.

## Build and test

Use JDK 17, Android SDK Platform 34, Build Tools 34.0.0 and Node.js 22+ for tests. Set ANDROID_HOME or configure local.properties. The wrapper pins Gradle 8.7 with a SHA-256 checksum. No API keys, npm packages or signing keys are needed to build a debug APK.

```sh
git clone https://github.com/ondondon/tideboard.git
cd tideboard
./verify.sh
# app/build/outputs/apk/debug/app-debug.apk
./gradlew assembleRelease
# app/build/outputs/apk/release/app-release-unsigned.apk
```

For a manual smoke test, switch languages, open Weather, search a city, save an event, restart and verify the watchlist. Try both outcomes and all chart ranges. Compare with the official event page. Check the AI preview, reject a reply for another token, and verify that Android Back restores the detail page. No trade is needed.

## Data and privacy

- Local HTML, CSS and JavaScript in [assets](app/src/main/assets) run in Android WebView. The [native layer](app/src/main/java/io/github/ondondon/tideboard) serves packaged resources, checks API routes and handles external links. Only the Android internet permission is requested.
- Public GET requests go directly to [Gamma](https://docs.polymarket.com/api-reference/events/list-events) for events and search, [Data API v2](https://docs.polymarket.com/api-reference/markets/get-a-tokens-price-history) for history, and CLOB for the book. Event images load from Polymarket's image host. Those services receive ordinary network metadata, including your IP, and the queries you request.
- Only language and watchlist titles and slugs are saved in local storage. Clearing app storage removes them. Pasted replies stay in the page until you leave the AI view. Sharing is user-initiated and the receiving app controls subsequent processing.

## 繁體中文

Tideboard 係獨立開源 Android 睇盤 App。右上角可以切換繁體中文、英文、日文、西班牙文同德文。市場題目同結算規則保留原文。

1. 喺「天氣」揀城市，或者搜尋市場。撳星號加入自選。
2. 揀市場同結果，睇走勢、買賣盤同結算規則。
3. 撳「交畀 AI 分析」預覽資料，再揀支援文字分享嘅 AI App。可以將回覆最後一行 JSON 貼返入嚟，核對觀望或假設買入限價建議。
4. 如要交易，撳「前往 Polymarket 官網」，喺官方事件頁重新揀選結果、核對價錢同費用。App 唔會代你落單。

## License

Original code is released under the [MIT license](LICENSE). The Gradle wrapper is distributed under [Apache 2.0](gradle/LICENSE). Third-party market data, images and marks remain with their respective owners.

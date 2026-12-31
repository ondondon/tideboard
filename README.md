# OddsBeam AI

**AI-Powered Prediction Market Tools** · AI 預測市場分析助手

An independent Android viewer for public **Polymarket** events. Find a market, inspect both sides of the book and get an optional review from a local model running in **PocketPal AI** on the same phone. Browsing and search work without PocketPal.

[Download OddsBeam AI for Android](https://github.com/ondondon/tideboard/releases/download/v0.6.2/OddsBeam-AI-0.6.2.apk) · [Release notes and checksums](https://github.com/ondondon/tideboard/releases) · [繁體中文](#繁體中文)

Previously **Tideboard**. Install the new APK over your existing copy. The Android application ID, signing certificate, local storage and GitHub repository address are unchanged. Keep the existing app installed to preserve its local data.

English · 繁體中文 · 日本語 · Español · Deutsch

<p>
  <img src="docs/markets.png" width="30%" alt="A Traditional Chinese weather search with a starred event">
  <img src="docs/history.png" width="30%" alt="Price history and five levels of bids and asks">
  <img src="docs/review.png" width="30%" alt="Preview a market snapshot and request an analysis">
</p>

*Mobile-size browser previews with real public data from 18 December 2026. The PocketPal connection, weather excerpt and model response are simulated. Prices are historical snapshots. Dates and times use the device time zone.*

## Explore

- Browse trending, weather, politics, sports, crypto and technology events. Search within a category or tap a city in Weather.
- Sports starts with four events per page. If a list or search response exceeds 16 MiB, the app requests fewer events at the same position. **Load more** continues from there. If a single event still exceeds the limit, try a more specific search.
- Star events to keep a watchlist on this device. Refresh for a new snapshot.
- Choose a market and outcome. Drag across a day, week, month or the available history. Compare up to five price levels on each side and read the original resolution rules.
- Share a clean event link or open the international event page. Choose the market and outcome again on the official site. No order or price is passed along.

OddsBeam AI is independent of Polymarket. It has no wallet, Polymarket sign-in, order submission, affiliate tracking or analytics SDK. Eligibility, access and fees depend on the destination. Check [platform restrictions](https://docs.polymarket.com/api-reference/geoblock) and local requirements. Prices can be delayed and you can lose the entire stake.

### Read public sources in the app

Tap **Read event in app** on an event or open a search result to read it without switching apps. The read-only browser displays public market data, weather forecasts and extracted article text. It runs separately from the AI settings. It blocks page scripts, cookies, embedded forms and downloads. Reading a page contacts the source and does not add its full text to the AI prompt. On Android 9 and later you can follow supported links on the same site. Android 8 shows plain text. Some sites block readers or require JavaScript. Use **Open externally** for the full site, account access or trading.

## Get an AI review

**PocketPal is the only AI connection in v0.6.2.** There is no API key form, account sign-in, cloud inference or CLI connection. OddsBeam does not include a model or an inference engine. PocketPal's [local service](https://github.com/a-ghorbani/pocketpal-ai/blob/v1.25.1/docs/local-api-server.md) serves a downloaded model loaded on the phone. Remote models configured inside PocketPal [cannot be served through that connection](https://github.com/a-ghorbani/pocketpal-ai/blob/v1.25.1/src/store/LocalApiServerStore.ts#L134-L138).

<p>
  <img src="docs/setup.png" width="31%" alt="Check the local PocketPal model on this phone">
  <img src="docs/advice.png" width="31%" alt="Simulated local review with a forecast and a separate resolution field">
</p>

### PocketPal on this phone

1. Install [PocketPal AI separately](https://github.com/a-ghorbani/pocketpal-ai/releases/tag/v1.25.1). The GitHub Android build includes its [local API](https://github.com/a-ghorbani/pocketpal-ai/blob/v1.25.1/docs/local-api-server.md). Download and load a text chat model in PocketPal.
2. In PocketPal **Settings**, turn **Auto Offload/Load** off. Open **Local API server** and enable **Serve the loaded model**. Leave **Allow other devices on the network** off.
3. Open **About → Connect PocketPal** in OddsBeam. Tap **Connect and check model** and check the displayed name. OddsBeam connects to `127.0.0.1:8080` by default. For an unpaired installation you can change the port in connection settings.
4. Choose an outcome and open the analysis. Review the snapshot, select any relevant evidence and check **Preview model input**. Tap **Analyze now** to send that input to the local model. Reconnect after changing the model or restarting PocketPal.
5. Stop serving in PocketPal when finished. Other apps on the phone could reach the same port or claim it while PocketPal is stopped. Verify PocketPal is serving first. A model name alone cannot authenticate the app behind a port.

**Existing users** can install the update over v0.5.1, v0.6.0 or v0.6.1. If the encrypted record disappears while its Android Keystore entry remains, the app stops before sending a model check or an analysis. It leaves the remaining data in place. An encrypted PocketPal pairing works only on its saved port. If the pairing cannot be read, retry. Forgetting it requires confirmation and this version cannot re-enter it. Old encrypted cloud settings stay on the device, unused. This update does not revoke external credentials. Revoke unused credentials directly with the provider. Old v0.4 model files can still be removed explicitly from connection settings. PocketPal manages its own models separately.

**New installations** can connect only when the local PocketPal service accepts requests without a key. Keep network sharing off. If your service requires authentication, keep that protection enabled. You can still browse and search independently.

The reply appears in OddsBeam. Small models can be wrong or stop early. The app shows the spread, price range and matching Hong Kong forecast separately. A forecast cannot establish a final result. Verify the original rules and observation before drawing conclusions. No model code runs in the app and no order is sent.

### Optional search

Edit the suggested keywords and tap **Search**. This sends those words to [GDELT](https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/), Wikipedia and potentially [Hacker News via Algolia](https://hn.algolia.com/api). Hong Kong weather topics also fetch the [Hong Kong Observatory nine-day forecast](https://www.hko.gov.hk/en/wxinfo/currwx/fnd.htm) via DATA.GOV.HK without the search words. Never put private information in this box. The search returns up to five results. Only an official Hong Kong Observatory forecast covering the exact date of a Hong Kong temperature event is initially selected. When available, only the matching day goes into the prompt. Refreshing prices preserves your selected sources. Search again to refresh the excerpts. It can miss relevant sources or be rate limited.

News indexing data comes from [The GDELT Project](https://www.gdeltproject.org/). Headlines carry discovery times. Hacker News titles carry submission times. Wikipedia excerpts and reformatted reader text credit the linked article’s contributors. They are available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) unless otherwise indicated in the original. The app shortens excerpts and removes markup. The project and license buttons open externally only when tapped. They pass no query or market data.

The app never reads full articles automatically. Read sources in the app, select relevant entries and **Preview model input** before analyzing. Search does not itself send anything to an inference provider. Neither model output nor the query can set a destination URL.

## Install and verify

Android 8.0+ with a current Android System WebView. Download the APK and SHA256SUMS from the same release. On a computer with Android SDK Build Tools, check both the file digest and signing identity.

```sh
sha256sum --ignore-missing -c SHA256SUMS
apksigner verify --verbose --print-certs OddsBeam-AI-0.6.2.apk
```

Release signing certificate SHA-256

```text
854ff4238bfef392c3c784813b2db1695b096ba656de71f96ac7bb703a2006d9
```

Version 0.6.2 has pagination tests for oversized responses, loopback tests with a simulated service, encrypted pairing tests and source attribution tests. Browser previews above show v0.6.0. The previous v0.5.1 connection was tested on Android with PocketPal 1.25.1. When the rules specify an HKO Daily Extract field, the app identifies it separately from the model output. Local requests have a three-minute deadline and a 144-token response limit. Target API 34.

## Build and test

Use JDK 17, Android SDK Platform 34, Build Tools 34.0.0 and Node.js 22+ for tests. On Linux or macOS, verify.sh fetches a checksum-pinned org.json test jar from Maven Central. Set ANDROID_HOME or configure local.properties. The wrapper pins Gradle 8.7 with a SHA-256 checksum. No npm packages or private release keys are needed to build a debug APK.

```sh
git clone https://github.com/ondondon/tideboard.git
cd tideboard
./verify.sh
# app/build/outputs/apk/debug/app-debug.apk
./gradlew assembleRelease
# app/build/outputs/apk/release/app-release-unsigned.apk
```

For a device smoke test, change languages, open Weather, save an event, restart and verify the watchlist. Try both outcomes, all chart ranges and the official event link. Open the reader and a source. Connect PocketPal, change the loaded model and check that a new connection is required. Check the AI preview and local result. Stop PocketPal and verify that a connection error cannot trigger remote inference. Use a disposable test profile for pairing removal tests. No trade is needed.

## Data and privacy

- Local HTML, CSS and JavaScript in [assets](app/src/main/assets) run in Android WebView. The [native layer](app/src/main/java/io/github/ondondon/tideboard) serves packaged resources, checks API routes and handles external links. Only the Android internet permission is requested.
- Public GET requests go directly to [Gamma](https://docs.polymarket.com/api-reference/events/list-events) for events and search, [Data API v2](https://docs.polymarket.com/api-reference/markets/get-a-tokens-price-history) for history, and CLOB for the book. Event images load from Polymarket's image host. Those services receive ordinary network metadata, including your IP, and the queries you request.
- Local storage holds the language, watchlist and connection port. Older protected PocketPal pairings stay encrypted using AES-GCM and Android Keystore. The UI receives the port, status and model name. No cloud account is accessed.
- The model receives the public market snapshot and selected excerpts through the phone's loopback interface. Leaving the analysis page discards the result. The browser and public searches still contact external sites.

## 繁體中文

OddsBeam AI（原名 Tideboard）係獨立開源 Android 睇盤 App。請直接覆蓋安裝更新，唔使先移除舊版。右上角可以切換繁體中文、英文、日文、西班牙文同德文。市場題目同結算規則保留原文。

1. 喺「天氣」揀城市，或者搜尋市場。撳星號加入自選。
2. 揀市場同結果，睇走勢、買賣盤同結算規則。
3. 撳「用內置瀏覽器睇事件」，或者開啟搜尋結果，喺 App 內閱讀公開資料。登入同交易要去外部瀏覽器。
4. 想喺手機分析，另外安裝 [PocketPal AI](https://github.com/a-ghorbani/pocketpal-ai/releases/tag/v1.25.1)，喺入面下載同載入模型。去 Settings 關閉 Auto Offload/Load，再去 Local API server 開啟 Serve the loaded model。保持 Allow other devices on the network 關閉。
5. 返 OddsBeam AI「關於 → 連接 PocketPal」，撳「連接並檢查模型」。預設連呢部手機嘅 127.0.0.1:8080。同機其他 App 亦可能連到或佔用呢個埠，請先核對 PocketPal 已開啟服務，用完就關閉。
6. 撳「交畀 AI 分析」，可以先搜尋、剔選有關資料、預覽內容，再撳「立即分析」。搜尋會將關鍵字送到搜尋服務。天文台預報只供參考，結算要按規則查最終實測紀錄。AI 可能出錯，請核實原文。App 唔會代你落單。

**v0.6.2 體育盤載入修正** · 體育分類每頁先載入 4 個事件。清單或搜尋結果超過 16 MiB，App 會由同一位置改為載入較少事件。撳「載入更多」就可以接住睇。如果單一事件仍然太大，請試下縮窄搜尋範圍。

**v0.6.1 配對保護更新** · 如果舊配對嘅加密記錄遺失，但手機仍然留有配對密鑰，App 會停止連接。請先重試，唔好移除配對。搜尋結果會列出新聞索引來源 [The GDELT Project](https://www.gdeltproject.org/)，維基百科摘錄及閱讀頁亦會標明貢獻者、排版改動同 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 授權。撳新聞索引或授權說明按鈕先會去外部網站，唔會附上搜尋字眼。

**v0.6.2 只用 PocketPal 喺手機載入嘅本機模型**，唔會轉接 PocketPal 嘅雲端模型。已移除 API 金鑰輸入、雲端登入同 CLI 連線。舊雲端設定仍然加密保留，新版唔會讀取，亦唔會代你撤銷金鑰。

- 覆蓋安裝可以沿用原本嘅 PocketPal 加密配對同連接埠。讀唔到配對請先重試。移除配對要確認，呢個版本無法重新輸入。之前喺 v0.4 下載嘅模型可以喺連線設定自行刪除。
- 全新安裝只支援毋須金鑰嘅同機服務。如果原有服務需要驗證，請保留保護設定。未連接 PocketPal 照樣可以睇盤、搜尋同閱讀公開資料。

## Related open-source work

[PocketPal AI](https://github.com/a-ghorbani/pocketpal-ai) runs as a separate application. OddsBeam AI uses its public local API. Other examples of mobile model interfaces include [SmolChat](https://github.com/shubham0204/SmolChat-Android) and [Pocket AI](https://github.com/Airuxn/Pocket-AI).

## License

Original code is released under the [MIT license](LICENSE). The Gradle wrapper is distributed under [Apache 2.0](gradle/LICENSE). Third-party market data, articles, search results, images and marks remain subject to their respective terms and licenses.

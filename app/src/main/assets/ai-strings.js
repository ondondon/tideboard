// Each label follows the locale order en, zh-HK, ja, es, de.
globalThis.AILabels = {
  settings: ['AI settings', 'AI 設定', 'AI 設定', 'Ajustes de IA', 'KI-Einstellungen'],
  service: ['Choose a service', '選擇服務', 'サービスを選択', 'Elegir servicio', 'Dienst auswählen'],
  compatible: ['OpenAI-compatible API', '相容 OpenAI 嘅 API', 'OpenAI 互換 API', 'API compatible con OpenAI', 'OpenAI-kompatible API'],
  endpoint: ['Full HTTPS URL', '完整 HTTPS 網址', '完全な HTTPS URL', 'URL HTTPS completa', 'Vollständige HTTPS-URL'],
  model: ['Model ID', '模型 ID', 'モデル ID', 'ID del modelo', 'Modell-ID'],
  apiHint: [
    'Keep the default model or change it. Enter your own API key below. It is encrypted on this phone. API usage may cost extra.',
    '已預填模型，可以直接撳「輸入 API 金鑰」。金鑰會加密儲存喺手機，API 用量可能另計。',
    'ご自身の API キーのみ使用してください。キーはこの端末に暗号化して保存されます。利用上限を設定してください。',
    'Usa solo tu propia clave de API. Se guarda cifrada en este teléfono. Define un límite de uso.',
    'Verwende nur deinen eigenen API-Schlüssel. Er wird verschlüsselt auf diesem Gerät gespeichert. Lege ein Nutzungslimit fest.'
  ],
  customHint: [
    'Only use a service you trust. It will receive the API key you enter and the market data.',
    '只用你信任嘅服務。對方會收到你輸入嘅 API 金鑰同市場資料。',
    '信頼できるサービスのみ使用してください。入力した API キーと市場データがそのサービスに送信されます。',
    'Usa solo un servicio de confianza. Recibirá la clave de API que introduzcas y los datos de mercado.',
    'Wähle nur einen vertrauenswürdigen Dienst. Er erhält den eingegebenen API-Schlüssel und die Marktdaten.'
  ],
  continue: ['Continue setup', '繼續設定', '設定を続ける', 'Continuar la configuración', 'Einrichtung fortsetzen'],
  disconnect: ['Remove connection', '移除連接', '接続を削除', 'Eliminar conexión', 'Verbindung entfernen'],
  confirm: ['Confirm removal', '確定移除', '削除する', 'Confirmar eliminación', 'Entfernen bestätigen'],
  cancel: ['Cancel', '取消', 'キャンセル', 'Cancelar', 'Abbrechen'],
  setup: ['Connect AI', '連接 AI', 'AI に接続', 'Conectar IA', 'KI verbinden'],
  configured: ['Settings saved', '已儲存設定', '設定を保存しました', 'Ajustes guardados', 'Einstellungen gespeichert'],
  cleared: ['Connection removed', '已移除連接', '接続を削除しました', 'Conexión eliminada', 'Verbindung entfernt'],
  invalidConfig: [
    'Check the service URL, key and model ID.',
    '請核對服務網址、金鑰同模型 ID。',
    'サービスの URL、キー、モデル ID を確認してください。',
    'Revisa la URL del servicio, la clave y el ID del modelo.',
    'Prüfe die Dienst-URL, den Schlüssel und die Modell-ID.'
  ],
  unavailable: ['Use the Android app.', '請喺 Android App 使用。', 'Android アプリでご利用ください。', 'Usa la aplicación de Android.', 'Nutze die Android-App.'],
  run: ['Analyze now', '立即分析', '今すぐ分析', 'Analizar ahora', 'Jetzt analysieren'],
  again: ['Analyze again', '再分析', '再分析', 'Volver a analizar', 'Erneut analysieren'],
  loading: [
    'Analyzing… If you go back, the result will be discarded. You may still be charged.',
    '分析中… 返回後唔會顯示結果，但服務仍可能收費。',
    '分析中… 戻ると結果は表示されませんが、料金が発生する場合があります。',
    'Analizando… Si vuelves atrás, se descartará el resultado, pero el servicio podría cobrarte.',
    'Analyse läuft… Wenn du zurückgehst, wird das Ergebnis verworfen. Es können trotzdem Kosten entstehen.'
  ],
  preview: ['Preview data to be sent', '預覽將會傳送嘅資料', '送信内容を確認', 'Ver los datos que se enviarán', 'Zu sendende Daten ansehen'],
  consent: [
    'The public snapshot goes to the selected service only when you tap Analyze. Charges may apply. No wallet details or orders are sent.',
    '撳分析先會將公開市場快照交畀所選服務。對方可能收費。唔會傳送錢包資料或落單。',
    '分析ボタンを押すと、選んだサービスに公開市場データが送信されます。料金が発生する場合があります。ウォレット情報や注文は送信されません。',
    'Los datos públicos del mercado solo se envían al servicio elegido al pulsar Analizar. Puede haber cargos. No se envían datos de la cartera ni órdenes.',
    'Erst wenn du die Analyse startest, gehen die öffentlichen Marktdaten an den gewählten Dienst. Es können Kosten entstehen. Wallet-Daten und Orders werden nicht übermittelt.'
  ],
  auth: [
    'Authentication failed. Set up the connection again.',
    '認證失敗，請重新設定連接。',
    '認証に失敗しました。接続を設定し直してください。',
    'Falló la autenticación. Vuelve a configurar la conexión.',
    'Anmeldung fehlgeschlagen. Richte die Verbindung erneut ein.'
  ],
  busy: [
    'Service busy. Try again later.',
    '服務忙碌，請稍後再試。',
    'サービスが混み合っています。しばらくしてからお試しください。',
    'Servicio ocupado. Inténtalo más tarde.',
    'Der Dienst ist ausgelastet. Versuche es später erneut.'
  ],
  timeout: [
    'Request timed out. Check your usage before retrying.',
    '等候逾時，請先查核用量再試。',
    'タイムアウトしました。再試行の前に利用量をご確認ください。',
    'Se agotó el tiempo de espera. Revisa tu consumo antes de reintentar.',
    'Zeitüberschreitung. Prüfe vor einem neuen Versuch deinen Verbrauch.'
  ],
  network: [
    'Connection failed. Check the URL and network.',
    '連線失敗，請檢查網址同網絡。',
    '接続できません。URL とネットワークを確認してください。',
    'Error de conexión. Revisa la URL y la red.',
    'Verbindung fehlgeschlagen. Prüfe die URL und das Netzwerk.'
  ],
  invalid: [
    'The service returned no usable analysis.',
    '服務未有傳回可用嘅分析。',
    'サービスから有効な分析結果が返されませんでした。',
    'El servicio no devolvió un análisis válido.',
    'Der Dienst hat keine verwertbare Analyse geliefert.'
  ],
  rate: [
    'Usage or request limit reached.',
    '已達用量或請求頻率上限。',
    '利用量またはリクエスト頻度の上限に達しました。',
    'Se alcanzó el límite de uso o de solicitudes.',
    'Nutzungs- oder Anfragelimit erreicht.'
  ],
  error: [
    'Analysis failed. Check your settings.',
    '分析失敗，請檢查設定。',
    '分析に失敗しました。設定を確認してください。',
    'Error de análisis. Revisa los ajustes.',
    'Analyse fehlgeschlagen. Prüfe die Einstellungen.'
  ],
  mismatch: [
    'The suggestion format or outcome did not match. Reply hidden.',
    '建議格式或結果唔符，已隱藏回覆。',
    '提案の形式または選択肢が一致しないため、回答を非表示にしました。',
    'El formato de la sugerencia o el resultado no coincide. Se ocultó la respuesta.',
    'Format oder Ergebnis des Vorschlags stimmt nicht überein. Die Antwort wurde ausgeblendet.'
  ],
  advice: ['AI analysis', 'AI 分析', 'AI 分析', 'Análisis de IA', 'KI-Analyse'],
  snapshot: ['Market snapshot', '市場快照', '市場スナップショット', 'Resumen del mercado', 'Marktüberblick'],
  stale: [
    'Data may be outdated or trading unavailable. Buy suggestion hidden. Go back and refresh.',
    '資料可能已過期，或者市場暫時唔接受交易。已隱藏買入建議，請返回更新。',
    'データが古いか、取引できない可能性があるため、買い提案を非表示にしました。前の画面に戻って更新してください。',
    'Los datos pueden estar desactualizados o el mercado puede no aceptar órdenes. Se ocultó la sugerencia de compra. Vuelve atrás y actualiza.',
    'Die Daten könnten veraltet oder der Handel gesperrt sein. Der Kaufvorschlag wurde ausgeblendet. Gehe zurück und aktualisiere die Daten.'
  ],
  refresh: ['Refresh snapshot', '更新快照', '市場データを更新', 'Actualizar datos', 'Marktdaten aktualisieren'],
  incomplete: [
    'Some data could not be loaded.',
    '部分資料未能載入。',
    '一部のデータを読み込めませんでした。',
    'No se pudieron cargar algunos datos.',
    'Einige Daten konnten nicht geladen werden.'
  ],
  replace: [
    'Saving a new connection replaces the current settings.',
    '儲存新連接會取代現有設定。',
    '新しい接続を保存すると、現在の設定が上書きされます。',
    'Guardar una conexión nueva sustituirá los ajustes actuales.',
    'Beim Speichern einer neuen Verbindung werden die bisherigen Einstellungen ersetzt.'
  ]
};

Object.assign(globalThis.AILabels, {
  account: ['Manage API keys on official site','官網管理金鑰（可選）','公式サイトで API キーを管理','Gestionar claves en la web oficial','API-Schlüssel beim Anbieter verwalten'],
  signin: ['Sign in with OpenRouter','用 OpenRouter 登入','OpenRouter でログイン','Iniciar sesión con OpenRouter','Mit OpenRouter anmelden'],
  loginHint: [
    'Authorize in your browser and return here. The default openrouter/free uses a rotating selection of models. Other models can cost credits.',
    '請喺瀏覽器授權，再返嚟呢度。預設 openrouter/free 會輪流選用免費模型，其他模型可能扣點。',
    'ブラウザで認証してから、この画面に戻ってください。openrouter/free は無料モデルを自動選択します。ほかのモデルは有料の場合があります。',
    'Autoriza en el navegador y vuelve aquí. openrouter/free elige entre modelos gratuitos. Otros modelos pueden consumir créditos.',
    'Im Browser autorisieren und hierher zurückkehren. openrouter/free wählt aus kostenlosen Modellen. Andere Modelle können Guthaben kosten.'
  ],
  saveModel: ['Save model','儲存模型','モデルを保存','Guardar modelo','Modell speichern'],
  revoke: ['Removing a connection clears this device. Revoke the key separately at openrouter.ai/keys.',
    '移除連接只會清除手機設定。要撤銷金鑰，請到 openrouter.ai/keys。',
    '端末から接続を削除してもキーは有効です。openrouter.ai/keys で取り消せます。',
    'La eliminación es local. Revoca la clave en openrouter.ai/keys.',
    'Die Verbindung wird lokal gelöscht. Den Schlüssel unter openrouter.ai/keys widerrufen.'],
  waiting: ['Waiting for browser authorization…','等緊瀏覽器授權…','ブラウザでの認証を待っています…','Esperando autorización…','Warte auf Freigabe im Browser…'],
  loginError: ['Sign-in did not finish. Try again.','登入未完成，請再試。','ログインできませんでした。もう一度お試しください。','No se completó el inicio de sesión. Inténtalo de nuevo.','Anmeldung nicht abgeschlossen. Bitte erneut versuchen.']
});

Object.assign(globalThis.AILabels, {
  hfHint: [
    'Enter a supported model ID and a token with Inference Providers permission. Eligible plans include monthly credits. Check your remaining credits.',
    '填入支援嘅模型 ID，再輸入有 Inference Providers 權限嘅權杖。合資格計劃有每月點數，請先查核餘額。',
    '対応モデル ID と Inference Providers 権限のあるトークンを入力します。対象プランの月間クレジット残高を確認してください。',
    'Introduce un ID de modelo compatible y un token con permiso para Inference Providers. Consulta los créditos mensuales de tu plan.',
    'Gib eine unterstützte Modell-ID und ein Token mit Inference-Providers-Berechtigung ein. Prüfe dein monatliches Guthaben.'
  ],
  browserLogin: ['Browser sign-in','瀏覽器登入','ブラウザでログイン','Acceso en el navegador','Browser-Anmeldung'],
  device:['On device','手機運行','端末内','En el móvil','Auf dem Gerät'],
  key:['API key','API 金鑰','API キー','Clave API','API-Schlüssel'],
  keyEntry:['Enter API key','輸入 API 金鑰','API キーを入力','Introducir clave API','API-Schlüssel eingeben'],
  deviceSetup:['Download a model','下載手機模型','モデルをダウンロード','Descargar un modelo','Modell laden'],
  modelChoice:['Model and size','模型同下載大小','モデルとサイズ','Modelo y tamaño','Modell und Größe'],
  download:['Download from Hugging Face','從 Hugging Face 下載','Hugging Face から入手','Descargar de Hugging Face','Von Hugging Face laden'],
  ready:['Ready offline','已可本地運行','準備完了','Listo sin conexión','Lokal verfügbar'],
  delete:['Delete model','刪除模型','モデルを削除','Borrar modelo','Modell löschen'],
  localHint:[
    'No sign-in or key. 0.5B is lighter. 1.5B uses more memory and may give better answers. Both can make mistakes.',
    '免登入，唔使金鑰。0.5B 較輕巧，1.5B 佔用較多記憶體，答案可能較準確。兩款都有機會出錯。',
    'ログインやキーは不要。0.5B は軽量です。1.5B はより多くのメモリを使いますが、回答が改善する場合があります。誤りにご注意ください。',
    'Sin cuenta ni clave. 0.5B es más ligero. 1.5B consume más memoria y puede responder mejor. Ambos pueden equivocarse.',
    'Kein Konto oder Schlüssel nötig. 0.5B braucht weniger Speicher. 1.5B kann bessere Antworten liefern. Beide können sich irren.'],
  space:['Allow 600 MB. Use Wi-Fi and keep the app open.','預留 600 MB。建議用 Wi-Fi，下載期間保持 App 開啟。','600 MB 必要です。Wi-Fi でアプリを開いたままにしてください。','Reserva 600 MB. Usa wifi y mantén la app abierta.','600 MB freihalten. WLAN nutzen und App geöffnet lassen.'],
  largeSpace:['Allow 1.2 GB. Use Wi-Fi and keep the app open.','預留 1.2 GB。建議用 Wi-Fi，下載期間保持 App 開啟。','1.2 GB 必要です。Wi-Fi でアプリを開いたままにしてください。','Reserva 1,2 GB. Usa wifi y mantén la app abierta.','1,2 GB freihalten. WLAN nutzen und App geöffnet lassen.'],
  unsupported:['On-device AI requires the ARM64 APK and a compatible phone.','手機運行需要 ARM64 版 APK 同相容手機。','対応端末と ARM64 版 APK が必要です。','Necesitas el APK ARM64 y un móvil compatible.','ARM64-APK und kompatibles Gerät erforderlich.'],
  failed:['Download or verification failed. Retry on Wi-Fi.','下載或驗證失敗，請用 Wi-Fi 再試。','ダウンロードまたは検証に失敗。Wi-Fi で再試行してください。','Error de descarga o verificación. Reintenta por wifi.','Download oder Prüfung fehlgeschlagen. Über WLAN erneut versuchen.'],
  storage:['Free up storage before downloading.','儲存空間不足，請先騰出空間。','空き容量が足りません。','Libera espacio antes de descargar.','Vor dem Download Speicherplatz freigeben.'],
  memory:['Low memory. Close other apps or try 0.5B.','記憶體不足，請關閉其他 App 或試用 0.5B。','メモリ不足です。他のアプリを閉じるか 0.5B をお試しください。','Falta memoria. Cierra otras apps o usa 0.5B.','Zu wenig Arbeitsspeicher. Andere Apps schließen oder 0.5B nutzen.'],
  localError:['Local analysis failed. Retry with 0.5B or download the model again.','本地分析失敗，請試 0.5B 或重新下載模型。','端末内での分析に失敗。0.5B を試すか再ダウンロードしてください。','Falló el análisis local. Prueba 0.5B o descarga el modelo de nuevo.','Lokale Analyse fehlgeschlagen. 0.5B versuchen oder Modell neu laden.'],
  localLoading:['Analyzing on your phone… Allow up to two minutes.','手機分析中… 可能要等兩分鐘。','端末で分析中… 最大約2分かかります。','Analizando en tu móvil… Puede tardar dos minutos.','Lokale Analyse läuft… Das kann zwei Minuten dauern.'],
  localConsent:['The model processes the snapshot and checked excerpts on this phone.','模型會喺手機分析快照同已剔選嘅資料。','この端末で市場データと選択した抜粋を分析します。','El móvil procesa los datos y los extractos seleccionados.','Marktdaten und ausgewählte Auszüge werden lokal analysiert.'],
  caution:['Small model · Check every claim against the sources.','小型模型可能誤讀資料，請逐項核對原文。','小型モデルです。原文と照合してください。','Modelo pequeño. Verifica los datos en las fuentes.','Kleines Modell. Aussagen an den Quellen prüfen.'],
  previewData:['Preview model input','預覽 AI 會收到嘅資料','モデルへの入力を確認','Ver datos para la IA','Modelleingabe prüfen'],
  web:['Search for evidence','搜尋參考資料','参考情報を検索','Buscar fuentes','Quellen suchen'],
  searchHint:[
    'Optional. Search sends these words to GDELT, Wikipedia and possibly HN via Algolia. Hong Kong weather also uses HKO. Use public terms only.',
    '自選功能。撳搜尋會將關鍵字交畀 GDELT、維基百科，亦可能經 Algolia 搜尋 Hacker News。香港天氣會另查天文台。請勿輸入私人資料。',
    '任意。検索語は GDELT、Wikipedia、必要なら Algolia の HN に送信されます。香港の天気は香港天文台も参照。個人情報は入力しないでください。',
    'Opcional. Envía las palabras a GDELT, Wikipedia y, si hace falta, HN vía Algolia. Para Hong Kong también consulta el observatorio. Evita datos privados.',
    'Optional. Suchbegriffe gehen an GDELT, Wikipedia und ggf. HN über Algolia. Für Hongkongs Wetter wird auch das HKO abgefragt. Nur öffentliche Begriffe eingeben.'],
  searchNow:['Search','搜尋','検索','Buscar','Suchen'],
  useEvidence:['Analysis includes checked excerpts. Coverage may be incomplete. GDELT dates show discovery.','分析會用已剔選嘅摘錄。資料未必齊全，GDELT 日期係發現時間。','選択した抜粋を分析します。情報は不完全な場合があります。GDELT は検出日時です。','El análisis usa los extractos marcados. Puede faltar información. La fecha GDELT indica detección.','Markierte Auszüge fließen ein. Ergebnisse evtl. unvollständig. GDELT zeigt das Erfassungsdatum.'],
  noResults:['No sources available. Try fewer words or search later.','暫時搵唔到資料，試下減少關鍵字或遲啲再試。','結果なし。単語を減らすか後で再試行してください。','Sin fuentes. Prueba con menos palabras o más tarde.','Keine Quellen. Weniger Wörter verwenden oder später erneut suchen.'],
  overview:[
    'Run Qwen locally or use an API key. Model downloads use Hugging Face. Web search is optional. Results disappear when you leave.',
    '可以喺手機運行 Qwen 或使用 API 金鑰。模型由 Hugging Face 下載。網上搜尋可自由選用，離開分析頁就會清除結果。',
    '端末内の Qwen または API キーを利用できます。モデルは Hugging Face から取得。ウェブ検索は任意で、分析結果は画面を離れると消えます。',
    'Usa Qwen en el móvil o una clave API. Los modelos se descargan de Hugging Face. La búsqueda es opcional. Al salir se borran los resultados.',
    'Qwen lokal oder per API-Schlüssel analysieren. Modelle stammen von Hugging Face. Die Websuche ist optional. Beim Verlassen werden Ergebnisse gelöscht.']
});

Object.assign(globalThis.AILabels, {
  issueA:['Check for a final result. A forecast or estimate cannot establish the outcome.','先核對有冇正式結果。預報或估算唔能夠證實最終結果。','正式な結果を確認してください。予報や推定だけでは確定できません。','Comprueba el resultado oficial. Una previsión no confirma el desenlace.','Das endgültige Ergebnis prüfen. Eine Prognose reicht dafür nicht aus.'],
  issueB:['Compare the publisher with the source named in the resolution rules. Check its original record.','對照結算規則指定嘅來源同報道出處，再查原始紀錄。','判定ルールが指定する情報源と発表元を照合し、原資料を確認してください。','Compara el origen con la fuente que exigen las reglas y verifica el registro original.','Herausgeber mit der in den Regeln genannten Quelle vergleichen und das Original prüfen.'],
  issueC:['Compare the date, time zone and location in the evidence with the exact market conditions.','逐項核對資料嘅日期、時區同地點，確認同市場條件一致。','資料の日付、タイムゾーン、場所が市場の条件と一致するか確認してください。','Contrasta la fecha, zona horaria y ubicación con las condiciones del mercado.','Datum, Zeitzone und Ort mit den Marktbedingungen abgleichen.'],
  issueD:['Look for direct evidence of the selected outcome. A price or headline alone is insufficient.','要搵能夠直接核實所選結果嘅證據。單靠報價或新聞標題未足夠。','選択した結果を直接裏付ける資料を探してください。価格や見出しだけでは不十分です。','Busca pruebas directas del resultado. El precio o el titular por sí solos no bastan.','Direkte Belege für das Ergebnis suchen. Kurs oder Schlagzeile allein reichen nicht.'],
  issueE:['Check the exact threshold, units and rounding in the full rules before comparing values.','比較數值之前，請先核對完整規則嘅界線、單位同四捨五入方法。','数値を比べる前に、しきい値、単位、丸め方を全ルールで確認してください。','Antes de comparar, comprueba el umbral, las unidades y el redondeo en las reglas.','Vor dem Vergleich Grenzwert, Einheit und Rundung anhand der vollständigen Regeln prüfen.'],
  spread:['Bid–ask spread','買賣差價','売買スプレッド','Diferencial','Geld-Brief-Spanne'],
  checkRef:['Review source','建議核對來源','確認する資料','Revisar fuente','Quelle prüfen'],
  hkoForecast:['HKO forecast (HKT)','天文台預報（香港時間）','香港天文台の予報（香港時間）','Previsión HKO (HKT)','HKO-Prognose (HKT)'],
  consent:['Analyze sends the public snapshot and selected excerpts to this service. Charges may apply.','撳分析會將公開快照同已選摘錄交畀呢個服務，可能要收費。','分析時に公開データと選択した抜粋をサービスに送信します。料金が発生する場合があります。','Al analizar se envían los datos públicos y los extractos seleccionados al servicio. Puede tener coste.','Die Analyse sendet Marktdaten und ausgewählte Auszüge an den Dienst. Kosten sind möglich.']
});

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
  key:['API key','API 金鑰','API キー','Clave API','API-Schlüssel'],
  keyEntry:['Enter API key','輸入 API 金鑰','API キーを入力','Introducir clave API','API-Schlüssel eingeben'],
  device:['PocketPal','PocketPal','PocketPal','PocketPal','PocketPal'],
  reader:['Read event in app','用內置瀏覽器睇事件','アプリでイベントを読む','Leer evento en la app','Ereignis in App lesen'],
  deviceSetup:['Connect PocketPal','連接 PocketPal','PocketPal に接続','Conectar PocketPal','PocketPal verbinden'],
  pocketOpen:['Open PocketPal','開啟 PocketPal','PocketPal を開く','Abrir PocketPal','PocketPal öffnen'],
  pocketGet:['Get PocketPal on GitHub','去 GitHub 下載 PocketPal','GitHub から PocketPal を入手','Obtener PocketPal en GitHub','PocketPal auf GitHub laden'],
  localHint:[
    'Load a model in PocketPal. In Settings turn off Auto Offload/Load, then enable Local API server → Serve the loaded model. Keep network sharing off. Return here to connect.',
    '先喺 PocketPal 載入模型。去 Settings 關閉 Auto Offload/Load，再開 Local API server 入面嘅 Serve the loaded model。保持網絡分享關閉，返嚟撳連接。',
    'PocketPal でモデルを読み込み、Settings で Auto Offload/Load をオフにします。Local API server → Serve the loaded model をオンにし、他の端末への共有はオフのまま戻って接続します。',
    'Carga el modelo en PocketPal. En Settings desactiva Auto Offload/Load y activa Local API server → Serve the loaded model. Mantén desactivado el acceso desde la red. Vuelve para conectar.',
    'Modell in PocketPal laden. In Settings Auto Offload/Load ausschalten und Local API server → Serve the loaded model einschalten. Netzwerkfreigabe aus lassen. Hier verbinden.'],
  phoneOnly:['This phone only','只限呢部手機','この端末のみ','Solo este móvil','Nur dieses Gerät'],
  protected:['Key saved','已儲存專用金鑰','キー保存済み','Clave guardada','Schlüssel gespeichert'],
  probe:['Connect and check model','連接並檢查模型','接続してモデルを確認','Conectar y comprobar modelo','Verbinden und Modell prüfen'],
  advanced:['Port and optional key','連接埠同專用金鑰（可選）','ポートと任意のキー','Puerto y clave opcional','Port und optionaler Schlüssel'],
  port:['Port','連接埠','ポート','Puerto','Port'],
  badPort:['Use a port from 1024 to 65535.','連接埠要介乎 1024 同 65535。','ポートは1024〜65535です。','Usa un puerto entre 1024 y 65535.','Port 1024 bis 65535 eingeben.'],
  keyNote:['Other apps on this phone may reach the port. Set a unique key in PocketPal and confirm it is serving before entering it here. Never reuse cloud keys.','其他手機 App 都有機會連到呢個埠。建議喺 PocketPal 設專用金鑰，確認服務已開先喺度輸入。唔好用雲端金鑰。','端末内の他のアプリも接続できます。PocketPal で専用キーを設定し、起動を確認して入力します。クラウドのキーは使わないでください。','Otras apps pueden acceder al puerto. Crea una clave exclusiva en PocketPal y confirma que está activo antes de introducirla. Nunca uses claves de la nube.','Auch andere Apps können auf den Port zugreifen. Eigenen Schlüssel in PocketPal setzen und erst nach dem Start hier eingeben. Keine Cloud-Schlüssel verwenden.'],
  pocketKey:['Enter PocketPal key','輸入 PocketPal 專用金鑰','PocketPal キーを入力','Introducir clave de PocketPal','PocketPal-Schlüssel eingeben'],
  oldModels:['Remove unused v0.4 downloads','刪除舊版 v0.4 下載嘅模型','旧版 v0.4 のモデルを削除','Eliminar modelos de v0.4','Alte v0.4-Modelle entfernen'],
  pocketOffline:['Cannot connect. Check PocketPal is running and the port matches.','連唔到。請檢查 PocketPal 服務有冇開啟，同埋連接埠係咪一致。','接続できません。PocketPal の起動とポートを確認してください。','Sin conexión. Comprueba que PocketPal esté activo y que coincida el puerto.','Keine Verbindung. PocketPal und Port prüfen.'],
  noModel:['Load a model in PocketPal and disable Auto Offload/Load.','請喺 PocketPal 載入模型，並關閉 Auto Offload/Load。','モデルを読み込み、Auto Offload/Load をオフにしてください。','Carga un modelo y desactiva Auto Offload/Load.','Modell laden und Auto Offload/Load ausschalten.'],
  changed:['Model changed. Reconnect to check it.','模型已更改，請重新連接核對。','モデルが変わりました。再接続してください。','El modelo cambió. Vuelve a conectar.','Modell geändert. Erneut verbinden.'],
  pocketAuth:['Check the dedicated PocketPal key below.','請喺下方輸入正確嘅 PocketPal 專用金鑰。','PocketPal 専用キーを確認してください。','Comprueba la clave de PocketPal.','PocketPal-Schlüssel prüfen.'],
  pocketTimeout:['PocketPal timed out. Try a smaller model.','PocketPal 逾時，請試較細嘅模型。','タイムアウト。小さいモデルを試してください。','Tiempo agotado. Prueba un modelo menor.','Zeitlimit erreicht. Kleineres Modell versuchen.'],
  localError:['No valid PocketPal response. Check the model and reconnect.','未收到有效回覆。請核對 PocketPal 模型再連接。','応答が無効です。モデルを確認して再接続してください。','Respuesta no válida. Comprueba el modelo y reconecta.','Ungültige Antwort. Modell prüfen und neu verbinden.'],
  localLoading:['PocketPal is analyzing on this phone. Allow up to 3 minutes.','PocketPal 正喺呢部手機分析，最多等 3 分鐘。','この端末で PocketPal が分析中です。最大3分かかります。','PocketPal está analizando en este teléfono. Puede tardar hasta 3 minutos.','PocketPal analysiert auf diesem Gerät. Das kann bis zu 3 Minuten dauern.'],
  partial:['Incomplete reply. The model reached its limit.','模型已達上限，回覆未完整。','モデルの上限に達したため、回答は途中までです。','Respuesta incompleta. El modelo alcanzó su límite.','Unvollständige Antwort. Das Modell hat sein Limit erreicht.'],
  localConsent:['Send the snapshot and selected excerpts to PocketPal on this phone. No cloud fallback.','快照同選取嘅摘錄會送到呢部手機嘅 PocketPal。唔會自動切換到雲端。','この端末の PocketPal にデータと選択した抜粋を送ります。クラウドには切り替えません。','Se envían datos y extractos a PocketPal en este móvil. Sin cambio a la nube.','Daten und Auszüge gehen an PocketPal auf diesem Gerät. Kein Wechsel zur Cloud.'],
  overview:['Use PocketPal on this phone or an API. Search is optional. The in-app browser is read-only.','可連接同機 PocketPal 或使用 API。搜尋可自由選用，內置瀏覽器只供閱讀。','同じ端末の PocketPal または API を利用。検索は任意、内蔵ブラウザは閲覧専用です。','Usa PocketPal en el móvil o una API. Búsqueda opcional y navegador de solo lectura.','PocketPal auf diesem Gerät oder API nutzen. Optionale Suche und integrierter Lesemodus.'],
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
  useEvidence:[
    'Check excerpts to include in the analysis. Only a Hong Kong Observatory forecast matching the event date is preselected. Results may be incomplete. GDELT dates show discovery.',
    '剔選想交畀 AI 分析嘅摘錄。只會預先剔選涵蓋事件日期嘅香港天文台預報。資料未必齊全，GDELT 日期係發現時間。',
    '分析に使う抜粋を選んでください。対象日の香港天文台の予報のみ初めから選択されています。情報は不完全な場合があります。GDELT の日付は検出日です。',
    'Marca los extractos que quieras analizar. Solo se preselecciona la previsión del Observatorio de Hong Kong para la fecha del evento. Puede faltar información. GDELT indica la fecha de detección.',
    'Wähle Auszüge für die Analyse aus. Nur die Vorhersage des Hong Kong Observatory für den Ereignistag ist vorausgewählt. Ergebnisse können unvollständig sein. GDELT nennt das Erfassungsdatum.'
  ],
  noResults:['No sources available. Try fewer words or search later.','暫時搵唔到資料，試下減少關鍵字或遲啲再試。','結果なし。単語を減らすか後で再試行してください。','Sin fuentes. Prueba con menos palabras o más tarde.','Keine Quellen. Weniger Wörter verwenden oder später erneut suchen.'],
  spread:['Bid–ask spread','買賣差價','売買スプレッド','Diferencial','Geld-Brief-Spanne'],
  checkRef:['Review source','建議核對來源','確認する資料','Revisar fuente','Quelle prüfen'],
  hkoCheck:['A forecast cannot settle this market. Check the final observation under the market rules.','預報無法確認結果。請按結算規則核對當日最終實測紀錄。','予報だけで結果は確定しません。判定ルールに従って当日の確定観測値を確認してください。','La previsión no determina el resultado. Verifica el dato observado definitivo según las reglas.','Eine Prognose entscheidet den Markt nicht. Prüfe den endgültigen Messwert laut Marktregeln.'],
  ruleField:['Field in the rules','規則指定欄位','判定欄','Campo de resolución','Datenfeld laut Regeln'],
  hkoForecast:['HKO forecast (HKT)','天文台預報（香港時間）','香港天文台の予報（香港時間）','Previsión HKO (HKT)','HKO-Prognose (HKT)'],
  consent:['Analyze sends the public snapshot and selected excerpts to this service. Charges may apply.','撳分析會將公開快照同已選摘錄交畀呢個服務，可能要收費。','分析時に公開データと選択した抜粋をサービスに送信します。料金が発生する場合があります。','Al analizar se envían los datos públicos y los extractos seleccionados al servicio. Puede tener coste.','Die Analyse sendet Marktdaten und ausgewählte Auszüge an den Dienst. Kosten sind möglich.']
});

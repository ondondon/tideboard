// Each label follows the locale order en, zh-HK, ja, es, de.
globalThis.AILabels = {
  settings: ['AI settings', 'AI 設定', 'AI 設定', 'Ajustes de IA', 'KI-Einstellungen'],
  service: ['Choose a service', '選擇服務', 'サービスを選択', 'Elegir servicio', 'Dienst auswählen'],
  compatible: ['OpenAI-compatible API', '相容 OpenAI 嘅 API', 'OpenAI 互換 API', 'API compatible con OpenAI', 'OpenAI-kompatible API'],
  endpoint: ['Full HTTPS URL', '完整 HTTPS 網址', '完全な HTTPS URL', 'URL HTTPS completa', 'Vollständige HTTPS-URL'],
  model: ['Model ID', '模型 ID', 'モデル ID', 'ID del modelo', 'Modell-ID'],
  cliHint: [
    'Run OddsBeam AI Bridge on your own computer or VPS. Enter the full URL ending in /v1/analyze, then enter the connection code in the next step.',
    '請喺自己嘅電腦或 VPS 運行 OddsBeam AI Bridge。填入以 /v1/analyze 結尾嘅完整網址，下一步再輸入連接碼。',
    'ご自身の PC または VPS で OddsBeam AI Bridge を起動します。末尾が /v1/analyze の完全な URL を入力し、次の画面で接続コードを入力してください。',
    'Ejecuta OddsBeam AI Bridge en tu equipo o VPS. Introduce la URL completa terminada en /v1/analyze y, en el siguiente paso, el código de conexión.',
    'Starte OddsBeam AI Bridge auf deinem eigenen Rechner oder VPS. Gib die vollständige URL mit der Endung /v1/analyze ein und im nächsten Schritt den Verbindungscode.'
  ],
  apiHint: [
    'Use only your own API key. It is stored encrypted on this phone. Set a usage limit.',
    '只用自己嘅 API 金鑰。金鑰會加密儲存喺呢部手機。請設定用量上限。',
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
  overview: [
    'Connect Antigravity, Copilot, Claude Code or Codex CLI on your own host, or choose an API. The analysis stays on this page and is cleared when you leave.',
    '可以連接自架嘅 Antigravity、Copilot、Claude Code、Codex CLI 或指定 API。AI 分析只留喺本頁，離開就會清除。',
    'ご自身で運用する Antigravity、Copilot、Claude Code、Codex CLI、または指定の API に接続できます。AI の分析結果はこの画面にのみ表示され、画面を離れると消えます。',
    'Conecta tu propia instalación de Antigravity, Copilot, Claude Code o Codex CLI, o elige una API. El análisis de IA solo se muestra en esta página y se borra al salir.',
    'Verbinde deine eigene Installation von Antigravity, Copilot, Claude Code oder Codex CLI oder wähle eine API. Die KI-Analyse wird nur hier angezeigt und beim Verlassen der Seite gelöscht.'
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
  account: ['Manage API keys on official site','登入官網管理 API 金鑰','公式サイトで API キーを管理','Gestionar claves en la web oficial','API-Schlüssel beim Anbieter verwalten'],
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
  agyHint: [
    'Sign in to the official Antigravity CLI on your own Linux host. Use your personal quota only. Review credit overages before analyzing.',
    '先喺自己嘅 Linux 電腦登入官方 Antigravity CLI。只限本人使用，分析前請核對訂閱額度同超額收費設定。',
    'ご自身の Linux 端末で公式 Antigravity CLI にログインしてください。個人利用限定です。利用枠と追加料金の設定を確認してください。',
    'Inicia sesión en la CLI oficial de Antigravity en tu equipo Linux. Solo para uso personal. Revisa el cupo y los cargos por exceso.',
    'Melde dich auf deinem Linux-Rechner bei der offiziellen Antigravity CLI an. Nur für dich. Prüfe Kontingent und Zusatzkosten.'
  ],
  copilotHint: [
    'Use GitHub Copilot CLI on your own Linux host. Requests count toward your GitHub AI credits. Check your spending limit.',
    '喺自己嘅 Linux 電腦設定 GitHub Copilot CLI。分析會使用 GitHub AI 點數，請先核對用量上限。',
    'ご自身の Linux 端末で GitHub Copilot CLI を設定します。GitHub AI クレジットを消費するため、利用上限を確認してください。',
    'Configura GitHub Copilot CLI en tu equipo Linux. Las consultas consumen créditos de IA de GitHub. Revisa tu límite de gasto.',
    'Richte GitHub Copilot CLI auf deinem Linux-Rechner ein. Anfragen verbrauchen GitHub AI Credits. Prüfe dein Ausgabenlimit.'
  ],
  hfHint: [
    'Enter a supported model ID and a token with Inference Providers permission. Eligible plans include monthly credits. Check your remaining credits.',
    '填入支援嘅模型 ID，再輸入有 Inference Providers 權限嘅權杖。合資格計劃有每月點數，請先查核餘額。',
    '対応モデル ID と Inference Providers 権限のあるトークンを入力します。対象プランの月間クレジット残高を確認してください。',
    'Introduce un ID de modelo compatible y un token con permiso para Inference Providers. Consulta los créditos mensuales de tu plan.',
    'Gib eine unterstützte Modell-ID und ein Token mit Inference-Providers-Berechtigung ein. Prüfe dein monatliches Guthaben.'
  ],
  codexHint: [
    'Use a dedicated Codex sign-in or API key on your own host. Usage depends on your account.',
    '喺自己嘅電腦用專用 Codex 登入或 API 金鑰，用量按帳戶計算。',
    'ご自身の端末で専用の Codex ログインまたは API キーを設定してください。利用枠はアカウントによります。',
    'Usa un inicio de sesión dedicado de Codex o una clave API en tu equipo. El uso depende de tu cuenta.',
    'Nutze auf deinem Rechner eine eigene Codex-Anmeldung oder einen API-Schlüssel. Es gelten deine Kontolimits.'
  ],
  claudeHint: [
    'This bridge runs Claude Code with an Anthropic API key and separate API billing.',
    '呢個連接方式用 Anthropic API 金鑰運行 Claude Code，API 用量另計。',
    'この接続では Claude Code に Anthropic API キーを使用し、API 料金が別途発生します。',
    'Esta conexión ejecuta Claude Code con una clave API de Anthropic y facturación de API por separado.',
    'Diese Verbindung verwendet Claude Code mit einem Anthropic-API-Schlüssel und separater API-Abrechnung.'
  ]
});

Object.assign(globalThis.AILabels, {
  browserLogin: ['Browser sign-in','瀏覽器登入','ブラウザでログイン','Acceso en el navegador','Browser-Anmeldung'],
  personalCLI: ['Personal CLI bridge','自架 CLI 連接','個人用 CLI ブリッジ','Puente CLI personal','Eigene CLI-Bridge'],
  accessKey: ['API key or token','API 金鑰或權杖','API キーまたはトークン','Clave API o token','API-Schlüssel oder Token'],
  bridgeGuide: ['Bridge setup guide','自架連接設定指南','ブリッジの設定ガイド','Guía de configuración del puente','Anleitung zur CLI-Bridge']
});

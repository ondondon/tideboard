package io.github.ondondon.tideboard;

import android.app.Activity;
import android.app.AlertDialog;
import android.text.InputType;
import android.view.View;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.function.Consumer;

/** The WebView never creates, reads or pre-populates the credential field. */
final class AiDialog {
    private static String[] labels(String locale) {
        switch (locale == null ? "" : locale) {
            case "zh-HK":
                return new String[]{"設定 AI 分析", "模型", "由 CLI 選擇",
                        "請核對網址。只輸入專供此服務使用的 API 金鑰或橋接權杖。分析時會傳送金鑰及提示詞到以上網址，服務可能收費。",
                        "API 金鑰或橋接權杖", "儲存", "取消", "請輸入有效金鑰或權杖，不可包含空格。"};
            case "ja":
                return new String[]{"AI 分析の設定", "モデル", "CLI が選択",
                        "送信先を確認し、このサービス専用の API キーまたはブリッジトークンを入力してください。分析時にキーとプロンプトが上記の URL に送信されます。料金が発生する場合があります。",
                        "API キーまたはブリッジトークン", "保存", "キャンセル", "空白を含まない有効なキーまたはトークンを入力してください。"};
            case "es":
                return new String[]{"Configurar el análisis con IA", "Modelo", "Elegido por la CLI",
                        "Verifica la dirección. Usa solo una clave API o un token de puente para este servicio. Cada análisis envía la clave y la consulta a esa URL y puede tener un coste.",
                        "Clave API o token de puente", "Guardar", "Cancelar", "Introduce una clave o un token válido sin espacios."};
            case "de":
                return new String[]{"KI-Analyse einrichten", "Modell", "Auswahl durch die CLI",
                        "Prüfe die Adresse. Verwende nur einen API-Schlüssel oder ein Bridge-Token für diesen Dienst. Jede Analyse sendet Schlüssel und Anfrage an diese URL und kann Kosten verursachen.",
                        "API-Schlüssel oder Bridge-Token", "Speichern", "Abbrechen", "Gültigen Schlüssel oder Token ohne Leerzeichen eingeben."};
            default:
                return new String[]{"Set up AI analysis", "Model", "Selected by CLI",
                        "Check the address. Only use an API key or bridge token for this service. Analysis sends the key and prompt to the URL above and may incur charges.",
                        "API key or bridge token", "Save", "Cancel", "Enter a valid key or token without spaces."};
        }
    }

    static AlertDialog create(Activity activity, AiProvider provider, String locale, Consumer<String> done) {
        String[] copy = labels(locale);
        ScrollView scroll = new ScrollView(activity);
        LinearLayout content = new LinearLayout(activity);
        content.setOrientation(LinearLayout.VERTICAL);
        int margin = Math.round(20 * activity.getResources().getDisplayMetrics().density);
        content.setPadding(margin, margin, margin, 0);
        scroll.addView(content);
        TextView details = new TextView(activity);
        details.setTextDirection(View.TEXT_DIRECTION_LTR);
        String model = provider.model.isEmpty() ? copy[2] : provider.model;
        String description = String.join("\n", provider.kind, provider.endpoint, copy[1] + " · " + model, "", copy[3]);
        details.setText(description);
        details.setTextSize(16);
        content.addView(details);
        EditText field = new EditText(activity);
        field.setHint(copy[4]);
        field.setSingleLine(true);
        field.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD
                | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        field.setImeOptions(EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING
                | EditorInfo.IME_FLAG_NO_EXTRACT_UI | EditorInfo.IME_ACTION_DONE);
        field.setSaveEnabled(false);
        field.setSaveFromParentEnabled(false);
        field.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        field.setFilterTouchesWhenObscured(true);
        content.addView(field);
        AlertDialog dialog = new AlertDialog.Builder(activity)
                .setTitle(copy[0])
                .setView(scroll)
                .setPositiveButton(copy[5], null)
                .setNegativeButton(copy[6], (d, which) -> done.accept(null))
                .setOnCancelListener(d -> done.accept(null))
                .setOnDismissListener(d -> field.getText().clear())
                .create();
        dialog.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        dialog.setOnShowListener(d -> {
            View save = dialog.getButton(AlertDialog.BUTTON_POSITIVE);
            save.setFilterTouchesWhenObscured(true);
            save.setOnClickListener(button -> {
                String token = field.getText().toString();
                if (!AiProvider.validToken(token)) {
                    field.setError(copy[7]);
                    return;
                }
                save.setEnabled(false);
                field.getText().clear();
                dialog.dismiss();
                done.accept(token);
            });
        });
        return dialog;
    }
}

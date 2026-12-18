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
                        "請核對網址。只輸入專供此服務使用的 API 金鑰。分析時會傳送金鑰及提示詞到以上網址，服務可能收費。",
                        "API 金鑰", "儲存", "取消", "請輸入有效金鑰或權杖，不可包含空格。"};
            case "ja":
                return new String[]{"AI 分析の設定", "モデル", "CLI が選択",
                        "送信先を確認し、このサービス専用の API キーを入力してください。分析時にキーとプロンプトが上記の URL に送信されます。料金が発生する場合があります。",
                        "API キー", "保存", "キャンセル", "空白を含まない有効なキーまたはトークンを入力してください。"};
            case "es":
                return new String[]{"Configurar el análisis con IA", "Modelo", "Elegido por la CLI",
                        "Verifica la dirección. Usa solo una clave API para este servicio. Cada análisis envía la clave y la consulta a esa URL y puede tener un coste.",
                        "Clave API", "Guardar", "Cancelar", "Introduce una clave o un token válido sin espacios."};
            case "de":
                return new String[]{"KI-Analyse einrichten", "Modell", "Auswahl durch die CLI",
                        "Prüfe die Adresse. Verwende nur einen API-Schlüssel für diesen Dienst. Jede Analyse sendet Schlüssel und Anfrage an diese URL und kann Kosten verursachen.",
                        "API-Schlüssel", "Speichern", "Abbrechen", "Gültigen Schlüssel oder Token ohne Leerzeichen eingeben."};
            default:
                return new String[]{"Set up AI analysis", "Model", "Selected by CLI",
                        "Check the address. Only use an API key for this service. Analysis sends the key and prompt to the URL above and may incur charges.",
                        "API key", "Save", "Cancel", "Enter a valid key or token without spaces."};
        }
    }

    static AlertDialog create(Activity activity, AiProvider provider, String locale, Consumer<String> done) {
        String[] copy = labels(locale);
        String model = provider.model.isEmpty() ? copy[2] : provider.model;
        String description = String.join("\n", provider.endpoint, copy[1] + " · " + model, "", copy[3]);
        return create(activity, copy, description, done);
    }

    static AlertDialog pocket(Activity activity, int port, String locale, Consumer<String> done) {
        String[] copy = labels(locale);
        copy[0] = "PocketPal · " + copy[4];
        String note;
        switch (locale == null ? "" : locale) {
            case "zh-HK": note = "只輸入 PocketPal 本機專用金鑰。切勿輸入雲端 API 金鑰。"; break;
            case "ja": note = "PocketPal 専用キーのみ入力してください。クラウドのキーは使用しないでください。"; break;
            case "es": note = "Usa solo la clave local de PocketPal. No introduzcas claves de la nube."; break;
            case "de": note = "Nur den lokalen PocketPal-Schlüssel verwenden. Keine Cloud-Schlüssel eingeben."; break;
            default: note = "Only enter a dedicated PocketPal key. Never use a cloud API key here.";
        }
        return create(activity, copy, "127.0.0.1:" + port + "\n" + note, done);
    }

    private static AlertDialog create(Activity activity, String[] copy, String description, Consumer<String> done) {
        ScrollView scroll = new ScrollView(activity);
        LinearLayout content = new LinearLayout(activity);
        content.setOrientation(LinearLayout.VERTICAL);
        int margin = Math.round(20 * activity.getResources().getDisplayMetrics().density);
        content.setPadding(margin, margin, margin, 0);
        scroll.addView(content);
        TextView details = new TextView(activity);
        details.setTextDirection(View.TEXT_DIRECTION_LTR);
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

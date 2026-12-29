package com.agam.cycletracker;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.view.HapticFeedbackConstants;
import android.webkit.WebView;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Saving a file, printing and tap feedback for the web app. Needs no Android permissions. */
@CapacitorPlugin(name = "Cycle")
public class CyclePlugin extends Plugin {

    @PluginMethod
    public void saveFile(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("mime", "application/json"))
            .putExtra(Intent.EXTRA_TITLE, call.getString("name", "cycle-backup.json"));
        startActivityForResult(call, intent, "fileChosen");
    }

    @ActivityCallback
    private void fileChosen(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri uri = result.getData() == null ? null : result.getData().getData();
        if (result.getResultCode() != Activity.RESULT_OK || uri == null) {
            call.resolve(new JSObject().put("saved", false));
            return;
        }
        try (OutputStream out = getContext().getContentResolver().openOutputStream(uri, "wt")) {
            out.write(call.getString("text", "").getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            call.reject("Could not write the file", e);
            return;
        }
        call.resolve(new JSObject().put("saved", true));
    }

    @PluginMethod
    public void print(PluginCall call) {
        String title = call.getString("title", "Cycle");
        getActivity().runOnUiThread(() -> {
            WebView web = getBridge().getWebView();
            PrintManager manager = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
            manager.print(title, web.createPrintDocumentAdapter(title), new PrintAttributes.Builder().build());
            call.resolve();
        });
    }

    @PluginMethod
    public void haptic(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            getBridge().getWebView().performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
            call.resolve();
        });
    }
}

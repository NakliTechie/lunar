package com.naklitechie.lunarpad;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Opens the Android print dialog for the clinician summary, so it can go to a
 * printer or be saved as a PDF.
 *
 * A web view ignores window.print(), so the native glue (mobile/src/native.js)
 * routes the web app's print call here with the summary as a standalone HTML
 * document. The plugin loads that document into an offscreen web view and
 * prints it, which lays it out at paper size; printing the app's own web view
 * would print the phone-width screen.
 */
@CapacitorPlugin(name = "LPPrint")
public class LPPrintPlugin extends Plugin {

    // Held so the offscreen web view is not collected while the dialog is open.
    private WebView printView;

    @PluginMethod
    public void printPage(PluginCall call) {
        final String jobName = call.getString("jobName", "Lunar Pad");
        final String html = call.getString("html");
        if (html == null || html.isEmpty()) {
            call.reject("Nothing to print");
            return;
        }

        getActivity()
            .runOnUiThread(
                () -> {
                    try {
                        PrintManager printManager = (PrintManager) getContext()
                            .getSystemService(Context.PRINT_SERVICE);
                        if (printManager == null) {
                            call.reject("Printing is not available on this device");
                            return;
                        }

                        WebView view = new WebView(getContext());
                        // The summary is static markup; it needs no script.
                        view.getSettings().setJavaScriptEnabled(false);
                        view.setWebViewClient(
                            new WebViewClient() {
                                @Override
                                public void onPageFinished(WebView loaded, String url) {
                                    PrintDocumentAdapter adapter = loaded.createPrintDocumentAdapter(jobName);
                                    PrintAttributes attributes = new PrintAttributes.Builder()
                                        .setMediaSize(PrintAttributes.MediaSize.UNKNOWN_PORTRAIT)
                                        .build();
                                    printManager.print(jobName, adapter, attributes);
                                    call.resolve();
                                }
                            }
                        );
                        printView = view;
                        view.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
                    } catch (Exception error) {
                        call.reject("Printing failed: " + error.getMessage(), error);
                    }
                }
            );
    }
}

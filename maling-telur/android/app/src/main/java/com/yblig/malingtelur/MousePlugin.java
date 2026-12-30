package com.yblig.malingtelur;

import android.os.Build;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.webkit.WebView;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;

/** Kunci kursor mouse selama klik kanan ditahan. WebView Android gak punya pointer lock, jadi lewat pointer capture. */
@CapacitorPlugin(name = "Mouse")
public class MousePlugin extends Plugin {
    private boolean held = false;

    private void js(String s) {
        getBridge().getWebView().evaluateJavascript(s, null);
    }

    @PluginMethod
    public void lock(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            JSObject r = new JSObject();
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
                call.resolve(r.put("ok", false));
                return;
            }
            WebView w = getBridge().getWebView();
            held = false;
            w.setOnCapturedPointerListener((v, e) -> {
                if (!e.isFromSource(InputDevice.SOURCE_MOUSE_RELATIVE)) {
                    finish();
                    return true;
                }
                if ((e.getButtonState() & MotionEvent.BUTTON_SECONDARY) == 0) {
                    finish();
                    return true;
                }
                held = true;
                float x = e.getX(), y = e.getY();
                for (int i = 0; i < e.getHistorySize(); i++) {
                    x += e.getHistoricalX(i);
                    y += e.getHistoricalY(i);
                }
                if (x != 0 || y != 0) js(String.format(Locale.US, "window.__cap&&__cap(%.2f,%.2f)", x, y));
                return true;
            });
            w.requestFocus();
            w.requestPointerCapture();
            call.resolve(r.put("ok", true));
        });
    }

    @PluginMethod
    public void unlock(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            // batal palsu dari WebView pas kursor baru dikunci: tombolnya masih ditahan, jangan dilepas
            if (!held) finish();
            call.resolve(new JSObject().put("held", held));
        });
    }

    void finish() {
        held = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) getBridge().getWebView().releasePointerCapture();
        js("window.__capEnd&&__capEnd()");
    }

    @Override
    protected void handleOnPause() {
        if (held) finish();
    }
}

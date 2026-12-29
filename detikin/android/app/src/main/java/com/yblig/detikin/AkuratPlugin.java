package com.yblig.detikin;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "Akurat")
public class AkuratPlugin extends Plugin {

    @PluginMethod
    public void battery(PluginCall call) {
        JSObject o = Pemantau.baca(getContext());
        if (o == null) call.reject("battery unavailable"); else call.resolve(o);
    }

    @PluginMethod
    public void syncTime(PluginCall call) {
        new Thread(() -> {
            Waktu.Sample s = Waktu.sinkron();
            if (s == null) { call.reject("offline"); return; }
            JSObject o = new JSObject();
            o.put("offset", s.offset);
            o.put("error", s.rtt / 2);
            o.put("server", s.server);
            call.resolve(o);
        }).start();
    }

    @PluginMethod
    public void overlayStatus(PluginCall call) {
        call.resolve(new JSObject().put("aktif", OverlayService.aktif != null));
    }

    /** Simpan setelan overlay, langsung kepake kalau overlaynya lagi nyala. */
    @PluginMethod
    public void overlaySet(PluginCall call) {
        getContext().getSharedPreferences("overlay", Context.MODE_PRIVATE).edit()
            .putString("isi", call.getData().toString()).apply();
        getActivity().runOnUiThread(() -> {
            if (OverlayService.aktif != null) OverlayService.aktif.muatSetelan(call.getData().toString());
            call.resolve();
        });
    }

    @PluginMethod
    public void bukaIzin(PluginCall call) { buka(call, new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)); }

    @PluginMethod
    public void bukaInfo(PluginCall call) {
        buka(call, new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName())));
    }

    private void buka(PluginCall call, Intent i) {
        try { getActivity().startActivity(i); call.resolve(); } catch (Exception e) { call.reject("gagal"); }
    }

    @PluginMethod
    public void keepAwake(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", true));
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            call.resolve();
        });
    }
}

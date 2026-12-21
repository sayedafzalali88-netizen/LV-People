package pro.mirrorhr.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.core.content.ContextCompat;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;

/** Bridge between the web app and the always-on tracking service. */
@CapacitorPlugin(name = "MhrTrack")
public class MhrTrackPlugin extends Plugin {

    static JSONObject status(Context c) {
        JSONObject o = new JSONObject();
        try {
            boolean fine = ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
            boolean bg = Build.VERSION.SDK_INT < 29 ? fine : ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_BACKGROUND_LOCATION) == PackageManager.PERMISSION_GRANTED;
            LocationManager lm = (LocationManager) c.getSystemService(Context.LOCATION_SERVICE);
            boolean gps = lm != null && lm.isProviderEnabled(LocationManager.GPS_PROVIDER);
            boolean act = Build.VERSION.SDK_INT < 29 || ContextCompat.checkSelfPermission(c, Manifest.permission.ACTIVITY_RECOGNITION) == PackageManager.PERMISSION_GRANTED;
            PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
            boolean batt = pm != null && pm.isIgnoringBatteryOptimizations(c.getPackageName());
            boolean cam = ContextCompat.checkSelfPermission(c, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
            boolean notif = Build.VERSION.SDK_INT >= 33 ? ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
                    : androidx.core.app.NotificationManagerCompat.from(c).areNotificationsEnabled();
            o.put("cam", cam).put("notif", notif);
            o.put("fine", fine).put("bg", bg).put("gps", gps).put("act", act).put("batt", batt).put("svc", TrackService.running);
        } catch (Exception e) { }
        return o;
    }

    /** configure({url, key, token}) – saved on the phone for the service. */
    @PluginMethod public void configure(PluginCall call) {
        SharedPreferences.Editor e = TrackStore.p(getContext()).edit();
        if (call.hasOption("url")) e.putString("url", call.getString("url"));
        if (call.hasOption("key")) e.putString("key", call.getString("key"));
        if (call.hasOption("token")) e.putString("token", call.getString("token"));
        e.apply();
        call.resolve();
    }

    /** setCfg(cfg) – the same settings the server gives (on, mode, wins, every_min, every_m). */
    @PluginMethod public void setCfg(PluginCall call) {
        TrackStore.applyCfg(getContext(), call.getData());
        BootReceiver.schedule(getContext());
        call.resolve();
    }

    @PluginMethod public void start(PluginCall call) {
        TrackService.startIfNeeded(getContext());
        BootReceiver.schedule(getContext());
        call.resolve(new JSObject().put("running", TrackService.running));
    }

    @PluginMethod public void stop(PluginCall call) {
        getContext().stopService(new Intent(getContext(), TrackService.class));
        call.resolve();
    }

    @PluginMethod public void getStatus(PluginCall call) {
        try {
            JSObject r = JSObject.fromJSONObject(status(getContext()));
            SharedPreferences s = TrackStore.p(getContext());
            r.put("lastPointAt", s.getLong("last_pt", 0));
            r.put("pending", TrackStore.queue(getContext()).length());
            r.put("steps", TrackStore.stepsToday(getContext()));
            r.put("hasToken", !s.getString("token", "").isEmpty());
            call.resolve(r);
        } catch (Exception e) { call.reject(e.getMessage()); }
    }

    /** requestPerms({which:['loc','cam','act','notif']}) – ask the phone for these (default: all). "Allow all the time" is a separate Android screen: openSettings('app'). */
    @PluginMethod public void requestPerms(PluginCall call) {
        java.util.List<String> want = new java.util.ArrayList<>();
        try { com.getcapacitor.JSArray w = call.getArray("which"); if (w != null) for (int i = 0; i < w.length(); i++) want.add(w.getString(i)); } catch (Exception e) { }
        boolean all = want.isEmpty();
        java.util.ArrayList<String> need = new java.util.ArrayList<>();
        java.util.ArrayList<String> all_ = new java.util.ArrayList<>();
        if (all || want.contains("loc")) { all_.add(Manifest.permission.ACCESS_FINE_LOCATION); all_.add(Manifest.permission.ACCESS_COARSE_LOCATION); }
        if (all || want.contains("cam")) all_.add(Manifest.permission.CAMERA);
        if ((all || want.contains("act")) && Build.VERSION.SDK_INT >= 29) all_.add(Manifest.permission.ACTIVITY_RECOGNITION);
        if ((all || want.contains("notif")) && Build.VERSION.SDK_INT >= 33) all_.add(Manifest.permission.POST_NOTIFICATIONS);
        for (String p : all_) if (ContextCompat.checkSelfPermission(getContext(), p) != PackageManager.PERMISSION_GRANTED) need.add(p);
        if (Build.VERSION.SDK_INT == 29 && want.contains("bg") && ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_BACKGROUND_LOCATION) != PackageManager.PERMISSION_GRANTED)
            need.add(Manifest.permission.ACCESS_BACKGROUND_LOCATION);
        if (!need.isEmpty()) androidx.core.app.ActivityCompat.requestPermissions(getActivity(), need.toArray(new String[0]), 4401);
        call.resolve();
    }

    /** openSettings({type}) – type: 'app' (permissions page), 'location', 'battery'. */
    @PluginMethod public void openSettings(PluginCall call) {
        String t = call.getString("type", "app");
        Intent i;
        if ("location".equals(t)) i = new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS);
        else if ("battery".equals(t)) {
            i = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
        } else i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { getContext().startActivity(i); } catch (Exception e) {
            try { getContext().startActivity(new Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception e2) { }
        }
        call.resolve();
    }

    /** uploadNow() – push saved points and refresh the settings (used before punch-in checks). */
    @PluginMethod public void uploadNow(PluginCall call) {
        new Thread(() -> { boolean ok = TrackService.upload(getContext()); call.resolve(new JSObject().put("ok", ok)); }).start();
    }
}

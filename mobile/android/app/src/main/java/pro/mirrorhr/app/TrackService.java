package pro.mirrorhr.app;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.hardware.*;
import android.location.*;
import android.os.*;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import org.json.*;
import java.io.*;
import java.net.*;

/** Foreground service: records GPS + steps during the shift even with the app closed, uploads by itself. */
public class TrackService extends Service implements LocationListener, SensorEventListener {
    static volatile boolean running = false;
    private static TrackService me;
    private boolean gpsOn = false, netOn = false, stepOn = false;
    private String shownMode = "";
    private PowerManager.WakeLock wl;
    private boolean sending = false;
    private long lastUp = 0;
    private LocationManager lm;
    private SensorManager sm;
    private Handler h;
    private Location lastSaved;
    private long lastSavedAt = 0;
    private static final long UPLOAD_MS = 2 * 60 * 1000;

    static void startIfNeeded(Context c) {
        try {
            TrackService t = me;
            if (running && t != null) {
                Runnable go = () -> { t.startSensors(); t.beat(); };
                if (Looper.myLooper() == Looper.getMainLooper()) go.run(); else new Handler(Looper.getMainLooper()).post(go);
                return;
            }
            if (!TrackStore.inShift(c)) return;
            ContextCompat.startForegroundService(c, new Intent(c, TrackService.class));
        } catch (Exception e) { /* the phone may refuse a background start; the app or next alarm retries */ }
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent i, int f, int id) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26)
            nm.createNotificationChannel(new NotificationChannel("mhr_track", "Tracking", NotificationManager.IMPORTANCE_LOW));
        Notification n = note();
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(7001, n, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
            else startForeground(7001, n);
        } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
        if (!TrackStore.inShift(this)) { stopSelf(); return START_NOT_STICKY; }
        if (!running) {
            running = true;
            me = this;
            h = new Handler(Looper.getMainLooper());
            startSensors();
            h.postDelayed(tick, 20000);
        }
        return START_STICKY;
    }

    /** The text says what is true for this person: all day, or only during the shift. */
    private Notification note() {
        shownMode = TrackStore.p(this).getString("mode", "shift");
        return new NotificationCompat.Builder(this, "mhr_track")
                .setSmallIcon(getApplicationInfo().icon)
                .setContentTitle("Mirror-HR · Tracking On")
                .setContentText("24h".equals(shownMode) ? "Your location is recorded all day (24 hours). Only Admin can see it."
                        : "Your location is recorded only during your shift. Only Admin can see it.")
                .setOngoing(true).setOnlyAlertOnce(true).setPriority(NotificationCompat.PRIORITY_LOW).build();
    }

    /** Starts whatever is not running yet. Called again when the app is opened and on each upload, so a permission given later works without a restart. */
    private void startSensors() {
        if (!running) return;
        try {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                if (lm == null) lm = (LocationManager) getSystemService(LOCATION_SERVICE);
                if (!gpsOn && lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                    lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 30000, 0, this, Looper.getMainLooper()); gpsOn = true;
                }
                if (!netOn && lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                    lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 60000, 0, this, Looper.getMainLooper()); netOn = true;
                }
            }
        } catch (SecurityException e) { }
        if (!stepOn) try {
            sm = (SensorManager) getSystemService(SENSOR_SERVICE);
            Sensor s = sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
            boolean act = Build.VERSION.SDK_INT < 29 || ContextCompat.checkSelfPermission(this, Manifest.permission.ACTIVITY_RECOGNITION) == PackageManager.PERMISSION_GRANTED;
            if (s != null && act) stepOn = sm.registerListener(this, s, SensorManager.SENSOR_DELAY_NORMAL);
        } catch (Exception e) { }
    }

    @Override public void onLocationChanged(Location l) {
        if (!TrackStore.inShift(this)) { beat(); return; }   /* the shift is over: nothing more is saved */
        if (l != null) save(l);
        beat();
    }
    private void save(Location l) {
        if (l.getAccuracy() > 150) return;
        int everyMin = TrackStore.p(this).getInt("every_min", 2), everyM = TrackStore.p(this).getInt("every_m", 50);
        long now = System.currentTimeMillis();
        if (lastSaved != null && now - lastSavedAt < everyMin * 60000L && l.distanceTo(lastSaved) < everyM) return;
        try {
            JSONObject o = new JSONObject();
            o.put("t", l.getTime() > 0 ? l.getTime() : now).put("lat", l.getLatitude()).put("lng", l.getLongitude()).put("acc", l.getAccuracy());
            int st = TrackStore.stepsToday(this);
            if (st > 0) o.put("steps", st);
            TrackStore.add(this, o);
            lastSaved = l; lastSavedAt = now;
        } catch (Exception e) { }
    }
    @Override public void onSensorChanged(SensorEvent e) { if (e.values.length > 0) TrackStore.addSteps(this, e.values[0]); }
    @Override public void onAccuracyChanged(Sensor s, int a) { }
    @Override public void onStatusChanged(String p, int s, Bundle b) { }
    @Override public void onProviderEnabled(String p) { }
    @Override public void onProviderDisabled(String p) { }

    private final Runnable tick = new Runnable() {
        @Override public void run() { beat(); h.postDelayed(this, UPLOAD_MS); }
    };

    /**
     * Sends the saved points when 2 minutes have passed, and stops when the shift is over. Main thread only.
     * The tick above stands still while the phone sleeps, so each new location and the 15-minute alarm call this too.
     */
    private void beat() {
        if (!running || sending) return;
        long now = SystemClock.elapsedRealtime();
        if (TrackStore.inShift(this) && lastUp > 0 && now - lastUp < UPLOAD_MS - 5000) return;
        sending = true; lastUp = now;
        try {
            if (wl == null) {
                wl = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "mirrorhr:track");
                wl.setReferenceCounted(false);
            }
            wl.acquire(60000);   /* keeps the phone awake only for this one sending */
        } catch (Exception e) { }
        new Thread(() -> {
            upload(TrackService.this);
            h.post(() -> {
                sending = false;
                if (!TrackStore.inShift(TrackService.this)) stopSelf();
                else {
                    startSensors();
                    if (!shownMode.equals(TrackStore.p(TrackService.this).getString("mode", "shift")))
                        try { ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(7001, note()); } catch (Exception e) { }
                }
                free();
            });
        }).start();
    }
    private void free() { try { if (wl != null && wl.isHeld()) wl.release(); } catch (Exception e) { } }

    /** Send saved points (and the phone's status) and read the settings back. Also used by the app. */
    static synchronized boolean upload(Context c) {
        SharedPreferences s = TrackStore.p(c);
        String tok = s.getString("token", ""), url = s.getString("url", ""), key = s.getString("key", "");
        if (tok.isEmpty() || url.isEmpty()) return false;
        try {
            JSONArray q = TrackStore.queue(c), part = new JSONArray();
            int n = Math.min(q.length(), 200);
            for (int i = 0; i < n; i++) part.put(q.get(i));
            JSONObject body = new JSONObject().put("tok", tok).put("pts", part).put("st", MhrTrackPlugin.status(c));
            HttpURLConnection u = (HttpURLConnection) new URL(url + "/rest/v1/rpc/track_device_push").openConnection();
            u.setRequestMethod("POST"); u.setDoOutput(true); u.setConnectTimeout(15000); u.setReadTimeout(20000);
            u.setRequestProperty("apikey", key); u.setRequestProperty("Authorization", "Bearer " + key);
            u.setRequestProperty("Content-Type", "application/json");
            OutputStream os = u.getOutputStream(); os.write(body.toString().getBytes("UTF-8")); os.close();
            if (u.getResponseCode() != 200) return false;
            BufferedReader r = new BufferedReader(new InputStreamReader(u.getInputStream()));
            StringBuilder sb = new StringBuilder(); String l;
            while ((l = r.readLine()) != null) sb.append(l);
            r.close();
            JSONObject res = new JSONObject(sb.toString());
            if (res.optBoolean("bad", false)) { TrackStore.applyCfg(c, res); return false; }
            TrackStore.drop(c, n);
            TrackStore.applyCfg(c, res);
            return true;
        } catch (Exception e) { return false; }
    }

    @Override public void onDestroy() {
        running = false; me = null;
        try { if (lm != null) lm.removeUpdates(this); } catch (Exception e) { }
        try { if (sm != null) sm.unregisterListener(this); } catch (Exception e) { }
        if (h != null) h.removeCallbacksAndMessages(null);
        free();
        super.onDestroy();
    }
}

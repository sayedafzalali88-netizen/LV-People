package pro.mirrorhr.app;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.*;
import java.util.Calendar;
import java.util.TimeZone;

/** Settings, shift windows and the saved-point queue for the tracking service. */
class TrackStore {
    static SharedPreferences p(Context c) { return c.getSharedPreferences("mhrtrack", Context.MODE_PRIVATE); }

    static int istMinutes() {
        Calendar k = Calendar.getInstance(TimeZone.getTimeZone("Asia/Kolkata"));
        return k.get(Calendar.HOUR_OF_DAY) * 60 + k.get(Calendar.MINUTE);
    }
    static String istDay() {
        Calendar k = Calendar.getInstance(TimeZone.getTimeZone("Asia/Kolkata"));
        return k.get(Calendar.YEAR) + "-" + (k.get(Calendar.MONTH) + 1) + "-" + k.get(Calendar.DAY_OF_MONTH);
    }

    /** Today in India as yyyy-MM-dd (same form the app sends in "off"). */
    static String istDayPad() {
        Calendar k = Calendar.getInstance(TimeZone.getTimeZone("Asia/Kolkata"));
        return String.format(java.util.Locale.US, "%04d-%02d-%02d", k.get(Calendar.YEAR), k.get(Calendar.MONTH) + 1, k.get(Calendar.DAY_OF_MONTH));
    }

    /** Is tracking switched On for this person and is it inside a shift window now? */
    static boolean inShift(Context c) {
        SharedPreferences s = p(c);
        if (s.getString("token", "").isEmpty() || !s.getBoolean("on", false)) return false;
        /* weekly off, holiday or leave: the app sends these dates in "off", nothing is recorded on them */
        try {
            JSONArray off = new JSONArray(s.getString("off", "[]"));
            String d = istDayPad();
            for (int i = 0; i < off.length(); i++) if (d.equals(off.getString(i))) return false;
        } catch (Exception e) { }
        if ("24h".equals(s.getString("mode", "shift"))) return true;
        int m = istMinutes();
        try {
            JSONArray w = new JSONArray(s.getString("wins", "[]"));
            for (int i = 0; i < w.length(); i++) {
                JSONObject o = w.getJSONObject(i);
                if (m >= o.getInt("from") && m <= o.getInt("to")) return true;
            }
        } catch (Exception e) { }
        return false;
    }

    /** Store the settings returned by the server (track_device_cfg / track_device_push). */
    static void applyCfg(Context c, JSONObject r) {
        if (r == null) return;
        SharedPreferences.Editor e = p(c).edit();
        if (r.optBoolean("bad", false)) { e.putString("token", "").putBoolean("on", false).apply(); return; }
        e.putBoolean("on", r.optBoolean("on", false));
        e.putString("mode", r.optString("mode", "shift"));
        if (r.has("wins")) e.putString("wins", r.optJSONArray("wins").toString());
        /* only the app knows the holidays and leave; the server's reply has no "off" and must not wipe them */
        if (r.optJSONArray("off") != null) e.putString("off", r.optJSONArray("off").toString());
        e.putString("cfg_day", istDayPad());
        e.putInt("every_min", Math.max(1, r.optInt("every_min", 2)));
        e.putInt("every_m", Math.max(10, r.optInt("every_m", 50)));
        e.apply();
    }

    // ---- point queue (a file, survives the process being killed)
    private static File qf(Context c) { return new File(c.getFilesDir(), "trk_queue.json"); }
    static synchronized JSONArray queue(Context c) {
        try {
            File f = qf(c);
            if (!f.exists()) return new JSONArray();
            BufferedReader r = new BufferedReader(new FileReader(f));
            StringBuilder sb = new StringBuilder(); String l;
            while ((l = r.readLine()) != null) sb.append(l);
            r.close();
            return new JSONArray(sb.toString());
        } catch (Exception e) { return new JSONArray(); }
    }
    private static void write(Context c, JSONArray a) {
        try { FileWriter w = new FileWriter(qf(c)); w.write(a.toString()); w.close(); } catch (Exception e) { }
    }
    static synchronized void add(Context c, JSONObject pt) {
        JSONArray a = queue(c); a.put(pt);
        if (a.length() > 3000) {
            JSONArray b = new JSONArray();
            for (int i = a.length() - 3000; i < a.length(); i++) b.put(a.opt(i));
            a = b;
        }
        write(c, a);
        p(c).edit().putLong("last_pt", System.currentTimeMillis()).apply();
    }
    /** Remove the first n points (they were saved on the server). */
    static synchronized void drop(Context c, int n) {
        JSONArray a = queue(c), b = new JSONArray();
        for (int i = n; i < a.length(); i++) b.put(a.opt(i));
        write(c, b);
    }
    static synchronized void clear(Context c) { write(c, new JSONArray()); }

    // ---- steps for today (IST), built from the phone's step counter
    static synchronized int addSteps(Context c, float raw) {
        SharedPreferences s = p(c);
        String day = istDay();
        int total = day.equals(s.getString("st_day", "")) ? s.getInt("st_total", 0) : 0;
        float last = s.getFloat("st_raw", -1f);
        if (last >= 0) { float d = raw >= last ? raw - last : raw; total += (int) d; }
        s.edit().putString("st_day", day).putInt("st_total", total).putFloat("st_raw", raw).apply();
        return total;
    }
    static int stepsToday(Context c) {
        SharedPreferences s = p(c);
        return istDay().equals(s.getString("st_day", "")) ? s.getInt("st_total", 0) : 0;
    }
}

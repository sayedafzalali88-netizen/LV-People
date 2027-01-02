package pro.mirrorhr.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.*;

/** Starts tracking after a restart and on a 15-minute check, when it is shift time. */
public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        schedule(c);
        SharedPreferences s = TrackStore.p(c);
        /* first check of a new day: ask the server for today's shift (yesterday may have been a weekly off). No location is taken for this. */
        if (!TrackService.running && s.getBoolean("on", false) && !TrackStore.istDayPad().equals(s.getString("cfg_day", ""))) {
            final PendingResult r = goAsync();
            final Context a = c.getApplicationContext();
            new Thread(() -> {
                try { if (TrackService.upload(a)) TrackService.startIfNeeded(a); } catch (Exception e) { }
                r.finish();
            }).start();
            return;
        }
        TrackService.startIfNeeded(c);
    }
    static void schedule(Context c) {
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            PendingIntent pi = PendingIntent.getBroadcast(c, 77, new Intent(c, BootReceiver.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            am.setInexactRepeating(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + 15 * 60000L, 15 * 60000L, pi);
        } catch (Exception e) { }
    }
}

package app.gaadipulse.android;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import app.gaadipulse.R;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Date reminders for service and documents. The screen works out what is due; this delivers it. */
public class Reminders extends BroadcastReceiver {
    private static final int MAX = 40;

    static void schedule(Context c, String json) {
        new Store(c).save("reminders", json);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        JSONArray a;
        try { a = new JSONArray(json); } catch (JSONException e) { a = new JSONArray(); }
        for (int i = 0; i < MAX; i++) {
            JSONObject o = a.optJSONObject(i);
            Intent in = new Intent(c, Reminders.class).setAction("app.gaadipulse.REMIND");
            if (o != null) in.putExtra("title", o.optString("title")).putExtra("text", o.optString("text")).putExtra("id", 100 + i);
            PendingIntent p = PendingIntent.getBroadcast(c, 100 + i, in, Compat.IMMUTABLE);
            am.cancel(p);
            if (o != null && o.optLong("at") > System.currentTimeMillis()) am.set(AlarmManager.RTC_WAKEUP, o.optLong("at"), p);
        }
    }

    @Override public void onReceive(Context c, Intent in) {
        if (!"app.gaadipulse.REMIND".equals(in.getAction())) {
            String s = new Store(c).load("reminders");       // alarms are lost on reboot and on update
            if (!s.isEmpty()) schedule(c, s);
            return;
        }
        Compat.channel(c, "care", "Service and document reminders", 3);
        PendingIntent open = PendingIntent.getActivity(c, 1, new Intent(c, MainActivity.class), Compat.IMMUTABLE);
        ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(in.getIntExtra("id", 100),
                Compat.builder(c, "care").setSmallIcon(R.drawable.ic_stat).setContentTitle(in.getStringExtra("title"))
                        .setContentText(in.getStringExtra("text")).setAutoCancel(true).setContentIntent(open).build());
    }
}

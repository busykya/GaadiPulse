package app.gaadipulse.android;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/** Newer platform calls, by reflection, so the app builds against any SDK from 23 up. */
final class Compat {
    static final int IMMUTABLE = PendingIntent.FLAG_UPDATE_CURRENT | (1 << 26);

    static void channel(Context c, String id, String name, int importance) {
        try {
            Class<?> k = Class.forName("android.app.NotificationChannel");
            Object ch = k.getConstructor(String.class, CharSequence.class, int.class).newInstance(id, name, importance);
            NotificationManager.class.getMethod("createNotificationChannel", k)
                    .invoke(c.getSystemService(Context.NOTIFICATION_SERVICE), ch);
        } catch (Exception ignored) { }
    }

    static Notification.Builder builder(Context c, String channel) {
        try {
            return Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(c, channel);
        } catch (Exception e) { return new Notification.Builder(c); }
    }

    static void startForegroundService(Context c, Intent i) {
        try {
            Context.class.getMethod("startForegroundService", Intent.class).invoke(c, i);
        } catch (Exception e) {
            try { c.startService(i); } catch (RuntimeException ignored) { }
        }
    }

    static boolean startForeground(Service s, int id, Notification n, int types) {
        try {
            if (Build.VERSION.SDK_INT >= 29)
                Service.class.getMethod("startForeground", int.class, Notification.class, int.class).invoke(s, id, n, types);
            else s.startForeground(id, n);
            return true;
        } catch (Exception e) { return false; }
    }
}

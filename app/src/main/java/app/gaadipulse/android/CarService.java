package app.gaadipulse.android;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.os.IBinder;
import android.os.PowerManager;

import app.gaadipulse.R;

/** Keeps the connection and trip recording alive with the screen off. All state is in Hub. */
public class CarService extends Service {
    private static final int ID = 7;
    private static CarService running;
    private PowerManager.WakeLock lock;

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        Hub h = Hub.get(this);
        Compat.channel(this, "drive", "Connection and trips", 2);
        int types = 16 | (h.hasLocation() ? 8 : 0);        // connectedDevice | location
        if (!Compat.startForeground(this, ID, build(h), types)) Compat.startForeground(this, ID, build(h), 16);
        running = this;
        if (lock == null) {
            lock = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "gaadipulse:drive");
            lock.setReferenceCounted(false);
        }
        lock.acquire(12 * 3600 * 1000L);
        return START_NOT_STICKY;
    }

    private Notification build(Hub h) {
        PendingIntent open = PendingIntent.getActivity(this, 0,
                new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), Compat.IMMUTABLE);
        return Compat.builder(this, "drive").setSmallIcon(R.drawable.ic_stat).setContentTitle("GaadiPulse")
                .setContentText(h.headline()).setOngoing(true).setOnlyAlertOnce(true).setContentIntent(open).build();
    }

    static void refresh(Hub h) {
        CarService s = running;
        if (s != null) ((NotificationManager) s.getSystemService(Context.NOTIFICATION_SERVICE)).notify(ID, s.build(h));
    }

    @Override public void onDestroy() {
        running = null;
        if (lock != null && lock.isHeld()) lock.release();
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent i) { return null; }
}

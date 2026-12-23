package app.gaadipulse.android;

import android.content.ComponentName;
import android.content.Context;
import android.graphics.Bitmap;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.provider.Settings;
import android.service.notification.NotificationListenerService;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.util.List;

/**
 * Android only lets an app see the current song if it holds notification access.
 * This service exists for that permission alone: it overrides nothing and reads no notifications.
 */
public class MusicAccess extends NotificationListenerService {
    static ComponentName name(Context c) { return new ComponentName(c, MusicAccess.class); }

    static boolean allowed(Context c) {
        String on = Settings.Secure.getString(c.getContentResolver(), "enabled_notification_listeners");
        if (on != null) for (String s : on.split(":")) if (name(c).equals(ComponentName.unflattenFromString(s))) return true;
        return false;
    }

    private static MediaMetadata current(Context c) {
        if (!allowed(c)) return null;
        try {
            List<MediaController> l = ((MediaSessionManager) c.getSystemService(Context.MEDIA_SESSION_SERVICE)).getActiveSessions(name(c));
            MediaMetadata first = null;
            for (MediaController m : l) {
                if (m.getMetadata() == null) continue;
                PlaybackState p = m.getPlaybackState();
                if (p != null && p.getState() == PlaybackState.STATE_PLAYING) return m.getMetadata();
                if (first == null) first = m.getMetadata();
            }
            return first;
        } catch (SecurityException e) { return null; }
    }

    static String song(Context c) {
        MediaMetadata m = current(c);
        JSONObject o = new JSONObject();
        if (m == null) return o.toString();
        String t = m.getString(MediaMetadata.METADATA_KEY_TITLE), a = m.getString(MediaMetadata.METADATA_KEY_ARTIST);
        try { o.put("title", t == null ? "" : t).put("artist", a == null ? "" : a); } catch (JSONException ignored) { }
        return o.toString();
    }

    static byte[] art(Context c) {
        MediaMetadata m = current(c);
        if (m == null) return null;
        Bitmap b = m.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART);
        if (b == null) b = m.getBitmap(MediaMetadata.METADATA_KEY_ART);
        if (b == null || b.getWidth() < 1 || b.getHeight() < 1) return null;
        float s = Math.min(1f, 320f / Math.max(b.getWidth(), b.getHeight()));
        Bitmap small = Bitmap.createScaledBitmap(b, Math.max(1, Math.round(b.getWidth() * s)), Math.max(1, Math.round(b.getHeight() * s)), true);
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        small.compress(Bitmap.CompressFormat.JPEG, 85, o);
        return o.toByteArray();
    }
}

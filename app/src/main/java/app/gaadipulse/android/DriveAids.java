package app.gaadipulse.android;

import android.content.Context;
import android.media.AudioManager;
import android.media.audiofx.LoudnessEnhancer;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.KeyEvent;

import java.util.Locale;

/** Music keys, volume that rises with speed, and spoken warnings. */
final class DriveAids {
    private final Context app;
    private final AudioManager audio;
    private TextToSpeech tts;
    private volatile boolean ttsReady;
    private int band;                         // which speed band is active, 0 to 3
    private int boostDb;
    private int raised;                       // volume steps currently added on top of the user's own level

    DriveAids(Context c) { app = c; audio = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE); }

    /** Sends the same key a headset would, so it reaches whichever player was used last. */
    void media(String what) {
        int k = what.equals("next") ? KeyEvent.KEYCODE_MEDIA_NEXT : what.equals("prev") ? KeyEvent.KEYCODE_MEDIA_PREVIOUS
                : KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE;
        audio.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, k));
        audio.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, k));
    }

    void volume(int dir) {
        try { audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, dir > 0 ? AudioManager.ADJUST_RAISE : AudioManager.ADJUST_LOWER, AudioManager.FLAG_SHOW_UI); }
        catch (SecurityException ignored) { }            // Do Not Disturb can forbid it
    }

    /** Extra steps for a speed. The band already in use is kept until speed falls 8 km/h below it. */
    static int steps(double kmh, int now) {
        int up = kmh >= 110 ? 3 : kmh >= 80 ? 2 : kmh >= 50 ? 1 : 0;
        int keep = kmh >= 102 ? 3 : kmh >= 72 ? 2 : kmh >= 42 ? 1 : 0;
        return up > now ? up : Math.min(now, keep);
    }

    synchronized void speed(double kmh, int level) {          // level: 0 off, 1 low, 2 medium, 3 high
        band = steps(kmh, band);
        int want = band * Math.max(0, Math.min(3, level));
        if (want == raised) return;
        try {
            int cur = audio.getStreamVolume(AudioManager.STREAM_MUSIC), max = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
            if (cur == 0) { raised = 0; return; }        // muted on purpose: leave it alone
            int next = Math.max(1, Math.min(max, cur + want - raised));
            audio.setStreamVolume(AudioManager.STREAM_MUSIC, next, 0);
            raised += next - cur;                        // what was really applied, so it can be undone exactly
            if (raised < 0) raised = 0;
        } catch (SecurityException ignored) { }
    }

    void voice(boolean on, int db) {
        boostDb = db;
        if (!on || tts != null) return;
        tts = new TextToSpeech(app, new TextToSpeech.OnInitListener() {
            @Override public void onInit(int status) {
                if (status != TextToSpeech.SUCCESS) return;
                try { tts.setLanguage(new Locale("en", "IN")); } catch (RuntimeException ignored) { }
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { }
                    @Override public void onDone(String id) { finished(); }
                    @Override public void onError(String id) { finished(); }
                    @Override public void onStop(String id, boolean interrupted) { finished(); }
                });
                ttsReady = true;
            }
        });
    }

    private final AudioManager.OnAudioFocusChangeListener focus = new AudioManager.OnAudioFocusChangeListener() {
        @Override public void onAudioFocusChange(int change) { }
    };
    private LoudnessEnhancer louder;

    /** Gives the audio back, so the music returns to its own level by itself. */
    private synchronized void finished() {
        audio.abandonAudioFocus(focus);
        if (louder != null) { try { louder.release(); } catch (RuntimeException ignored) { } louder = null; }
    }

    synchronized boolean speak(String text) {
        if (!ttsReady) return false;
        Bundle p = new Bundle();
        if (boostDb > 0) {
            try {
                int session = audio.generateAudioSessionId();
                if (louder != null) louder.release();
                louder = new LoudnessEnhancer(session);
                louder.setTargetGain(boostDb * 100);                       // millibels
                louder.setEnabled(true);
                p.putInt(TextToSpeech.Engine.KEY_PARAM_SESSION_ID, session);
            } catch (RuntimeException e) { louder = null; }                // no effects on this phone: normal loudness
        }
        audio.requestAudioFocus(focus, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK);
        boolean ok = tts.speak(text.replace("°C", "degrees").replace("km/h", "kilometres per hour"), TextToSpeech.QUEUE_FLUSH, p, "alert") == TextToSpeech.SUCCESS;
        if (!ok) finished();
        return ok;
    }
}

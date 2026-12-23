package app.gaadipulse.android;

import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.TextView;

/** A small speed readout that floats over Maps. Drag to move, tap to come back. Main thread only. */
final class Bubble {
    private final Context app;
    private final WindowManager wm;
    private final GradientDrawable shape = new GradientDrawable();
    private TextView view;
    private int x = 24, y = 320;

    Bubble(Context c) { app = c; wm = (WindowManager) c.getSystemService(Context.WINDOW_SERVICE); }

    static boolean allowed(Context c) { return Settings.canDrawOverlays(c); }
    boolean shown() { return view != null; }

    boolean show() {
        if (view != null) return true;
        if (!allowed(app)) return false;
        final float d = app.getResources().getDisplayMetrics().density;
        final TextView t = new TextView(app);
        t.setTextSize(34);
        t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setTextColor(Color.WHITE);
        t.setGravity(Gravity.CENTER);
        shape.setCornerRadius(28 * d);
        shape.setStroke(Math.round(2 * d), Color.WHITE);
        shape.setColor(Color.parseColor("#0C1C36"));
        t.setBackground(shape);
        t.setContentDescription("GaadiPulse speed");
        final WindowManager.LayoutParams p = new WindowManager.LayoutParams(Math.round(92 * d), Math.round(72 * d),
                Build.VERSION.SDK_INT >= 26 ? 2038 : WindowManager.LayoutParams.TYPE_PHONE,       // TYPE_APPLICATION_OVERLAY
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE, PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.TOP | Gravity.LEFT;
        p.x = x;
        p.y = y;
        t.setOnTouchListener(new View.OnTouchListener() {
            private float downX, downY;
            private int startX, startY;
            private boolean moved;
            @Override public boolean onTouch(View v, MotionEvent e) {
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        downX = e.getRawX(); downY = e.getRawY(); startX = p.x; startY = p.y; moved = false;
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        float dx = e.getRawX() - downX, dy = e.getRawY() - downY;
                        if (Math.abs(dx) + Math.abs(dy) > 12 * d) moved = true;
                        if (moved && view != null) { p.x = x = startX + Math.round(dx); p.y = y = startY + Math.round(dy); wm.updateViewLayout(v, p); }
                        return true;
                    case MotionEvent.ACTION_UP:
                        if (!moved) app.startActivity(new Intent(app, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP));
                        return true;
                    default: return false;
                }
            }
        });
        try { wm.addView(t, p); } catch (RuntimeException e) { return false; }
        view = t;
        set(null, false);
        return true;
    }

    void set(Double kmh, boolean over) {
        if (view == null) return;
        view.setText(kmh == null ? "–" : String.valueOf(Math.round(kmh)));
        shape.setColor(Color.parseColor(over ? "#B3180E" : "#0C1C36"));
    }

    void hide() {
        if (view == null) return;
        try { wm.removeView(view); } catch (RuntimeException ignored) { }
        view = null;
    }
}

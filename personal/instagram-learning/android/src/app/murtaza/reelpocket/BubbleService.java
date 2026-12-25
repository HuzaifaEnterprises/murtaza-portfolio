package app.murtaza.reelpocket;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.ClipData;
import android.content.ClipDescription;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.PixelFormat;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.Toast;

/** Two bubbles over other apps. A tap saves the Instagram link that was just copied. Hold to hide. */
public class BubbleService extends Service {
  private static final int OVERLAY = 2038; /* TYPE_APPLICATION_OVERLAY, Android 8 */
  private static final long FRESH = 5 * 60000;
  private final Handler h = new Handler(Looper.getMainLooper());
  private WindowManager wm;
  private LinearLayout pill;
  private WindowManager.LayoutParams at;
  private View eye; /* the invisible window that reads the clipboard */
  private boolean busy;
  private long copied; /* when the link being saved was copied */

  @Override public IBinder onBind(Intent i) { return null; }

  @Override public int onStartCommand(Intent i, int flags, int id) {
    if (!Settings.canDrawOverlays(this)) { stopSelf(); return START_NOT_STICKY; }
    stay(); show();
    return START_STICKY;
  }
  @Override public void onDestroy() {
    h.removeCallbacksAndMessages(null); closeEye();
    if (pill != null) try { wm.removeView(pill); } catch (RuntimeException e) { /* already gone */ }
    pill = null;
    super.onDestroy();
  }

  /** A quiet notification keeps Android from closing the bubbles. Reflection: the build uses the Android 6 library. */
  private void stay() {
    try {
      Class<?> c = Class.forName("android.app.NotificationChannel");
      Object ch = c.getConstructor(String.class, CharSequence.class, int.class).newInstance("bubbles", "Bubbles", 1);
      NotificationManager.class.getMethod("createNotificationChannel", c).invoke(getSystemService(Context.NOTIFICATION_SERVICE), ch);
      Notification.Builder n = Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(this, "bubbles");
      n.setSmallIcon(R.mipmap.ic_fg).setContentTitle("Reel Pocket bubbles are on").setContentText("Tap to show or hide them")
        .setContentIntent(PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE));
      startForeground(1, n.build());
    } catch (Exception e) { /* the bubbles still work, Android may just close them sooner */ }
  }

  private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

  private WindowManager.LayoutParams box(int w, int hh, int flags) {
    WindowManager.LayoutParams p = new WindowManager.LayoutParams(w, hh, OVERLAY, flags, PixelFormat.TRANSLUCENT);
    p.gravity = Gravity.TOP | Gravity.LEFT;
    return p;
  }

  private void show() {
    if (pill != null) return;
    wm = (WindowManager) getSystemService(Context.WINDOW_SERVICE);
    pill = new LinearLayout(this);
    pill.setOrientation(LinearLayout.VERTICAL);
    pill.setAlpha(.88f);
    for (String kind : new String[] {"learn", "music"}) {
      Bubble b = new Bubble(this, kind);
      LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(42), dp(42));
      lp.bottomMargin = dp(4);
      pill.addView(b, lp);
      b.setOnTouchListener(new Drag(b));
    }
    DisplayMetrics m = getResources().getDisplayMetrics();
    at = box(WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
    at.x = Math.min(Api.prefs(this).getInt("x", dp(8)), m.widthPixels - dp(42));
    at.y = Math.min(Api.prefs(this).getInt("y", m.heightPixels * 3 / 10), m.heightPixels - dp(120));
    try { wm.addView(pill, at); } catch (RuntimeException e) { pill = null; stopSelf(); return; }
    if (Api.waiting(this) > 0) Api.flush(this, null);
  }

  /** Drag moves both bubbles, a short tap saves, a long press hides them. */
  private class Drag implements View.OnTouchListener {
    final Bubble b; float sx, sy; int ox, oy; boolean moved;
    final Runnable hold = new Runnable() { public void run() {
      moved = true;
      Api.prefs(BubbleService.this).edit().putBoolean("on", false).commit();
      say("Bubbles hidden. Open Reel Pocket to bring them back");
      stopSelf();
    } };
    Drag(Bubble b) { this.b = b; }
    @Override public boolean onTouch(View v, MotionEvent e) {
      if (pill == null) return true;
      switch (e.getActionMasked()) {
        case MotionEvent.ACTION_DOWN:
          sx = e.getRawX(); sy = e.getRawY(); ox = at.x; oy = at.y; moved = false; b.setScaleX(.88f); b.setScaleY(.88f);
          h.postDelayed(hold, 900); break;
        case MotionEvent.ACTION_MOVE:
          float dx = e.getRawX() - sx, dy = e.getRawY() - sy;
          if (!moved && Math.hypot(dx, dy) < ViewConfiguration.get(BubbleService.this).getScaledTouchSlop()) break;
          moved = true; h.removeCallbacks(hold);
          DisplayMetrics m = getResources().getDisplayMetrics();
          at.x = Math.max(0, Math.min(m.widthPixels - pill.getWidth(), ox + (int) dx));
          at.y = Math.max(0, Math.min(m.heightPixels - pill.getHeight(), oy + (int) dy));
          wm.updateViewLayout(pill, at); break;
        case MotionEvent.ACTION_UP:
          h.removeCallbacks(hold); b.setScaleX(1); b.setScaleY(1);
          if (moved) Api.prefs(BubbleService.this).edit().putInt("x", at.x).putInt("y", at.y).apply();
          else tap(b);
          break;
        case MotionEvent.ACTION_CANCEL: h.removeCallbacks(hold); b.setScaleX(1); b.setScaleY(1); break;
      }
      return true;
    }
  }

  private void say(String s) { Toast.makeText(this, s, Toast.LENGTH_SHORT).show(); }

  /** Android only lets the window in focus read the clipboard, so an invisible one takes focus for a moment. */
  private void tap(Bubble b) {
    if (busy) return;
    busy = true; b.state(Bubble.BUSY);
    eye = new View(this);
    try {
      wm.addView(eye, box(1, 1, WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE | WindowManager.LayoutParams.FLAG_ALT_FOCUSABLE_IM));
    } catch (RuntimeException e) { eye = null; finish(b, Bubble.HELP, "Could not read the link. Try again"); return; }
    look(b, 8);
  }
  private void look(final Bubble b, final int left) {
    h.postDelayed(new Runnable() { public void run() {
      boolean focus = eye != null && eye.hasWindowFocus();
      if (!focus && left > 0) { look(b, left - 1); return; }
      String url = focus ? link(b.kind) : null;
      closeEye();
      if (url == null) finish(b, Bubble.HELP, "Press Share, then Copy link, then tap me");
      else send(b, url);
    } }, 100);
  }
  private void closeEye() {
    if (eye == null) return;
    try { wm.removeView(eye); } catch (RuntimeException e) { /* already gone */ }
    eye = null;
  }

  /** Only a link copied in the last minutes and not saved here yet, so an older reel is never saved by mistake. */
  private String link(String kind) {
    try {
      ClipData d = ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).getPrimaryClip();
      if (d == null || d.getItemCount() == 0) return null;
      copied = (Long) ClipDescription.class.getMethod("getTimestamp").invoke(d.getDescription());
      if (System.currentTimeMillis() - copied > FRESH || copied == Api.prefs(this).getLong("last_" + kind, 0)) return null;
      return Api.link(d.getItemAt(0).coerceToText(this));
    } catch (Exception e) { return null; }
  }

  private void send(final Bubble b, String url) {
    Api.prefs(this).edit().putLong("last_" + b.kind, copied).apply();
    Api.save(this, url, b.kind, new Api.Done() { public void on(String r) {
      finish(b, r.equals("bad_link") ? Bubble.HELP : Bubble.OK, Api.words(r, b.kind));
    } });
  }
  private void finish(final Bubble b, int state, String msg) {
    b.state(state); say(msg);
    h.postDelayed(new Runnable() { public void run() { b.state(Bubble.IDLE); busy = false; } }, 900);
  }
}

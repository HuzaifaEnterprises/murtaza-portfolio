package app.murtaza.reelpocket;

import android.accessibilityservice.AccessibilityService;
import android.content.ClipData;
import android.content.ClipDescription;
import android.content.ClipboardManager;
import android.content.Context;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityWindowInfo;
import android.widget.LinearLayout;
import android.widget.Toast;
import java.util.List;

/**
 * Two bubbles over Instagram. A tap presses Share, then Copy link, then reads the link that was just copied.
 * If Instagram changes its buttons, the person copies the link by hand and taps the bubble again.
 */
public class BubbleService extends AccessibilityService {
  private static final String INSTAGRAM = "com.instagram.android";
  private static final long BY_HAND = 60000;
  private final Handler h = new Handler(Looper.getMainLooper());
  private WindowManager wm;
  private LinearLayout pill;
  private WindowManager.LayoutParams at;
  private boolean busy;
  private View eye; /* the invisible window that reads the clipboard */
  private long handSince; /* when the person was asked to copy by hand, 0 if not */

  @Override protected void onServiceConnected() {
    wm = (WindowManager) getSystemService(Context.WINDOW_SERVICE);
    AccessibilityNodeInfo r = instagram();
    if (r != null) show();
  }

  @Override public void onAccessibilityEvent(AccessibilityEvent e) {
    if (e.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED || e.getPackageName() == null) return;
    String pkg = e.getPackageName().toString();
    if (pkg.equals(INSTAGRAM)) { show(); return; }
    if (pkg.equals("com.android.systemui")) return;
    if (pkg.equals(getPackageName()) && busy) return;
    String ime = Settings.Secure.getString(getContentResolver(), Settings.Secure.DEFAULT_INPUT_METHOD);
    if (ime != null && ime.startsWith(pkg + "/")) return;
    hide();
  }
  @Override public void onInterrupt() {}
  @Override public boolean onUnbind(android.content.Intent i) { hide(); return super.onUnbind(i); }
  @Override public void onDestroy() { hide(); super.onDestroy(); }

  private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

  private WindowManager.LayoutParams box(int w, int hh, int flags) {
    WindowManager.LayoutParams p = new WindowManager.LayoutParams(w, hh, WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY, flags, PixelFormat.TRANSLUCENT);
    p.gravity = Gravity.TOP | Gravity.LEFT;
    return p;
  }

  private void show() {
    if (pill != null || wm == null) return;
    pill = new LinearLayout(this);
    pill.setOrientation(LinearLayout.VERTICAL);
    pill.setAlpha(.92f);
    for (String kind : new String[] {"learn", "music"}) {
      Bubble b = new Bubble(this, kind);
      LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(44), dp(44));
      lp.bottomMargin = dp(4);
      pill.addView(b, lp);
      b.setOnTouchListener(new Drag(b));
    }
    DisplayMetrics m = getResources().getDisplayMetrics();
    at = box(WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
    at.x = Math.min(Api.prefs(this).getInt("x", dp(8)), m.widthPixels - dp(44));
    at.y = Math.min(Api.prefs(this).getInt("y", m.heightPixels * 3 / 10), m.heightPixels - dp(120));
    try { wm.addView(pill, at); } catch (RuntimeException x) { pill = null; return; }
    if (Api.waiting(this) > 0) Api.flush(this, null);
  }

  private void closeEye() {
    if (eye == null) return;
    try { wm.removeView(eye); } catch (RuntimeException x) { /* already gone */ }
    eye = null;
  }

  private void hide() {
    closeEye(); /* never leave it holding the focus */
    if (pill == null) return;
    try { wm.removeView(pill); } catch (RuntimeException x) { /* already gone */ }
    pill = null; busy = false; handSince = 0;
    h.removeCallbacksAndMessages(null);
  }

  /** Drag moves both bubbles, a short tap saves. */
  private class Drag implements View.OnTouchListener {
    final Bubble b; float sx, sy; int ox, oy; boolean moved;
    Drag(Bubble b) { this.b = b; }
    @Override public boolean onTouch(View v, MotionEvent e) {
      if (pill == null) return true;
      switch (e.getActionMasked()) {
        case MotionEvent.ACTION_DOWN:
          sx = e.getRawX(); sy = e.getRawY(); ox = at.x; oy = at.y; moved = false; b.setScaleX(.88f); b.setScaleY(.88f); break;
        case MotionEvent.ACTION_MOVE:
          float dx = e.getRawX() - sx, dy = e.getRawY() - sy;
          if (!moved && Math.hypot(dx, dy) < ViewConfiguration.get(BubbleService.this).getScaledTouchSlop()) break;
          moved = true;
          DisplayMetrics m = getResources().getDisplayMetrics();
          at.x = Math.max(0, Math.min(m.widthPixels - pill.getWidth(), ox + (int) dx));
          at.y = Math.max(0, Math.min(m.heightPixels - pill.getHeight(), oy + (int) dy));
          wm.updateViewLayout(pill, at); break;
        case MotionEvent.ACTION_UP:
          b.setScaleX(1); b.setScaleY(1);
          if (moved) Api.prefs(BubbleService.this).edit().putInt("x", at.x).putInt("y", at.y).apply();
          else tap(b);
          break;
        case MotionEvent.ACTION_CANCEL: b.setScaleX(1); b.setScaleY(1); break;
      }
      return true;
    }
  }

  private void tap(Bubble b) {
    if (busy) return;
    busy = true; b.state(Bubble.BUSY);
    long now = System.currentTimeMillis();
    if (handSince > 0 && now - handSince < BY_HAND) { new Clip(b, handSince, 3, true).start(); return; }
    begin(b);
  }

  private void begin(Bubble b) {
    handSince = 0;
    long since = System.currentTimeMillis();
    AccessibilityNodeInfo root = instagram();
    AccessibilityNodeInfo copy = find(root, true);
    if (copy != null && press(copy)) { new Clip(b, since, 8, false).start(); return; }
    AccessibilityNodeInfo share = find(root, false);
    if (share == null || !press(share)) { byHand(b, "Press Share, Copy link, then tap me again"); return; }
    waitForCopy(b, since, 18);
  }

  private void waitForCopy(final Bubble b, final long since, final int left) {
    h.postDelayed(new Runnable() { public void run() {
      AccessibilityNodeInfo copy = find(instagram(), true);
      if (copy != null && press(copy)) new Clip(b, since, 8, false).start();
      else if (left > 0) waitForCopy(b, since, left - 1);
      else byHand(b, "Press Copy link, then tap me again");
    } }, 220);
  }

  private void byHand(Bubble b, String msg) { handSince = System.currentTimeMillis(); finish(b, Bubble.HELP, msg); }

  private void finish(final Bubble b, int state, String msg) {
    b.state(state);
    Toast.makeText(this, msg, Toast.LENGTH_SHORT).show();
    h.postDelayed(new Runnable() { public void run() { b.state(Bubble.IDLE); busy = false; } }, 900);
  }

  private void send(final Bubble b, String url) {
    handSince = 0;
    Api.save(this, url, b.kind, new Api.Done() { public void on(String r) {
      finish(b, r.equals("bad_link") ? Bubble.HELP : Bubble.OK, Api.words(r, b.kind));
    } });
  }

  /* ---------- finding Instagram's own buttons ---------- */

  private AccessibilityNodeInfo instagram() {
    try {
      for (AccessibilityWindowInfo w : getWindows()) {
        AccessibilityNodeInfo r = w.getRoot();
        if (r != null && INSTAGRAM.contentEquals(r.getPackageName() == null ? "" : r.getPackageName())) return r;
      }
    } catch (RuntimeException e) { /* the screen changed while reading it */ }
    AccessibilityNodeInfo r = getRootInActiveWindow();
    return r != null && r.getPackageName() != null && INSTAGRAM.contentEquals(r.getPackageName()) ? r : null;
  }

  private AccessibilityNodeInfo best; private double bestFar; private int seen;

  /** The matching button nearest to the middle of the screen, because the next reel is loaded below this one. */
  private AccessibilityNodeInfo find(AccessibilityNodeInfo root, boolean copy) {
    best = null; bestFar = Double.MAX_VALUE; seen = 0;
    if (root != null) walk(root, copy, 0);
    return best;
  }
  private void walk(AccessibilityNodeInfo n, boolean copy, int deep) {
    if (n == null || deep > 60 || ++seen > 4000) return;
    if (n.isVisibleToUser() && (copy ? isCopy(n) : isShare(n))) {
      Rect r = new Rect(); n.getBoundsInScreen(r);
      DisplayMetrics m = getResources().getDisplayMetrics();
      double far = Math.abs(r.centerY() - m.heightPixels / 2.0);
      if (!r.isEmpty() && far < bestFar) { best = n; bestFar = far; }
    }
    for (int i = 0; i < n.getChildCount(); i++) walk(n.getChild(i), copy, deep + 1);
  }
  private static boolean says(CharSequence s, String... words) {
    if (s == null) return false;
    String t = s.toString().trim();
    for (String w : words) if (t.equalsIgnoreCase(w)) return true;
    return false;
  }
  private static boolean isCopy(AccessibilityNodeInfo n) { return says(n.getText(), "Copy link") || says(n.getContentDescription(), "Copy link"); }
  private static boolean isShare(AccessibilityNodeInfo n) {
    String id = n.getViewIdResourceName();
    if (id != null && (id.endsWith("/direct_share_button") || id.endsWith("/row_feed_button_share"))) return true;
    return says(n.getContentDescription(), "Share", "Share reel", "Send post", "Share post");
  }
  private static boolean press(AccessibilityNodeInfo n) {
    for (int i = 0; n != null && i < 6; i++, n = n.getParent())
      if (n.isClickable() && n.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return true;
    return false;
  }

  /* ---------- reading the copied link ---------- */

  /** Android only lets the window in focus read the clipboard, so an invisible one takes focus for a moment. */
  private class Clip implements Runnable {
    final Bubble b; final long since; int left; final boolean hand;
    Clip(Bubble b, long since, int tries, boolean hand) { this.b = b; this.since = since; this.left = tries; this.hand = hand; }
    void start() {
      h.postDelayed(new Runnable() { public void run() {
        eye = new View(BubbleService.this);
        try {
          wm.addView(eye, box(1, 1, WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE | WindowManager.LayoutParams.FLAG_ALT_FOCUSABLE_IM));
        } catch (RuntimeException e) { byHand(b, "Could not read the link. Try again"); return; }
        h.postDelayed(Clip.this, 150);
      } }, 250);
    }
    @Override public void run() {
      String url = eye != null && eye.hasWindowFocus() ? fresh(since) : null;
      if (url == null && left-- > 0) { h.postDelayed(this, 200); return; }
      closeEye();
      if (url != null) send(b, url);
      else if (hand) begin(b);
      else byHand(b, "Press Share, Copy link, then tap me again");
    }
  }

  /** Only a link copied after this moment counts, so an older reel is never saved by mistake. */
  private String fresh(long since) {
    try {
      ClipData d = ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).getPrimaryClip();
      if (d == null || d.getItemCount() == 0) return null;
      long t = (Long) ClipDescription.class.getMethod("getTimestamp").invoke(d.getDescription());
      return t < since ? null : Api.link(d.getItemAt(0).coerceToText(this));
    } catch (Exception e) { return null; }
  }
}

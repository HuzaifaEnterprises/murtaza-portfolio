package app.murtaza.reelpocket;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/** Set-up screen: connect the phone, turn the bubbles on, open the saved reels. */
public class MainActivity extends Activity {
  private LinearLayout box;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().setStatusBarColor(0xFF0B3048); getWindow().setNavigationBarColor(0xFF0B3048);
    ScrollView s = new ScrollView(this); s.setBackgroundColor(0xFF0B3048);
    box = new LinearLayout(this); box.setOrientation(LinearLayout.VERTICAL); box.setPadding(dp(24), dp(48), dp(24), dp(32));
    s.addView(box); setContentView(s);
    if (b == null) pair(getIntent());
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); pair(i); }
  @Override protected void onResume() {
    super.onResume();
    if (allowed() && Api.prefs(this).getBoolean("on", true)) bubbles(true);
    draw();
    if (Api.waiting(this) > 0) Api.flush(this, new Api.Done() { public void on(String r) { draw(); } });
  }

  private void pair(Intent i) {
    Uri u = i.getData();
    final String key = u != null && "reelpocket".equals(u.getScheme()) ? u.getQueryParameter("key") : null;
    if (key == null || !key.matches("[0-9a-f]{64}")) return;
    new AlertDialog.Builder(this).setTitle("Connect this phone?")
      .setMessage("Say yes only if you just pressed Connect on your own Instagram learning page.")
      .setNegativeButton("No", null)
      .setPositiveButton("Yes, connect", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) {
        Api.prefs(MainActivity.this).edit().putString("key", key).commit();
        Api.flush(MainActivity.this, new Api.Done() { public void on(String r) { draw(); } });
        draw();
      } }).show();
  }

  private boolean allowed() { return Settings.canDrawOverlays(this); }
  private void bubbles(boolean on) {
    Api.prefs(this).edit().putBoolean("on", on).commit();
    Intent i = new Intent(this, BubbleService.class);
    if (on) startService(i); else stopService(i);
  }

  private void draw() {
    box.removeAllViews();
    LinearLayout row = new LinearLayout(this);
    row.addView(new Bubble(this, "learn"), new LinearLayout.LayoutParams(dp(56), dp(56)));
    row.addView(new Bubble(this, "music"), new LinearLayout.LayoutParams(dp(56), dp(56)));
    box.addView(row);
    text("Reel Pocket", 32, 0xFFF2F0E9, true);
    text("Tap a bubble on Instagram and the reel is saved.", 16, 0xFFB1BABC, false);
    boolean linked = !Api.prefs(this).getString("key", "").isEmpty(), ok = allowed(), on = ok && Api.prefs(this).getBoolean("on", true);

    text((linked ? "\u2713  " : "1.  ") + (linked ? "Phone connected" : "Connect this phone"), 19, 0xFFF2F0E9, true);
    if (!linked) text("Open your page, sign in and press Connect.", 15, 0xFFB1BABC, false);
    button(linked ? "Connect again" : "Open my page", !linked, new Intent(Intent.ACTION_VIEW, Uri.parse(Api.PAGE + "#connect")));

    text((on ? "\u2713  " : "2.  ") + (on ? "Bubbles are on" : "Turn on the bubbles"), 19, 0xFFF2F0E9, true);
    text(getString(R.string.about), 15, 0xFFB1BABC, false);
    if (!ok) {
      text("Android will ask to let Reel Pocket display over other apps. If that switch is grey, open App info, tap the three dots and choose \"Allow restricted settings\".", 15, 0xFFB1BABC, false);
      button("Allow bubbles", linked, new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
      button("App info", false, new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
    } else {
      final boolean next = !on;
      button(on ? "Hide bubbles" : "Show bubbles", next, null).setOnClickListener(new View.OnClickListener() { public void onClick(View v) { bubbles(next); draw(); } });
    }

    text("Without bubbles", 19, 0xFFF2F0E9, true);
    text("On a reel press Share, then Share to, then Save to Learn or Save to Music.", 15, 0xFFB1BABC, false);
    button("Open Instagram", linked && on, new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.instagram.com/")));
    button("See my saved reels", false, new Intent(Intent.ACTION_VIEW, Uri.parse(Api.PAGE)));
    int n = Api.waiting(this);
    if (n > 0) text(n + " waiting on this phone to be sent", 15, 0xFFB9F12F, false);
  }

  private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }
  private void text(String s, int size, int color, boolean bold) {
    TextView t = new TextView(this); t.setText(s); t.setTextSize(size); t.setTextColor(color);
    if (bold) { t.setTypeface(Typeface.DEFAULT_BOLD); t.setPadding(0, dp(size > 20 ? 12 : 28), 0, dp(4)); }
    box.addView(t);
  }
  private Button button(String s, boolean main, final Intent go) {
    Button b = new Button(this); b.setText(s); b.setAllCaps(false); b.setTextSize(16); b.setStateListAnimator(null);
    GradientDrawable g = new GradientDrawable(); g.setCornerRadius(dp(8));
    if (main) g.setColor(0xFFB9F12F); else g.setStroke(dp(1), 0xFF4A6B80);
    b.setBackground(g); b.setTextColor(main ? 0xFF0B3048 : 0xFFF2F0E9);
    b.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
      try { startActivity(go); } catch (RuntimeException e) { /* nothing on this phone opens it */ }
    } });
    LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, dp(50)); p.topMargin = dp(12); box.addView(b, p);
    return b;
  }
}

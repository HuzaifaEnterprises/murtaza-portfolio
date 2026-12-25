package app.murtaza.reelpocket;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/** Keeps a small queue on the phone, so a save is never lost without internet, and sends it to Supabase. */
final class Api {
  static final String PAGE = "https://murtazamustafa.vercel.app/instagram-learning";
  private static final String RPC = "https://qypzizczwdtrzwgirjns.supabase.co/rest/v1/rpc/reel_save";
  private static final String PUBLISHABLE = "sb_publishable_CvdCOw8OMt3FP9TPMSxAGA_eovSaV2q";
  private static final Pattern LINK = Pattern.compile("https?://(?:www\\.)?instagram\\.com/[^\\s\"'<>]+");
  private static final Object QUEUE = new Object(), SEND = new Object();

  interface Done { void on(String result); }

  static SharedPreferences prefs(Context c) { return c.getSharedPreferences("pocket", Context.MODE_PRIVATE); }

  static String link(CharSequence text) {
    if (text == null) return null;
    Matcher m = LINK.matcher(text);
    return m.find() ? m.group() : null;
  }

  static int waiting(Context c) { synchronized (QUEUE) { return read(c).length(); } }

  private static JSONArray read(Context c) {
    try { return new JSONArray(prefs(c).getString("queue", "[]")); } catch (Exception e) { return new JSONArray(); }
  }

  static void save(Context context, String url, String kind, Done done) {
    Context c = context.getApplicationContext();
    synchronized (QUEUE) {
      JSONArray q = read(c);
      try { q.put(new JSONObject().put("u", url).put("k", kind)); } catch (Exception e) { return; }
      prefs(c).edit().putString("queue", q.toString()).commit();
    }
    flush(c, done);
  }

  /** Result: saved, already, bad_link, bad_key, no_key or offline (the last three stay in the queue). */
  static void flush(final Context context, final Done done) {
    final Context c = context.getApplicationContext();
    new Thread(new Runnable() { public void run() {
      String last = "";
      synchronized (SEND) {
        while (true) {
          JSONObject o;
          synchronized (QUEUE) { o = read(c).optJSONObject(0); }
          if (o == null) break;
          String key = prefs(c).getString("key", "");
          last = key.isEmpty() ? "no_key" : post(key, o.optString("u"), o.optString("k"));
          if (!last.equals("saved") && !last.equals("already") && !last.equals("bad_link")) break;
          synchronized (QUEUE) {
            JSONArray q = read(c); q.remove(0);
            prefs(c).edit().putString("queue", q.toString()).commit();
          }
        }
      }
      final String r = last;
      if (done != null) new Handler(Looper.getMainLooper()).post(new Runnable() { public void run() { done.on(r); } });
    } }).start();
  }

  private static String post(String key, String url, String kind) {
    HttpURLConnection h = null;
    try {
      h = (HttpURLConnection) new URL(RPC).openConnection();
      h.setConnectTimeout(10000); h.setReadTimeout(10000);
      h.setRequestMethod("POST"); h.setDoOutput(true);
      h.setRequestProperty("Content-Type", "application/json");
      h.setRequestProperty("apikey", PUBLISHABLE);
      OutputStream out = h.getOutputStream();
      out.write(new JSONObject().put("p_key", key).put("p_url", url).put("p_kind", kind).toString().getBytes("UTF-8"));
      out.close();
      if (h.getResponseCode() != 200) return "offline";
      InputStream in = h.getInputStream();
      byte[] b = new byte[64]; int n = in.read(b);
      return n < 1 ? "offline" : new String(b, 0, n, "UTF-8").replace("\"", "").trim();
    } catch (Exception e) {
      return "offline";
    } finally { if (h != null) h.disconnect(); }
  }

  static String words(String r, String kind) {
    String where = kind.equals("music") ? "Music" : "Learn";
    if (r.equals("saved")) return "Saved to " + where;
    if (r.equals("already")) return "Already in " + where;
    if (r.equals("bad_link")) return "That is not a reel link";
    if (r.equals("no_key") || r.equals("bad_key")) return "Kept on this phone. Open Reel Pocket and connect it";
    return "No internet. Kept on this phone, will send later";
  }
}

package app.murtaza.reelpocket;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.widget.Toast;

/** "Save to Learn" in the Android share menu. No screen, only a short message. */
public class ShareLearn extends Activity {
  String kind() { return "learn"; }
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    final Context app = getApplicationContext();
    String url = Api.link(getIntent().getCharSequenceExtra(Intent.EXTRA_TEXT));
    if (url == null) Toast.makeText(app, "No Instagram link in there", Toast.LENGTH_SHORT).show();
    else Api.save(app, url, kind(), new Api.Done() { public void on(String r) {
      Toast.makeText(app, Api.words(r, kind()), Toast.LENGTH_SHORT).show();
    } });
    finish();
  }
}

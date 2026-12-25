package app.murtaza.reelpocket;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.view.View;

/** One tiny round button with a face: a bookmark (learn) or a note (music). Drawn on a 44 unit grid. */
class Bubble extends View {
  static final int IDLE = 0, BUSY = 1, OK = 2, HELP = 3;
  final String kind;
  private int state = IDLE;
  private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);

  Bubble(Context c, String kind) {
    super(c); this.kind = kind;
    setContentDescription(kind.equals("music") ? "Save music" : "Save reel to learn");
  }
  void state(int s) { state = s; invalidate(); }

  @Override protected void onDraw(Canvas c) {
    c.scale(getWidth() / 44f, getHeight() / 44f);
    boolean music = kind.equals("music");
    int navy = 0xFF0B3048, lime = 0xFFB9F12F, back = music ? navy : lime, ink = music ? lime : navy;
    if (state == HELP) { back = 0xFFF6E2DC; ink = 0xFF8A2E1E; }
    p.setStyle(Paint.Style.FILL); p.setColor(0x33000000); c.drawCircle(22, 23.5f, 18.5f, p);
    p.setColor(0xFFF2F0E9); c.drawCircle(22, 22, 19, p);
    p.setColor(back); c.drawCircle(22, 22, 17, p);
    p.setColor(ink); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeJoin(Paint.Join.ROUND);
    if (state == BUSY) { for (int i = 0; i < 3; i++) c.drawCircle(15 + i * 7, 22, 2.2f, p); return; }
    Path a = new Path();
    if (state == OK) {
      p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(3.4f);
      a.moveTo(14.5f, 22.5f); a.lineTo(20, 28); a.lineTo(30, 16.5f); c.drawPath(a, p); return;
    }
    if (music) {
      c.drawCircle(18, 27, 5.6f, p); c.drawRoundRect(new RectF(21.2f, 12, 23.6f, 27.5f), 1.2f, 1.2f, p);
      a.moveTo(22, 12); a.quadTo(23.5f, 17, 29.5f, 18.5f); a.quadTo(30, 21, 28.5f, 22.5f); a.quadTo(27.5f, 19.5f, 22, 18.5f); a.close(); c.drawPath(a, p);
      face(c, back, 18, 26.4f, 1.9f);
    } else {
      a.moveTo(15, 14); a.quadTo(15, 12, 17, 12); a.lineTo(27, 12); a.quadTo(29, 12, 29, 14); a.lineTo(29, 32); a.lineTo(22, 27.5f); a.lineTo(15, 32); a.close(); c.drawPath(a, p);
      face(c, back, 22, 18.6f, 2.8f);
    }
  }
  private void face(Canvas c, int color, float x, float y, float gap) {
    p.setColor(color); c.drawCircle(x - gap, y, 1.05f, p); c.drawCircle(x + gap, y, 1.05f, p);
    p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(1.1f);
    c.drawArc(new RectF(x - 1.6f, y + .2f, x + 1.6f, y + 3f), 20, 140, false, p);
  }
}

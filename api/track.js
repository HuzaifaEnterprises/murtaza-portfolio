// Records one page view in Supabase (table public.portfolio_visits).
// Called by /assets/track.js with navigator.sendBeacon. Stores no IP address:
// the country comes from Vercel's geo header and is kept as a 2-letter code only.

// The public (anon) key can only insert into portfolio_visits; it cannot read anything back.
// Override both in Vercel → Settings → Environment Variables if the project or key changes.
const SB_URL = process.env.SUPABASE_URL || 'https://qypzizczwdtrzwgirjns.supabase.co';
const SB_KEY = process.env.SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF5cHppemN6d2R0cnp3Z2lyam5zIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQyMTg0MzgsImV4cCI6MjEwOTc5NDQzOH0.WVeFqO4iU6B-s49lKuFPtdLmBliHSfSt9VPMXOacRGs';

const BOT = /bot|crawl|spider|slurp|scrap|fetch|preview|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|facebookexternalhit|embedly|quora link|whatsapp|telegram|discord|slack|vercel|curl|wget|python|axios|node-fetch|go-http|java\/|okhttp|httpclient|postman/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const clip = (v, n) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null);

function device(ua) {
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) return 'tablet';
  if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) return 'mobile';
  return 'desktop';
}

function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (e) { return null; } }
  return null;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  // Always answer 204: the visitor's page never waits on or reacts to this call.
  const done = () => res.status(204).end();
  if (req.method !== 'POST') return done();
  // Only count the live site, not preview deployments or local runs.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') return done();

  const ua = String(req.headers['user-agent'] || '');
  if (!ua || BOT.test(ua)) return done();

  const b = readBody(req);
  if (!b || !UUID.test(String(b.s || '')) || typeof b.p !== 'string' || b.p[0] !== '/') return done();

  const country = String(req.headers['x-vercel-ip-country'] || '').toUpperCase();
  const row = {
    session_id: b.s,
    path: b.p.slice(0, 300),
    referrer: clip(b.r, 200),
    utm_source: clip(b.us, 100),
    utm_medium: clip(b.um, 100),
    utm_campaign: clip(b.uc, 100),
    country: /^[A-Z]{2}$/.test(country) ? country : null,
    device: device(ua),
  };

  try {
    // A 409 means this page was already counted for this session: that is fine.
    await fetch(`${SB_URL}/rest/v1/portfolio_visits`, {
      method: 'POST',
      headers: {
        apikey: SB_KEY,
        Authorization: `Bearer ${SB_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(row),
    });
  } catch (e) {
    // Never fail the request over analytics.
  }
  return done();
};

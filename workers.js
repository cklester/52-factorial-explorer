let MAX_SEED = 1n;
for (let i = 1n; i <= 52n; i++) MAX_SEED *= i;
MAX_SEED -= 1n;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Handle API tracking route
    if (url.pathname === '/api/track' && request.method === 'POST') {
      const clientIP = request.headers.get('CF-Connecting-IP') || 'unknown';
      if (env.RATE_LIMITER) {
        const { success } = await env.RATE_LIMITER.limit({ key: clientIP });
        if (!success) {
          return Response.json(
            { error: 'Rate limit exceeded. Please wait 10 seconds between deck lookups.' },
            { status: 429 }
          );
        }
      }

      try {
        const body = await request.json();
        const seedStr = String(body.seed || '').trim();

        if (!/^\d{1,68}$/.test(seedStr)) {
          return Response.json({ error: 'Invalid seed format' }, { status: 400 });
        }
        const seedBig = BigInt(seedStr);
        if (seedBig < 0n || seedBig > MAX_SEED) {
          return Response.json({ error: 'Seed out of range' }, { status: 400 });
        }

        const key = `seed:${seedStr}`;
        const currentVal = await env.DECK_VIEWS.get(key);
        const previousViews = currentVal ? parseInt(currentVal, 10) : 0;

        const alreadyCounted = Boolean(body.alreadyViewed);
        const newViews = alreadyCounted && previousViews > 0 ? previousViews : previousViews + 1;

        if (!alreadyCounted || previousViews === 0) {
          await env.DECK_VIEWS.put(key, String(newViews));
        }

        return Response.json({
          seed: seedStr,
          views: newViews,
          isFirstEver: newViews === 1
        });
      } catch (err) {
        return Response.json({ error: 'Server error' }, { status: 500 });
      }
    }

    // Serve static files (index.html, storage.html, style.css, app.js)
    return env.ASSETS.fetch(request);
  }
};

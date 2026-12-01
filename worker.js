let MAX_SEED = 1n;
for (let i = 1n; i <= 52n; i++) MAX_SEED *= i;
MAX_SEED -= 1n;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/stats' && request.method === 'GET') {
      const totalVal = await env.DECK_VIEWS.get('stats:total_unique');
      return Response.json({ totalUnique: totalVal ? parseInt(totalVal, 10) : 0 });
    }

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
        const [currentVal, totalVal] = await Promise.all([
          env.DECK_VIEWS.get(key),
          env.DECK_VIEWS.get('stats:total_unique')
        ]);

        let record = { views: 0, viaReverse: false, isPhysical: false };
        if (currentVal) {
          record = currentVal.startsWith('{')
            ? { isPhysical: false, ...JSON.parse(currentVal) }
            : { views: parseInt(currentVal, 10), viaReverse: false, isPhysical: false };
        }

        let totalUnique = totalVal ? parseInt(totalVal, 10) : 0;
        const isFirstEver = record.views === 0;
        const alreadyCounted = Boolean(body.alreadyViewed);
        const fromReverse = body.source === 'reverse' || body.source === 'physical';
        const fromPhysical = body.source === 'physical';

        let dirty = false;
        if (!alreadyCounted || isFirstEver) {
          record.views += 1;
          dirty = true;
        }
        if (fromReverse && !record.viaReverse) {
          record.viaReverse = true;
          dirty = true;
        }
        if (fromPhysical && !record.isPhysical) {
          record.isPhysical = true;
          dirty = true;
        }

        const writes = [];
        if (dirty) {
          writes.push(env.DECK_VIEWS.put(key, JSON.stringify(record)));
        }
        if (isFirstEver) {
          totalUnique += 1;
          writes.push(env.DECK_VIEWS.put('stats:total_unique', String(totalUnique)));
        }
        if (writes.length > 0) await Promise.all(writes);

        return Response.json({
          seed: seedStr,
          views: record.views,
          isFirstEver: record.views === 1,
          viaReverse: record.viaReverse,
          isPhysical: record.isPhysical,
          totalUnique
        });
      } catch (err) {
        return Response.json({ error: 'Server error' }, { status: 500 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};

/* ============================================================
   ★ رسائل الطقس الجاهزة — صفحة «رسائل الطقس» في البوابة
   ------------------------------------------------------------
   الفكرة: رسالة تذكير بالتطبيق، نصّها قالب ثابت، وأرقامها (الحرارة، المطر الآن،
   احتمال المطر) تُملأ تلقائيًا من الطقس الحالي عند موقع كل مشترك.
   لا ذكاء اصطناعي في مسار الإرسال، ولا نص مرتجل، ولا ادّعاء رسمي.

   ضمانات (غير قابلة للتجاوز من الصفحة):
     • لا إرسال بلا معاينة سابقة: الإرسال الفعلي يحمل عدد المستلمين الذي رآه المشرف،
       فإن تغيّر العدد كثيرًا يُرفض ويُطلب معاينة جديدة.
     • ساعات الصمت (بتوقيت المشترك) تُحترم دائمًا — نفس إعداد محرك التنبيهات.
     • حدّ أقصى رسالة تذكير واحدة لكل مشترك كل NOTIFY_GAP_H ساعة (يمنع الإلحاح
       والإرسال المزدوج بالخطأ).
     • سقف المستلمين في النداء الواحد NOTIFY_MAX.
     • كل إرسال فعلي يُسجَّل (القالب، الدول، العدد) ٣٠ يومًا.
   ============================================================ */

const NOTIFY_GAP_H = 18;
const NOTIFY_MAX = 400;
const NOTIFY_BATCH = 10;

/* القوالب: test = من يستحق الرسالة (من بيانات الطقس الحالية)، build = نصّها */
const T = {
  now: {
    icon: '🌤️', name: 'طقسك الآن', wx: true,
    desc: 'الحرارة والحالة الآن عند موقع كل مشترك، مع تنبيه لطيف إن كان المطر نازلًا أو محتملًا. تصل الجميع.',
    test: () => true,
    build: (c, p, en) => {
      const extra = c.mm >= 0.1 ? (en ? 'Rain is falling now.' : 'المطر ينزل الآن.')
        : c.pp3 >= 40 ? (en ? `${c.pp3}% chance of rain in the next hours.` : `احتمال المطر ${c.pp3}% خلال الساعات القادمة.`) : '';
      return {
        title: en ? `${p}: ${r(c.temp)}° now` : `${p} الآن: ${r(c.temp)}°`,
        body: (en ? `${p} — ${c.wxn}. ${extra} Open Nafaf for the live radar.` : `${c.wxn}. ${extra} افتح نفاف لتتبّع الرادار.`).replace(/\s+/g, ' ').trim(),
        url: './'
      };
    }
  },
  rain_now: {
    icon: '🌧️', name: 'المطر ينزل الآن', wx: true,
    desc: 'تصل فقط من يُسجَّل عند موقعه مطر الآن (≥ 0.1 ملم). ليست تحذيرًا، بل دعوة لمشاهدة الرادار.',
    test: c => c.mm >= 0.1,
    build: (c, p, en) => ({
      title: en ? '🌧️ It is raining at your place' : '🌧️ المطر ينزل عندك الآن',
      body: en ? `${p}: ${r(c.temp)}°. See on the radar where it is heading.` : `${p}: ${r(c.temp)}°. شاهد على الرادار أين يتجه.`,
      url: './#live'
    })
  },
  rain_soon: {
    icon: '🌦️', name: 'مطر محتمل قريبًا', wx: true,
    desc: 'تصل فقط من لم يبدأ عنده المطر لكن احتماله مرتفع (٥٠٪ فأكثر) أو متوقع خلال ساعة. توقّع لا تحذير.',
    test: c => c.mm < 0.1 && (c.soon != null || c.peak >= 50),
    build: (c, p, en) => {
      const at = c.peakAt ? (en ? ` (peak around ${c.peakAt})` : ` (الذروة قرابة ${c.peakAt})`) : '';
      return {
        title: en ? '🌦️ Rain may be on the way' : '🌦️ مطر محتمل قريبًا',
        body: en ? `${p}: ${c.peak}% chance of rain in the coming hours${at}. Follow it on the radar.`
                 : `${p}: احتمال المطر ${c.peak}% خلال الساعات القادمة${at}. تابعه على الرادار.`,
        url: './#live'
      };
    }
  },
  clear: {
    icon: '☀️', name: 'جو لطيف', wx: true,
    desc: 'تصل فقط من جوّه صافٍ ولطيف (١٤–٣٤°) بلا مطر متوقع. رسالة ودّية للتذكير بالتطبيق.',
    test: c => c.code <= 2 && c.mm < 0.1 && c.pp3 < 20 && c.temp >= 14 && c.temp <= 34,
    build: (c, p, en) => ({
      title: en ? `☀️ Nice weather: ${r(c.temp)}°` : `☀️ جو لطيف: ${r(c.temp)}°`,
      body: en ? `${p}: ${c.wxn}. Nafaf is with you if the sky changes.` : `${p}: ${c.wxn}. نفاف معك إن تغيّر الجو.`,
      url: './'
    })
  },
  hot: {
    icon: '🌡️', name: 'جو حار', wx: true,
    desc: 'تصل فقط من حرارته ٣٨° فأكثر. تعرض الحرارة المحسوسة وتدعو لطقس الساعات. ليست تحذير حرّ رسميًا.',
    test: c => c.temp >= 38,
    build: (c, p, en) => ({
      title: en ? `🌡️ Hot today: ${r(c.temp)}°` : `🌡️ الجو حار: ${r(c.temp)}°`,
      body: en ? `${p}: feels like ${r(c.feels)}°. See the hour-by-hour weather in Nafaf.` : `${p}: المحسوسة ${r(c.feels)}°. اطّلع على طقس الساعات في نفاف.`,
      url: './'
    })
  },
  cold: {
    icon: '🧥', name: 'جو بارد', wx: true,
    desc: 'تصل فقط من حرارته ٨° فأقل. تعرض الحرارة المحسوسة وتدعو لطقس الساعات.',
    test: c => c.temp <= 8,
    build: (c, p, en) => ({
      title: en ? `🧥 Cold today: ${r(c.temp)}°` : `🧥 الجو بارد: ${r(c.temp)}°`,
      body: en ? `${p}: feels like ${r(c.feels)}°. Check the hourly weather in Nafaf.` : `${p}: المحسوسة ${r(c.feels)}°. راجع طقس الساعات في نفاف.`,
      url: './'
    })
  },
  remind: {
    icon: '📲', name: 'تذكير عام بالتطبيق', wx: false,
    desc: 'بلا أرقام طقس. تصل الجميع حتى من بلا موقع محدّد. أخف الرسائل وأقلها فائدة — استخدمها نادرًا.',
    test: () => true,
    build: (c, p, en) => ({
      title: en ? 'Nafaf' : 'نفاف',
      body: en ? 'The sky keeps changing — open Nafaf for the rain radar and the forecast.' : 'السماء تتغيّر باستمرار — افتح نفاف لرادار المطر والتوقعات.',
      url: './'
    })
  }
};

function r(x) { return Math.round(x); }

/* ───────────────────────── مساعدات ───────────────────────── */

async function loadSubs(env) {
  const out = [];
  let cursor;
  do {
    const l = await env.NAFAF_KV.list({ prefix: 'sub:', cursor });
    const names = l.keys.map(k => k.name);
    for (let i = 0; i < names.length; i += 25) {
      const part = names.slice(i, i + 25);
      const vals = await Promise.all(part.map(n => env.NAFAF_KV.get(n).catch(() => null)));
      vals.forEach((v, j) => { try { const s = JSON.parse(v); if (s && s.endpoint) { s._id = part[j]; out.push(s); } } catch (_) {} });
    }
    cursor = l.list_complete ? null : l.cursor;
  } while (cursor && out.length < 3000);
  return out;
}

const ccOf = s => (/^[a-z]{2}$/.test(String(s.cc || '')) ? s.cc : 'xx');
const hasLoc = s => typeof s.lat === 'number' && typeof s.lon === 'number';
const cellKey = s => (Math.round(s.lat * 10) / 10).toFixed(1) + ',' + (Math.round(s.lon * 10) / 10).toFixed(1);

async function weatherFor(subs, H) {
  const cells = new Map();
  for (const s of subs) if (hasLoc(s)) {
    const k = cellKey(s);
    if (!cells.has(k)) cells.set(k, { lat: Math.round(s.lat * 10) / 10, lon: Math.round(s.lon * 10) / 10 });
  }
  const keys = [...cells.keys()], wx = {};
  for (let i = 0; i < keys.length; i += 40) {
    const chunk = keys.slice(i, i + 40);
    try {
      const data = await H.fetchCells(chunk.map(k => cells.get(k)), 0.2);
      chunk.forEach((k, j) => { if (data[j]) wx[k] = data[j]; });
    } catch (_) {}
  }
  return wx;
}

function placeOf(s, en) { return (s.place && String(s.place).trim()) || (en ? 'your area' : 'منطقتك'); }

function compose(tpl, s, c, H) {
  const en = H.isEn(s), t = T[tpl];
  const cc = c ? Object.assign({}, c, { wxn: H.wxName(s, c.code) }) : null;
  return t.build(cc, placeOf(s, en), en);
}

async function recentlySent(env, s) { return !!(await env.NAFAF_KV.get('ncap:' + s._id.slice(-40)).catch(() => null)); }
async function markSent(env, s) { try { await env.NAFAF_KV.put('ncap:' + s._id.slice(-40), '1', { expirationTtl: NOTIFY_GAP_H * 3600 }); } catch (_) {} }

/* يحسب من سيصله ماذا (بلا إرسال) */
async function plan(env, H, tpl, countries) {
  const cfg = await H.getAlertCfg(env);
  const all = await loadSubs(env);
  const want = c => countries === 'all' || countries.includes(c);
  const subs = all.filter(s => want(ccOf(s)));
  const wx = T[tpl].wx ? await weatherFor(subs, H) : {};
  const rows = {}, recipients = [];
  for (const s of subs) {
    const cc = ccOf(s);
    const row = rows[cc] || (rows[cc] = { cc, subs: 0, will: 0, skip: { noloc: 0, nowx: 0, filter: 0, quiet: 0, gap: 0 }, sample: null });
    row.subs++;
    let c = null;
    if (T[tpl].wx) {
      if (!hasLoc(s)) { row.skip.noloc++; continue; }
      c = wx[cellKey(s)];
      if (!c) { row.skip.nowx++; continue; }
      if (!T[tpl].test(c)) { row.skip.filter++; continue; }
    }
    if (H.inQuiet(s, cfg)) { row.skip.quiet++; continue; }
    if (await recentlySent(env, s)) { row.skip.gap++; continue; }
    row.will++;
    if (!row.sample) { const m = compose(tpl, s, c, H); row.sample = { title: m.title, body: m.body, place: placeOf(s, H.isEn(s)) }; }
    recipients.push({ s, c });
  }
  return { rows: Object.values(rows).sort((a, b) => b.subs - a.subs), recipients, total: subs.length, cfg };
}

/* ───────────────────────── المسارات ───────────────────────── */

export async function handleNotify(request, url, env, H) {
  const { json } = H;
  let b; try { b = await request.json(); } catch (_) { b = null; }
  if (!b || !(await H.checkPass(env, b.pass))) return json({ error: 'unauthorized' }, 401);

  /* الجمهور: كم مشتركًا في كل دولة + القوالب + آخر الإرسالات */
  if (url.pathname === '/admin/notify/audience') {
    const all = await loadSubs(env), by = {};
    for (const s of all) { const cc = ccOf(s), x = by[cc] || (by[cc] = { cc, n: 0, loc: 0 }); x.n++; if (hasLoc(s)) x.loc++; }
    let log = [];
    try {
      const l = await env.NAFAF_KV.list({ prefix: 'nlog:' });
      const names = l.keys.map(k => k.name).slice(-8).reverse();
      log = (await Promise.all(names.map(n => env.NAFAF_KV.get(n).then(v => JSON.parse(v)).catch(() => null)))).filter(Boolean);
    } catch (_) {}
    return json({
      ok: true, total: all.length, withLoc: all.filter(hasLoc).length,
      countries: Object.values(by).sort((a, c) => c.n - a.n),
      templates: Object.keys(T).map(id => ({ id, icon: T[id].icon, name: T[id].name, desc: T[id].desc, wx: T[id].wx })),
      gapHours: NOTIFY_GAP_H, max: NOTIFY_MAX, log
    });
  }

  /* معاينة أو إرسال */
  if (url.pathname === '/admin/notify/send') {
    const tpl = String(b.tpl || '');
    if (!T[tpl]) return json({ error: 'قالب غير معروف' }, 400);
    const countries = (b.countries === 'all') ? 'all'
      : (Array.isArray(b.countries) ? b.countries.map(String).filter(c => /^([a-z]{2})$/.test(c)) : []);
    if (countries !== 'all' && !countries.length) return json({ error: 'اختر دولة واحدة على الأقل أو «الكل»' }, 400);

    const P = await plan(env, H, tpl, countries);
    const will = P.recipients.length;
    const summary = P.rows.map(x => ({ cc: x.cc, subs: x.subs, will: x.will, skip: x.skip, sample: x.sample }));

    if (b.dry !== false) return json({ ok: true, dry: true, tpl, total: P.total, will, rows: summary, max: NOTIFY_MAX, gapHours: NOTIFY_GAP_H });

    /* إرسال فعلي: يتطلب معاينة سابقة بنفس العدد تقريبًا */
    const expect = parseInt(b.expect, 10);
    if (!isFinite(expect) || Math.abs(will - expect) > Math.max(3, expect * 0.25))
      return json({ error: 'تغيّر عدد المستلمين منذ المعاينة (' + expect + ' ← ' + will + '). اعمل معاينة جديدة.', will }, 409);
    if (will === 0) return json({ error: 'لا مستلمين مطابقين الآن', will: 0 }, 400);
    if (will > NOTIFY_MAX) return json({ error: 'أكثر من الحد الأقصى (' + NOTIFY_MAX + ') في النداء الواحد. اختر دولًا أقل.', will }, 400);

    const sound = b.sound === true;
    let sent = 0, failed = 0;
    for (let i = 0; i < P.recipients.length; i += NOTIFY_BATCH) {
      const part = P.recipients.slice(i, i + NOTIFY_BATCH);
      const res = await Promise.all(part.map(async ({ s, c }) => {
        try {
          const m = compose(tpl, s, c, H);
          const ok = await H.sendPush(env, s, {
            title: String(m.title).slice(0, 80), body: String(m.body).slice(0, 200),
            tag: 'nafaf-notify-' + tpl, url: m.url, lang: H.isEn(s) ? 'en' : 'ar',
            sev: sound ? 'notice' : 'info', ts: Date.now()
          });
          if (ok) await markSent(env, s);
          return ok;
        } catch (_) { return false; }
      }));
      res.forEach(ok => ok ? sent++ : failed++);
    }
    try {
      await env.NAFAF_KV.put('nlog:' + Date.now(), JSON.stringify({
        t: Date.now(), tpl, countries: countries === 'all' ? 'all' : countries, will, sent, failed, sound
      }), { expirationTtl: 60 * 60 * 24 * 30 });
    } catch (_) {}
    return json({ ok: true, dry: false, sent, failed, will });
  }

  /* تجربة على جهاز المشرف نفسه: يتجاوز الصمت والفاصل والشرط — لمعاينة الشكل الحقيقي */
  if (url.pathname === '/admin/notify/test') {
    const tpl = String(b.tpl || '');
    if (!T[tpl]) return json({ error: 'قالب غير معروف' }, 400);
    if (!b.endpoint) return json({ error: 'no endpoint' }, 400);
    const id = 'sub:' + btoa(String(b.endpoint)).slice(-40);
    let s = null; try { s = JSON.parse(await env.NAFAF_KV.get(id)); } catch (_) {}
    if (!s || !s.endpoint) return json({ error: 'هذا الجهاز غير مسجّل في الإشعارات — فعّلها من التطبيق أولًا' }, 404);
    s._id = id;
    let c = null, matched = true;
    if (T[tpl].wx) {
      if (!hasLoc(s)) return json({ error: 'اشتراك هذا الجهاز بلا موقع، فلا طقس لملء الرسالة' }, 400);
      const wx = await weatherFor([s], H); c = wx[cellKey(s)];
      if (!c) return json({ error: 'تعذّر جلب الطقس الآن' }, 502);
      matched = T[tpl].test(c);
    }
    const m = compose(tpl, s, c, H);
    const ok = await H.sendPush(env, s, { title: m.title, body: m.body, tag: 'nafaf-notify-test', url: m.url, lang: H.isEn(s) ? 'en' : 'ar', sev: b.sound === true ? 'notice' : 'info', ts: Date.now() });
    return json({ ok, matched, title: m.title, body: m.body });
  }

  return json({ error: 'not found' }, 404);
}

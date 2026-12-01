/* =====================================================================
   KENVINZONE AURORA — HÌNH MINH HỌA TỪNG LOẠI TÍN HIỆU (Standard + PRO)
   Vẽ bằng SVG, tự đổi màu Dark / Light và tự đổi ngôn ngữ VI / EN.
   Mỗi <figure class="gfig" data-fig="..."> được vẽ từ một kịch bản bên dưới.
   Màu theo theme mặc định của chỉ báo (Custom): Up #34B8D4 · Down #C2185B,
   nến vào lệnh tô vàng #FFEB3B, mây Kenvin xanh / tím.
   ===================================================================== */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const W = 720, H = 330, PADL = 10, PADR = 100, PADT = 22, PADB = 22;
  const L = (vi, en) => (document.documentElement.lang === 'en' ? en : vi);

  /* ---------- dữ liệu nến (cố định theo seed) ---------- */
  function rng(seed) {
    let s = seed >>> 0 || 7;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return (s % 100000) / 100000; };
  }
  // segs: [[số nến, giá đích, độ nhiễu]]
  function build(start, segs, seed, mods) {
    const r = rng(seed); let p = start; const c = [];
    segs.forEach(([n, tgt, vol]) => {
      const step = (tgt - p) / n;
      for (let i = 0; i < n; i++) {
        const o = p, cl = p + step + (r() - 0.5) * vol * 2;
        c.push({ o, c: cl, h: Math.max(o, cl) + r() * vol * 0.8, l: Math.min(o, cl) - r() * vol * 0.8 });
        p = cl;
      }
    });
    Object.entries(mods || {}).forEach(([i, m]) => {
      const k = +i < 0 ? c.length + +i : +i;
      c[k] = Object.assign({}, c[k], m);
      c[k].h = Math.max(c[k].h, c[k].o, c[k].c); c[k].l = Math.min(c[k].l, c[k].o, c[k].c);
      if (c[k + 1] && m.c !== undefined) c[k + 1].o = m.c;
    });
    return c;
  }
  // đường Trailing bậc thang (đủ giống Kenvin Super Trailing để minh họa)
  function trail(c, len, mult) {
    const line = [], dir = []; let atr = 0, up = 0, dn = 0, d = 1;
    c.forEach((b, i) => {
      const tr = i ? Math.max(b.h - b.l, Math.abs(b.h - c[i - 1].c), Math.abs(b.l - c[i - 1].c)) : b.h - b.l;
      atr = i ? (atr * (len - 1) + tr) / len : tr;
      const mid = (b.h + b.l) / 2;
      let u = mid - mult * atr, w = mid + mult * atr;
      if (i) { if (c[i - 1].c > up) u = Math.max(u, up); if (c[i - 1].c < dn) w = Math.min(w, dn); }
      if (i) { if (d === -1 && b.c > dn) d = 1; else if (d === 1 && b.c < up) d = -1; }
      up = u; dn = w;
      line.push(d === 1 ? up : dn); dir.push(d);
    });
    return { line, dir };
  }
  function baseline(c, len) {
    return c.map((b, i) => { const s = c.slice(Math.max(0, i - len + 1), i + 1); return (Math.max(...s.map((x) => x.h)) + Math.min(...s.map((x) => x.l))) / 2; });
  }
  function analyse(sc) {
    const c = sc.candles, t = trail(c, sc.tr ? sc.tr[0] : 14, sc.tr ? sc.tr[1] : 4.6), base = baseline(c, 20);
    const flips = [];
    for (let i = 5; i < c.length; i++) if (t.dir[i] !== t.dir[i - 1]) flips.push(i);
    return { c, t, base, flips };
  }

  /* ---------- SVG helpers ---------- */
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, s, attrs) { const t = el('text', Object.assign({ x, y }, attrs), parent); t.textContent = s; return t; }
  const C = { up: 'var(--g-up)', dn: 'var(--g-dn)', tup: 'var(--g-tup)', tdn: 'var(--g-tdn)', gold: 'var(--kz-gold)', violet: 'var(--g-ifvg)', ink: 'var(--kz-text)', mut: 'var(--kz-muted)', win: 'var(--g-win)', loss: 'var(--g-loss)' };
  const textW = (s) => [...s].reduce((w, ch) => w + (ch.codePointAt(0) > 0x2000 ? 11 : 6.6), 0);

  function render(fig, sc) {
    const d = analyse(sc);
    const c = d.c, n = c.length;
    const marks = (typeof sc.marks === 'function' ? sc.marks(d) : sc.marks || []).filter(Boolean);
    let lo = Infinity, hi = -Infinity;
    const take = (v) => { if (v !== undefined && v !== null && isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } };
    c.forEach((b) => { take(b.h); take(b.l); });
    const W0 = sc.warm || 10;
    for (let i = W0; i < n; i++) { take(d.t.line[i]); }
    marks.forEach((m) => ['entry', 'sl', 'tp1', 'tp2', 'top', 'bot', 'y'].forEach((k) => take(m[k])));
    const pad = (hi - lo) * 0.12; lo -= pad * 1.4; hi += pad * 2.2;
    const cw = (W - PADL - PADR) / n;
    const X = (i) => PADL + cw * (i + 0.5);
    const Y = (v) => PADT + (hi - v) / (hi - lo) * (H - PADT - PADB);

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': fig.dataset.caption || '' });
    el('rect', { x: 0, y: 0, width: W, height: H, rx: 14, class: 'g-bg' }, svg);
    for (let g = 1; g < 6; g++) el('line', { x1: PADL, x2: W - PADR + 40, y1: PADT + g * (H - PADT - PADB) / 6, y2: PADT + g * (H - PADT - PADB) / 6, class: 'g-grid' }, svg);
    const lay = { bg: el('g', {}, svg), cloud: el('g', {}, svg), zone: el('g', {}, svg), plan: el('g', {}, svg), lines: el('g', {}, svg), candles: el('g', {}, svg), marks: el('g', {}, svg) };

    // dải nền dọc của nến vào lệnh chất lượng cao
    marks.filter((m) => m.t === 'hi').forEach((m) => el('rect', { x: X(m.i) - cw * 0.7, y: PADT - 8, width: cw * 1.4, height: H - PADT - PADB + 16, class: m.dir > 0 ? 'g-strip-up' : 'g-strip-dn' }, lay.bg));

    // mây Kenvin: giữa đường Baseline và đường Trailing
    if (sc.cloud !== false) {
      for (let i = W0 + 1; i < n; i++) {
        if (d.t.dir[i] !== d.t.dir[i - 1]) continue;
        const col = d.base[i] > d.t.line[i] ? 'var(--g-cloud-up)' : 'var(--g-cloud-dn)';
        el('polygon', { points: `${X(i - 1)},${Y(d.base[i - 1])} ${X(i)},${Y(d.base[i])} ${X(i)},${Y(d.t.line[i])} ${X(i - 1)},${Y(d.t.line[i - 1])}`, fill: col, opacity: 0.16 }, lay.cloud);
      }
    }
    // đường Trailing (T-SL) + hình thoi khi đường được kéo + chấm tròn khi đảo chiều
    for (const s of [1, -1]) {
      let p = '';
      for (let i = W0; i < n; i++) {
        if (d.t.dir[i] !== s) continue;
        const start = i === W0 || d.t.dir[i - 1] !== s;
        p += (start ? 'M' : 'L') + X(i).toFixed(1) + ',' + Y(d.t.line[i]).toFixed(1);
        if (i + 1 < n && d.t.dir[i + 1] === s) p += 'L' + X(i + 1).toFixed(1) + ',' + Y(d.t.line[i]).toFixed(1);
      }
      if (p) { el('path', { d: p, class: 'g-glow', stroke: s > 0 ? C.tup : C.tdn }, lay.lines); el('path', { d: p, class: 'g-trail', stroke: s > 0 ? C.tup : C.tdn }, lay.lines); }
    }
    let lastStep = -9;
    for (let i = W0 + 2; i < n; i++) {
      const moved = d.t.dir[i] === d.t.dir[i - 1] && Math.abs(d.t.line[i] - d.t.line[i - 1]) > 1e-9 && (d.t.dir[i] > 0 ? d.t.line[i] > d.t.line[i - 1] : d.t.line[i] < d.t.line[i - 1]);
      if (moved && i - lastStep >= 3) {
        const x = X(i), y = Y(d.t.line[i]);
        el('path', { d: `M${x},${y - 3.6}L${x + 3.6},${y}L${x},${y + 3.6}L${x - 3.6},${y}Z`, fill: d.t.dir[i] > 0 ? C.tup : C.tdn }, lay.lines);
        lastStep = i;
      }
    }
    d.flips.forEach((i) => { if (i > W0) el('circle', { cx: X(i), cy: Y(d.t.line[i]), r: 4.2, fill: d.t.dir[i] > 0 ? C.tup : C.tdn, stroke: 'var(--g-panel)', 'stroke-width': 1.2 }, lay.lines); });
    // đường SL kéo theo (Runner)
    marks.filter((m) => m.t === 'path').forEach((m) => {
      el('path', { d: m.pts.map(([i, v], k) => (k ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(''), fill: 'none', stroke: m.color || C.gold, 'stroke-width': 1.8, 'stroke-dasharray': '5 3' }, lay.plan);
      if (m.text) { const [i, v] = m.pts[m.pts.length - 1]; txt(lay.plan, X(i) + 5, Y(v) + 4, m.text, { class: 'g-small', fill: m.color || C.gold }); }
    });

    // nến: nến có dải nền dọc được tô vàng
    const hiBars = new Set(marks.filter((m) => m.t === 'hi').map((m) => m.i));
    c.forEach((b, i) => {
      const up = b.c >= b.o, x = X(i), hi2 = hiBars.has(i);
      const col = hi2 ? 'var(--g-entry)' : up ? C.up : C.dn;
      const gg = el('g', {}, lay.candles);
      el('line', { x1: x, x2: x, y1: Y(b.h), y2: Y(b.l), stroke: col, 'stroke-width': 1.2 }, gg);
      const y1 = Y(Math.max(b.o, b.c)), y2 = Y(Math.min(b.o, b.c));
      el('rect', { x: x - cw * 0.32, y: y1, width: cw * 0.64, height: Math.max(1.2, y2 - y1), fill: col, rx: 1 }, gg);
    });

    // nhãn T-SL ở cột giá bên phải
    const tags = [];
    { const i = n - 1, up = d.t.dir[i] > 0; tags.push({ y: Y(d.t.line[i]), s: up ? '🛡 T-SL ▲' : '🛡 T-SL ▼', col: up ? C.tup : C.tdn }); }

    marks.forEach((m) => {
      if (m.i !== undefined && (m.i < 0 || m.i >= n)) return;
      if (m.t === 'plan') m.end = m.closed ? Math.min(m.end, n - 1) : n - 1;
      if (m.i1 !== undefined) m.i1 = Math.min(m.i1, n - 1);
      if (m.t === 'label') {
        const b = c[m.i], up = m.side !== 'dn';
        sigLabel(lay.marks, X(m.i), up ? Y(b.l) + 8 : Y(b.h) - 8, m.text, m.kind || (up ? 'buy' : 'sell'), up, m.strong);
      } else if (m.t === 'tag') {
        badge(lay.marks, X(m.i), Y(m.y), m.text, m.kind || 'win', m.anchor || 'middle');
      } else if (m.t === 'plan') {
        plan(lay.plan, X(m.i) - cw / 2, X(m.end) + cw / 2, Y, m, lay.marks, tags);
      } else if (m.t === 'zone') {
        el('rect', { x: X(m.i0) - cw / 2, y: Y(m.top), width: X(m.i1) - X(m.i0) + cw, height: Math.max(2, Y(m.bot) - Y(m.top)), fill: m.color || C.tup, 'fill-opacity': 0.22, stroke: m.color || C.tup, 'stroke-width': 1.4, 'stroke-dasharray': '4 3', rx: 3 }, lay.zone);
        if (m.text) txt(lay.zone, X(m.i0) + 2 - cw / 2, Y(m.bot) + 13, m.text, { class: 'g-small g-halo', fill: m.color || C.tup });
      } else if (m.t === 'hline') {
        el('line', { x1: X(m.i0), x2: X(m.i1), y1: Y(m.y), y2: Y(m.y), stroke: m.color || C.gold, 'stroke-dasharray': '5 4', 'stroke-width': 1.5 }, lay.plan);
        if (m.text) { if (m.left) txt(lay.plan, X(m.i0), Y(m.y) - 5, m.text, { class: 'g-small g-halo', fill: m.color || C.gold }); else txt(lay.plan, X(m.i1) + 5, Y(m.y) + 4, m.text, { class: 'g-small g-halo', fill: m.color || C.gold }); }
      } else if (m.t === 'ring') {
        el('circle', { cx: X(m.i), cy: Y(m.y), r: m.r || 11, fill: 'none', stroke: m.color || C.gold, 'stroke-width': 1.6, 'stroke-dasharray': '3 3' }, lay.marks);
      } else if (m.t === 'note') {
        const x = X(m.i), y = Y(m.y);
        el('circle', { cx: x, cy: y, r: 9, class: 'g-note' }, lay.marks);
        txt(lay.marks, x, y + 3.6, String(m.n), { class: 'g-note-t', 'text-anchor': 'middle' });
      } else if (m.t === 'text') {
        txt(lay.marks, X(m.i), Y(m.y), m.text, { class: 'g-small g-halo', fill: m.color || C.mut, 'text-anchor': m.anchor || 'middle' });
      }
    });

    axisTags(lay.marks, tags);
    fig.innerHTML = '';
    const box = document.createElement('div'); box.className = 'gfig-svg'; box.appendChild(svg); fig.appendChild(box);
    // điện thoại: hình rộng hơn màn hình → cuộn sẵn sang phải, nơi có tín hiệu
    requestAnimationFrame(() => { if (box.scrollWidth > box.clientWidth + 4) box.scrollLeft = box.scrollWidth; });
    const cap = L(fig.dataset.caption, fig.dataset.captionEn || fig.dataset.caption);
    if (cap) { const f = document.createElement('figcaption'); f.innerHTML = cap; fig.appendChild(f); }
  }

  function badge(g, x, y, s, kind, anchor) {
    const w = textW(s) + 14, x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
    el('rect', { x: x0, y: y - 9, width: w, height: 18, rx: 4, class: 'g-badge g-' + kind }, g);
    txt(g, x0 + w / 2, y + 4, s, { class: 'g-badge-t g-bt-' + kind, 'text-anchor': 'middle' });
  }
  function sigLabel(g, x, y, lines, kind, up, strong) {
    const arr = Array.isArray(lines) ? lines : [lines];
    const w = Math.max(...arr.map(textW)) + 16, h = arr.length * 14 + 8;
    const top = up ? y + 7 : y - 7 - h;
    const cls = 'g-lbl g-' + kind + (strong ? ' g-strong' : '');
    el('path', { d: up ? `M${x},${y} L${x - 6},${y + 7} L${x + 6},${y + 7} Z` : `M${x},${y} L${x - 6},${y - 7} L${x + 6},${y - 7} Z`, class: cls + ' g-arrow' }, g);
    el('rect', { x: x - w / 2, y: top, width: w, height: h, rx: 5, class: cls }, g);
    arr.forEach((s, k) => txt(g, x, top + 15 + k * 14, s, { class: 'g-lbl-t', 'text-anchor': 'middle' }));
  }
  function plan(g, x0, x1, Y, m, gm, tags) {
    const zone = (a, b, cls) => el('rect', { x: x0, y: Math.min(Y(a), Y(b)), width: x1 - x0, height: Math.abs(Y(a) - Y(b)), class: cls }, g);
    zone(m.entry, m.sl, 'g-risk');
    zone(m.entry, m.tp2, 'g-reward');
    const ln = (v, col, s, dash) => {
      el('line', { x1: x0, x2: x1, y1: Y(v), y2: Y(v), stroke: col, 'stroke-dasharray': dash ? '6 4' : null, 'stroke-width': 1.3 }, g);
      tags.push({ y: Y(v), s, col, plan: true });
    };
    ln(m.sl, C.loss, m.slText || '🛑 F-SL');
    ln(m.entry, C.ink, m.entryText || '▶ Entry');
    ln(m.tp1, C.win, '🎯 TP1', true);
    ln(m.tp2, C.win, '🎯 TP2');
  }
  // nhãn ở cột giá bên phải: dàn đều để không chồng nhau
  function axisTags(g, tags) {
    tags.sort((a, b) => a.y - b.y);
    for (let k = 1; k < tags.length; k++) if (tags[k].y - tags[k - 1].y < 19) tags[k].y = tags[k - 1].y + 19;
    for (let k = tags.length - 2; k >= 0; k--) if (tags[k].y > H - 12 - (tags.length - 1 - k) * 19) tags[k].y = Math.min(tags[k].y, tags[k + 1].y - 19);
    const x = W - PADR + 6, w = PADR - 10;
    tags.forEach((t) => {
      if (t.plan) {
        el('rect', { x, y: t.y - 9, width: w, height: 18, rx: 4, fill: 'var(--g-panel)', stroke: t.col, 'stroke-width': 1 }, g);
        txt(g, x + 6, t.y + 4, t.s, { class: 'g-small', fill: t.col });
      } else {
        el('rect', { x, y: t.y - 9, width: w, height: 18, rx: 4, fill: t.col, opacity: 0.95 }, g);
        txt(g, x + w / 2, t.y + 4, t.s, { class: 'g-tag-t', 'text-anchor': 'middle' });
      }
    });
  }

  /* ---------- trợ giúp kịch bản ---------- */
  const firstFlip = (d, dir, from) => d.flips.find((i) => i >= (from || 0) && d.t.dir[i] === dir) ?? -1;
  const planAt = (d, e, len, dir, entry) => {
    const en = entry !== undefined ? entry : d.c[e].c, sl = d.t.line[e], r = (en - sl) * dir;
    return { t: 'plan', i: e, end: e + len, entry: en, sl, tp1: en + dir * r, tp2: en + 2 * dir * r };
  };
  const hitAfter = (d, from, fn) => { for (let i = from + 1; i < d.c.length; i++) if (fn(d.c[i], i)) return i; return -1; };
  const fmtR = (r) => (r >= 0 ? '+' : '−') + Math.abs(r).toFixed(2).replace(/0$/, '') + 'R';

  const S = {};

  // 1) Giải phẫu biểu đồ
  S.anatomy = {
    candles: build(100, [[16, 92, 1.2], [6, 93, 1.0], [24, 108, 1.1], [8, 105.5, 1.0], [12, 112, 1.0]], 11),
    marks: (d) => {
      const f = firstFlip(d, 1, 18), p = planAt(d, f, 16, 1);
      return [
        { t: 'hi', i: f, dir: 1 },
        { t: 'label', i: f, text: ['⚡ 1st BREAK', 'BUY A · 82'], strong: true },
        p,
        { t: 'note', n: 1, i: f - 8, y: d.t.line[f - 8] - 1.6 },
        { t: 'note', n: 2, i: f + 24, y: (d.t.line[f + 24] + d.base[f + 24]) / 2 },
        { t: 'note', n: 3, i: f, y: d.c[f].h + 2.6 },
        { t: 'note', n: 4, i: f + 9, y: p.tp2 + (p.tp2 - p.entry) * 0.12 },
      ];
    },
  };

  // 2) 1st BREAK BUY: vào lệnh, chạm TP1 rồi TP2
  S.break1 = {
    candles: build(120, [[22, 104, 1.1], [8, 101, 1.0], [6, 106, 0.9], [22, 128, 1.0]], 31),
    marks: (d) => {
      const e = firstFlip(d, 1, 14), p = planAt(d, e, 18, 1);
      const t1 = hitAfter(d, e, (b) => b.h >= p.tp1), t2 = hitAfter(d, e, (b) => b.h >= p.tp2);
      return [
        { t: 'hi', i: e, dir: 1 },
        { t: 'label', i: e, text: ['⚡ 1st BREAK', 'BUY A · 84'], strong: true },
        p,
        t1 > 0 ? { t: 'tag', i: t1, y: p.tp1 + (p.tp1 - p.entry) * 0.45, text: '✓ TP1', kind: 'win' } : null,
        t2 > 0 ? { t: 'tag', i: t2, y: p.entry + (p.tp1 - p.entry) * 0.35, text: '✓ +1.5R · TP2', kind: 'win', anchor: 'end' } : null,
        { t: 'text', i: e - 9, y: d.t.line[e - 3] + 2.2, text: L('đường Trailing đảo lên', 'Trailing line flips up'), color: 'var(--g-tup)' },
      ];
    },
  };

  // 3) 2nd BREAK sau một cú rũ bỏ
  S.break2 = {
    tr: [14, 3.2],
    candles: build(100, [[12, 96, 0.9], [10, 105, 1.0], [7, 100.2, 1.0], [2, 101.5, 0.8], [18, 114, 1.0]], 41),
    marks: (d) => {
      const f1 = firstFlip(d, 1, 8), dn = firstFlip(d, -1, f1 + 2), f2 = firstFlip(d, 1, dn + 1);
      const out = [];
      if (f1 > 0) out.push({ t: 'hi', i: f1, dir: 1 }, { t: 'label', i: f1, text: ['⚡ 1st BREAK', 'BUY · 64'] });
      if (dn > 0) out.push({ t: 'tag', i: dn, y: d.c[dn].h + 2.2, text: '■ EXIT', kind: 'gray' }, { t: 'text', i: dn + 1, y: d.c[dn].l - 2.2, text: L('rũ bỏ, quét thanh khoản', 'shake-out, liquidity sweep'), color: 'var(--kz-gold)' });
      if (f2 > 0) out.push({ t: 'label', i: f2, text: ['⚡ 2nd BREAK', 'BUY B · 76'] }, planAt(d, f2, 12, 1));
      return out;
    },
  };

  // 4) 1st BREAK SELL
  S.sell = {
    candles: build(100, [[20, 112, 1.0], [6, 113, 0.9], [22, 96, 1.1], [8, 99, 1.0]], 53),
    marks: (d) => {
      const e = firstFlip(d, -1, 16), p = planAt(d, e, 16, -1);
      const t1 = hitAfter(d, e, (b) => b.l <= p.tp1);
      return [
        { t: 'hi', i: e, dir: -1 },
        { t: 'label', i: e, side: 'dn', text: ['⚡ 1st BREAK', 'SELL B · 74'], kind: 'sell' },
        p,
        t1 > 0 ? { t: 'tag', i: t1, y: p.tp1 - (p.entry - p.tp1) * 0.45, text: '✓ TP1', kind: 'win' } : null,
      ];
    },
  };

  // 5) SUNNY: tiếp diễn sau nhịp điều chỉnh, đường Trailing không đảo
  S.sunny = {
    tr: [14, 5.5],
    candles: build(100, [[16, 110, 0.9], [8, 106.6, 0.8], [3, 107, 0.6], [16, 116, 0.9]], 61),
    marks: (d) => {
      let s = -1; for (let i = 27; i < d.c.length; i++) if (d.t.dir[i] === 1 && d.c[i].c > d.c[i - 1].h) { s = i; break; }
      return [
        { t: 'label', i: s, text: ['☀ SUNNY', 'BUY · 72'] },
        planAt(d, s, 14, 1),
        { t: 'text', i: 22, y: d.c[22].h + 2.4, text: L('nhịp điều chỉnh', 'pullback'), color: 'var(--kz-gold)' },
      ];
    },
  };

  // 6) Tín hiệu Smart + nhồi lệnh (+ADD)
  S.smart = {
    candles: build(100, [[18, 94, 1.0], [12, 104, 1.0], [6, 102, 0.8], [16, 111, 0.9]], 71),
    marks: (d) => {
      const e = firstFlip(d, 1, 14), p = planAt(d, e, 26, 1);
      let a = -1; for (let i = e + 14; i < d.c.length - 6; i++) if (d.c[i].c > d.c[i - 1].h && d.c[i - 3].c < d.c[i - 4].c) { a = i; break; }
      return [
        { t: 'hi', i: e, dir: 1 },
        { t: 'label', i: e, text: ['BUY A', '83'], strong: true },
        p,
        a > 0 ? { t: 'label', i: a, text: ['+ADD 76'], kind: 'add' } : null,
      ];
    },
  };

  // 7) Setup bị lọc: nhãn ⛔ 1st, không có kế hoạch lệnh
  S.filtered = {
    tr: [14, 3],
    candles: build(100, [[18, 95, 1.0], [6, 96, 0.9], [10, 101, 1.0], [8, 97.4, 1.0], [12, 99, 1.0]], 81),
    marks: (d) => {
      const e = firstFlip(d, 1, 14);
      return [
        { t: 'label', i: e, text: ['⛔ 1st'], kind: 'gray' },
        { t: 'text', i: e + 3, y: d.c[e].l - 5.2, text: L('rê chuột: ⛔ Score 46 < 50', 'hover: ⛔ Score 46 < 50'), color: 'var(--kz-muted)', anchor: 'start' },
        { t: 'hline', i0: e, i1: e + 16, y: d.c[e].c, text: L('lệnh ma (theo dõi ngầm)', 'ghost trade (tracked)'), color: 'var(--kz-muted)' },
      ];
    },
  };

  // 8) Pullback cho nến Break dài
  S.pullback = {
    candles: build(110, [[20, 100, 1.0], [6, 101, 0.8], [1, 108.5, 0.4], [5, 104.6, 0.9], [14, 113, 1.0]], 91, { 26: { o: 101, c: 108.6, h: 109, l: 100.8 } }),
    marks: (d) => {
      const i = 26, b = d.c[i], lim = b.h - 0.5 * (b.h - b.l);
      const fill = hitAfter(d, i, (x) => x.l <= lim);
      const out = [{ t: 'label', i, text: ['⚡ 1st BREAK', 'BUY · 78', '⏳ LIMIT 50%'] }, { t: 'hi', i, dir: 1 },
        { t: 'hline', i0: i + 1, i1: Math.max(fill, i + 4), y: lim }];
      if (fill > 0) {
        const p = planAt(d, fill, 14, 1, lim); p.sl = d.t.line[i]; p.tp1 = lim + (lim - p.sl); p.tp2 = lim + 2 * (lim - p.sl);
        p.entryText = '▶ Entry PB';
        out.push({ t: 'ring', i: fill, y: lim, r: 10 }, p);
      }
      return out;
    },
  };

  // 9) Thoát lệnh sớm: đường Trailing đảo chiều (EXIT)
  S.exit = {
    tr: [14, 3.4],
    candles: build(100, [[16, 95, 0.9], [8, 101, 0.9], [4, 102.4, 0.8], [6, 99.5, 0.9], [10, 93, 0.9]], 101),
    marks: (d) => {
      const e = firstFlip(d, 1, 12), p = planAt(d, e, 18, 1), x = firstFlip(d, -1, e + 1);
      const R = x > 0 ? (d.c[x].c - p.entry) / (p.entry - p.sl) : 0;
      const out = [{ t: 'hi', i: e, dir: 1 }, { t: 'label', i: e, text: ['⚡ 1st BREAK', 'BUY B · 71'] }, p];
      if (x > 0) { p.end = x; p.closed = true; out.push({ t: 'tag', i: x, y: d.c[x].h + (p.entry - p.sl) * 0.5, text: (R > 0 ? '✓ ' : R < 0 ? '✗ ' : '■ ') + fmtR(R) + ' · EXIT', kind: R > 0 ? 'win' : 'loss' }, { t: 'ring', i: x, y: d.t.line[x], r: 9, color: 'var(--g-tdn)' }); }
      return out;
    },
  };

  // 10) SMC RETEST (PRO)
  S.retest = {
    tr: [14, 6.5],
    candles: build(103, [[12, 97, 0.8], [3, 104.6, 0.3], [9, 108, 0.9], [7, 101.4, 0.7], [14, 112, 0.9]], 72,
      { 12: { o: 96.8, c: 97.4, h: 97.8, l: 96.4 }, 13: { o: 97.4, c: 102.4, h: 102.6, l: 97.2 }, 14: { o: 102.4, c: 104.8, h: 105.2, l: 100.4 }, 31: { o: 100.6, c: 102.2, h: 102.4, l: 99.6 } }),
    marks: (d) => {
      const top = d.c[14].l, bot = d.c[12].h, r = 31, en = d.c[r].c, sl = bot - 0.35, rr = en - sl;
      const brk = firstFlip(d, 1, 8);
      return [
        { t: 'zone', i0: 13, i1: r, top, bot },
        brk > 0 ? { t: 'label', i: brk, text: ['⚡ 1st BREAK', 'BUY · 70'] } : null,
        { t: 'label', i: r, text: ['🔁 SMC RETEST', 'BUY B · 72 · Q61'] },
        { t: 'plan', i: r, entry: en, sl, tp1: en + rr, tp2: en + 2 * rr },
      ];
    },
  };

  // 11) SMC SWEEP + MSS (PRO)
  S.sweep = {
    tr: [14, 4.2],
    candles: build(100, [[16, 110, 1.0], [8, 105.2, 0.9], [4, 106.4, 0.8], [3, 104.8, 0.8], [6, 108.6, 0.6], [10, 114, 0.9]], 81, { 30: { l: 102.4 } }),
    marks: (d) => {
      const pl = Math.min(...d.c.slice(18, 27).map((b) => b.l));
      const ph = Math.max(...d.c.slice(24, 30).map((b) => b.h));
      let m = -1; for (let i = 31; i < d.c.length; i++) if (d.c[i].c > ph) { m = i; break; }
      const out = [
        { t: 'hline', i0: 19, i1: 31, y: pl, text: L('đáy nhịp hồi', 'pullback low'), color: 'var(--kz-muted)', left: true },
        { t: 'ring', i: 30, y: d.c[30].l + 0.3, r: 11 },
        { t: 'text', i: 28, y: d.c[30].l + 0.2, text: L('râu quét đáy', 'wick sweeps the low'), color: 'var(--kz-gold)', anchor: 'end' },
        { t: 'hline', i0: 25, i1: m > 0 ? m : 36, y: ph, text: 'MSS', color: 'var(--g-tup)', left: true },
      ];
      if (m > 0) {
        const sl = d.c[30].l - 0.3, en = d.c[m].c, r = en - sl;
        out.push({ t: 'label', i: m, text: ['💧 SMC SWEEP', 'BUY · 66 · Q58'] }, { t: 'plan', i: m, end: m + 11, entry: en, sl, tp1: en + r, tp2: en + 2 * r });
      }
      return out;
    },
  };

  // 12) SMC IFVG (PRO)
  S.ifvg = {
    tr: [14, 3],
    candles: build(100, [[16, 111, 1.0], [1, 107.4, 0.2], [1, 103.6, 0.2], [5, 103.8, 0.7], [3, 111.4, 0.6], [4, 109.2, 0.6], [12, 116, 0.9]], 93),
    marks: (d) => {
      const top = d.c[15].l, bot = d.c[17].h;
      const br = hitAfter(d, 17, (b) => b.c > top);
      let rt = -1; for (let i = br + 2; i < d.c.length; i++) if (d.c[i].l <= top + 0.5 && d.c[i].c > d.c[i].o) { rt = i; break; }
      if (rt < 0) rt = br + 6;
      const en = d.c[rt].c, sl = bot - 0.3, r = en - sl;
      return [
        { t: 'zone', i0: 16, i1: rt, top, bot, color: 'var(--g-ifvg)' },
        br > 0 ? { t: 'ring', i: br, y: d.c[br].c, r: 10, color: 'var(--g-ifvg)' } : null,
        { t: 'label', i: rt, text: ['⇄ SMC IFVG', 'BUY · 69 · Q52'] },
        { t: 'plan', i: rt, end: rt + 11, entry: en, sl, tp1: en + r, tp2: en + 2 * r },
      ];
    },
  };

  // 13) SMC có SL cấu trúc quá rộng (⚠SL, mặc định chỉ cảnh báo) (PRO)
  S.smcwide = {
    candles: build(100, [[14, 108, 1.0], [1, 101.8, 0.4], [6, 103.4, 0.9], [2, 101.2, 0.8], [4, 105.6, 0.7], [14, 111, 0.9]], 113, { 14: { l: 99.2 } }),
    marks: (d) => {
      let m = -1; for (let i = 25; i < d.c.length; i++) if (d.c[i].c > Math.max(...d.c.slice(15, 22).map((b) => b.h))) { m = i; break; }
      const sl = d.c[14].l - 0.3, en = d.c[m].c, r = en - sl;
      return [
        { t: 'ring', i: 14, y: d.c[14].l + 0.3, r: 11 },
        { t: 'label', i: m, text: ['💧 SMC SWEEP', 'BUY · 63 · Q44 · ⚠SL'] },
        { t: 'plan', i: m, end: m + 12, entry: en, sl, tp1: en + r, tp2: en + 2 * r },
        { t: 'text', i: m + 2, y: en + r * 0.55, text: L('SL > 4 ATR → khối lượng nhỏ', 'SL > 4 ATR → smaller size'), color: 'var(--kz-gold)', anchor: 'start' },
      ];
    },
  };

  // 14) Runner sau TP2 (PRO)
  S.runner = {
    tr: [14, 3],
    candles: build(104, [[12, 96, 0.8], [8, 101, 0.8], [7, 104.6, 0.7], [5, 104, 0.6], [10, 110.5, 0.8], [6, 113, 0.8], [6, 111.2, 0.9]], 117),
    marks: (d) => {
      const e = firstFlip(d, 1, 10), p = planAt(d, e, 20, 1);
      const t1 = hitAfter(d, e, (b) => b.h >= p.tp1), t2 = hitAfter(d, e, (b) => b.h >= p.tp2);
      const out = [{ t: 'hi', i: e, dir: 1 }, { t: 'label', i: e, text: ['⚡ 1st BREAK', 'BUY A · 81'], strong: true }, p];
      if (t1 > 0) out.push({ t: 'tag', i: t1, y: p.tp1 + (p.tp1 - p.entry) * 0.45, text: L('✓ TP1 · 50%', '✓ TP1 · 50%'), kind: 'win' });
      if (t2 > 0) {
        p.end = t2;
        let sl = p.tp1; const pts = [[t2, sl]]; let ex = -1;
        for (let i = t2 + 1; i < d.c.length; i++) { if (d.c[i].l <= sl) { ex = i; break; } sl = Math.max(sl, d.t.dir[i] > 0 ? d.t.line[i] : sl); pts.push([i, sl]); }
        out.push({ t: 'tag', i: t2, y: p.tp2 + (p.tp2 - p.entry) * 0.4, text: L('✓ TP2 · 25% · 🚀', '✓ TP2 · 25% · 🚀'), kind: 'win' });
        out.push({ t: 'path', pts });
        if (pts.length > 3) out.push({ t: 'text', i: pts[2][0], y: pts[2][1] - (p.entry - p.sl) * 0.35, text: L('SL Runner', 'Runner SL'), color: 'var(--kz-gold)', anchor: 'start' });
        if (ex > 0) { const R = 0.5 + 0.5 + 0.25 * (sl - p.entry) / (p.entry - p.sl); out.push({ t: 'tag', i: ex, y: sl - (p.entry - p.sl) * 0.5, text: '✓ ' + fmtR(R) + ' · 🚀 RUN', kind: 'win', anchor: 'end' }); }
      }
      return out;
    },
  };

  /* ---------- vẽ khi cuộn tới · vẽ lại khi đổi ngôn ngữ ---------- */
  const figs = [...document.querySelectorAll('.gfig[data-fig]')];
  const draw = (f) => { const sc = S[f.dataset.fig]; if (!sc) return; try { render(f, sc); f.dataset.done = '1'; } catch (e) { console.error('aurora-guide:', f.dataset.fig, e.message); } };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { draw(e.target); io.unobserve(e.target); } }), { rootMargin: '500px' });
    figs.forEach((f) => io.observe(f));
  } else figs.forEach(draw);
  document.addEventListener('kz:lang', () => figs.forEach((f) => { if (f.dataset.done) draw(f); }));
})();

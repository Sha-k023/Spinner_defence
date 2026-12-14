function spinner(x, y, ang, col, arms, spin, ctx = cv.getContext('2d')) {
    ctx.save(); ctx.translate(x, y);
    const pass = spin > 8 ? [-.22, -.11, 0] : [0];
    pass.forEach((o, k) => {
        ctx.save(); ctx.rotate(ang + o); ctx.globalAlpha = pass.length > 1 ? (k === 2 ? 1 : .22) : 1;
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round';
        for (let i = 0; i < arms; i++) {
            ctx.save(); ctx.rotate(i * Math.PI * 2 / arms);
            ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -16); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, -17, 9, 0, 7); ctx.fill();
            if (k === pass.length - 1) { ctx.fillStyle = '#0b141d'; ctx.beginPath(); ctx.arc(0, -17, 3.6, 0, 7); ctx.fill(); ctx.fillStyle = col; }
            ctx.restore();
        }
        ctx.restore();
    });
    ctx.fillStyle = '#e9f0f7'; ctx.strokeStyle = '#0b141d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0b141d'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.fill(); ctx.restore();
}
// 敵: 丸めた紙くず。小道具と同じく、平らな塗り＋少しの影と折り目だけで描く
const PAPER = { n: ['#f4f1ea', '#d6d0c4'], f: ['#ec6a52', '#c94b37'], t: ['#c4925a', '#9f713f'], s: ['#bfe3a8', '#8fbf72'], g: ['#c9b6f0', '#9f86d6'], b: ['#5a5a66', '#34343e'] };
const OUT = [[0, -1.15], [.55, -.85], [1.08, -.7], [.95, -.1], [1.18, .4], [.6, .75], [.3, 1.12], [-.35, .9], [-.9, .85], [-.92, .25], [-1.18, -.3], [-.65, -.65], [-.5, -1.05]];
function paper(g, k, r) {
    const [base, shade] = PAPER[k], poly = q => { g.beginPath(); q.forEach(([x, y]) => g.lineTo(x * r, y * r)); g.closePath(); };
    g.lineJoin = 'round'; poly(OUT); g.fillStyle = base; g.fill();
    g.fillStyle = shade;[[[1.08, -.7], [.95, -.1], [.35, -.4]], [[1.18, .4], [.6, .75], [.3, 1.12], [.15, .55]], [[-.9, .85], [-.92, .25], [-.4, .6]]].forEach(q => { poly(q); g.fill(); });
    poly(OUT); g.strokeStyle = shade; g.lineWidth = 1.5; g.stroke();
    g.beginPath();[[-.5, -1.05, -.15, -.65, -.45, -.45], [1.08, -.7, .35, -.4, .55, -.05], [-.9, .85, -.4, .6, -.05, .75]].forEach(([a, b, c, d, e, f]) => { g.moveTo(a * r, b * r); g.lineTo(c * r, d * r); g.lineTo(e * r, f * r); }); g.stroke();
}
function face(g, r) {
    g.lineCap = 'round'; g.fillStyle = g.strokeStyle = '#3a2a1a';
    for (const d of [-1, 1]) { g.beginPath(); g.arc(d * r * .32, 0, r * .13, 0, 7); g.fill(); }
    g.lineWidth = 2; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(d * r * .6, -r * .45); g.lineTo(d * r * .15, -r * .22); }
    g.moveTo(-r * .24, r * .48); g.quadraticCurveTo(0, r * .28, r * .24, r * .48); g.stroke();
}
function doodle(e, x, y) {
    const r = e.r;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(60,35,10,.25)'; ctx.beginPath(); ctx.ellipse(0, r * .85, r, r * .4, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.rotate(Math.sin(e.prog / 11) * .2); paper(ctx, e.kind, r); ctx.restore();
    face(ctx, r); ctx.restore();
}
function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0); ctx.setTransform(K, 0, 0, K, 0, 0);
    const ring = (x, y, r) => { ctx.beginPath(); ctx.arc(...P(x, y), r, 0, 7); };
    if (DUEL) {
        const rc = (x, y, w, h) => { const [a, b] = P(x, y); V ? ctx.fillRect(a, b, h, w) : ctx.fillRect(a, b, w, h); }, meG = NET === 'guest';
        ctx.save(); ctx.globalAlpha = .12; ctx.fillStyle = '#3b82f6'; rc(0, 0, C * T, 4 * T); ctx.fillStyle = '#f59e0b'; rc(0, 5 * T, C * T, 4 * T); ctx.restore();
        ctx.save(); ctx.font = '700 15px "Zen Maru Gothic",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.9)';
        [[.45 * T, '#2563eb', meG ? '相手の場所' : 'あなたの場所'], [8.6 * T, '#d97706', meG ? 'あなたの場所' : '相手の場所']].forEach(([ly, c, tx]) => { const [a, b] = P(7.5 * T, ly); ctx.fillStyle = c; ctx.strokeText(tx, a, b); ctx.fillText(tx, a, b); }); ctx.restore();
    }
    const h = S.hov;
    if (h && S.build !== null && h.x >= 0 && h.x < C && h.y >= 0 && h.y < R) {
        const d = TD[S.build], b = d.big ? bigSpot(h) : h, n = d.big ? 2 : 1, ok = d.big ? bigOK(b.x, b.y) : freeTile(h.x, h.y);
        ctx.fillStyle = ok ? 'rgba(255,255,255,.35)' : 'rgba(220,40,40,.3)'; ctx.fillRect(...P(b.x * T, b.y * T), n * T, n * T);
        ctx.strokeStyle = d.big ? '#8d949c' : d.col; ctx.lineWidth = 2; ctx.globalAlpha = .6; ring(b.x * T + n * T / 2, b.y * T + n * T / 2, d.rng); ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (S.sel) {
        ctx.strokeStyle = '#4a3320'; ctx.lineWidth = 2; ctx.globalAlpha = .8; ctx.setLineDash([6, 6]);
        ring(S.sel.x, S.sel.y, stats(S.sel).rng); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    for (const t of S.tw) {
        const [x, y] = P(t.x, t.y);
        if (t.d.rate === 0 && t.spin > 8) { ctx.fillStyle = t.d.col; ctx.globalAlpha = .1; ring(t.x, t.y, stats(t).rng); ctx.fill(); ctx.globalAlpha = 1; }
        const ang = V ? Math.PI / 2 - t.ang : t.ang;
        if (DUEL) { ctx.strokeStyle = t.own === 'g' ? '#f59e0b' : '#3b82f6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, t.d.big ? 46 : 27, 0, 7); ctx.stroke(); }
        if (t.d.big) bigSpinner(x, y, ang, stats(t).rng - 30, t.d.arms);
        else if (t.d.gear) gearSpinner(x, y, ang, t.d.col, t.d.arms, t.spin);
        else { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(x, y + 3, 24, 0, 7); ctx.fill(); spinner(x, y, ang, t.d.col, t.d.arms, t.spin); }
        ctx.fillStyle = '#4a3320'; const dy = t.d.big ? 50 : 28; for (let i = 0; i < t.lv; i++) { ctx.beginPath(); ctx.arc(x - (t.lv - 1) * 4 + i * 8, y + dy, 2.5, 0, 7); ctx.fill(); }
    }
    for (const e of S.en) {
        const [x, y] = P(e.x, e.y);
        doodle(e, x, y);
        if (e.slow > 0) { ctx.strokeStyle = '#1aa9c2'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, e.r * 1.4, 0, 7); ctx.stroke(); }
        if (e.hp < e.max) {
            ctx.fillStyle = '#000a'; ctx.fillRect(x - e.r, y - e.r * 1.3 - 8, e.r * 2, 4);
            ctx.fillStyle = '#6be08a'; ctx.fillRect(x - e.r, y - e.r * 1.3 - 8, e.r * 2 * Math.max(0, e.hp / e.max), 4);
        }
    }
    for (const b of S.bu) { ctx.fillStyle = b.col; ring(b.x, b.y, b.sp ? 6 : 4); ctx.fill(); }
    for (const f of S.fx) { if (f.vx !== undefined) { ctx.fillStyle = f.col; ctx.globalAlpha = Math.max(0, f.life / f.max); ring(f.x, f.y, 2.6); ctx.fill(); ctx.globalAlpha = 1; continue; } ctx.strokeStyle = f.col; ctx.globalAlpha = Math.max(0, f.a); ctx.lineWidth = 3; ring(f.x, f.y, f.r); ctx.stroke(); ctx.globalAlpha = 1; }
    // 基地のダメージ表示とHPバー
    for (const [q, lf, ow] of (pts2 ? [[pts, S.life, 'h'], [pts2, S.life2, 'g']] : [[pts, S.life, 'h']])) {
        const [bx, by] = P(q[q.length - 1][0] * T + 32, q[q.length - 1][1] * T + 32), w = 58, r = Math.max(0, lf) / 100;
        if (S.hitT > 0 && (!DUEL || ow === 'h')) { ctx.fillStyle = 'rgba(230,50,40,' + (S.hitT / .35 * .45) + ')'; ctx.beginPath(); ctx.arc(bx, by, 44, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#000a'; ctx.fillRect(bx - w / 2, by - 40, w, 6); ctx.fillStyle = r > .5 ? '#6be08a' : r > .25 ? '#f2c230' : '#e5533d'; ctx.fillRect(bx - w / 2, by - 40, w * r, 6);
        ctx.save(); ctx.font = '700 13px "Zen Maru Gothic",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(40,25,10,.9)'; ctx.fillStyle = '#fff';
        const tx = (DUEL ? ((ow === 'g') === (NET === 'guest') ? 'あなた ' : '相手 ') : '') + Math.max(0, lf) + '/100'; ctx.strokeText(tx, bx, by - 45); ctx.fillText(tx, bx, by - 45); ctx.restore();
    }
}

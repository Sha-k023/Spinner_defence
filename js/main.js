let last = performance.now();
function loop(n) {
    const dt = Math.min(.05, (n - last) / 1000); last = n;
    if (!S.paused && NET !== 'guest') for (let i = 0; i < S.speed; i++)update(dt); if (NET === 'host') snap(dt); if (NET === 'duel' && S.life !== LHP) { LHP = S.life; send({ k: 'hp', l: S.life }); } if (NET === 'duel') { for (const t of OPP.tw) t.ang += (t.spin || 0) * dt; drawOpp(); vsBar(); BT += dt; if (BT >= .1) { BT = 0; send({ k: 'bd', T: S.tw.map(t => [Math.round(t.x), Math.round(t.y), TD.indexOf(t.d), t.lv, +t.ang.toFixed(2), +t.spin.toFixed(1)]), E: S.en.map(e => [e.kind, Math.round(e.x), Math.round(e.y), Math.round(e.hp), Math.round(e.max), e.r, e.slow > 0 ? 1 : 0, Math.round(e.prog)]) }); } } if (NET === 'guest' && !S.over && performance.now() - LSN > 2500) { LSN = performance.now(); showToast('部屋主から更新が届いていません。部屋主の画面を前面に出してください。'); } draw(); requestAnimationFrame(loop);
}
function fit() {
    const s = $('stage'), du = NET === 'duel'; V = !du && s.clientHeight > s.clientWidth;
    const w = V ? 576 : 960, h = V ? 960 : 576, W = s.clientWidth - 16, H = s.clientHeight - 16, g = du ? 34 : 0;
    const kr = du ? Math.min((W - g) / 2 / w, H / h) : Math.min(W / w, H / h), kc = du ? Math.min(W / w, (H - g) / 2 / h) : 0, col = du && kc > kr, k = Math.max(.2, col ? kc : kr);
    s.style.flexDirection = col ? 'column' : 'row'; s.style.gap = du ? '0' : '12px';
    cv.style.width = w * k + 'px'; cv.style.height = h * k + 'px';
    K = k * Math.min(devicePixelRatio || 1, 3); cv.width = Math.round(w * K); cv.height = Math.round(h * K);
    { const o = $('opp'); o.style.width = cv.style.width; o.style.height = cv.style.height; o.width = cv.width; o.height = cv.height; const vb = $('vsbar'); vb.classList.toggle('v', !col); vb.style.width = col ? cv.style.width : g + 'px'; vb.style.height = col ? g + 'px' : cv.style.height; }
    paintBg(); placePop();
}
new ResizeObserver(fit).observe($('stage')); addEventListener('resize', fit); fit();
reset(); requestAnimationFrame(loop);
document.querySelectorAll('.foes canvas').forEach(c => {
    const k = c.dataset.k, g = c.getContext('2d');
    g.setTransform(2.5, 0, 0, 2.5, 64, 64); paper(g, k, ED[k].r); face(g, ED[k].r);
});
let runDemo, hideT = 0;
// スタート画面のデモ: 紙くずがスピナーに弾き飛ばされる
(function () {
    const c = $('hero'), g = c.getContext('2d'), SX = 292, SY = 74, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    let running = false;
    let ang = .5, spin = still ? 0 : 9, balls = [], wait = 0, n = 0, prev = performance.now();
    const flick = () => { spin = Math.min(34, spin + 14) };
    c.addEventListener('pointerdown', flick);
    c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flick(); } });
    function step(now) {
        if ($('start').hidden) { running = false; return; } const dt = Math.max(0, Math.min(.05, (now - prev) / 1000)); prev = now;
        const w = Math.round(c.clientWidth * Math.min(devicePixelRatio || 1, 3));
        if (c.width !== w) { c.width = w; c.height = Math.round(w * 150 / 400); }
        g.setTransform(w / 400, 0, 0, w / 400, 0, 0); g.clearRect(0, 0, 400, 150);
        g.lineCap = 'round'; g.strokeStyle = '#ecdcb6'; g.lineWidth = 46; g.beginPath(); g.moveTo(24, SY); g.lineTo(376, SY); g.stroke();
        g.setLineDash([2, 11]); g.strokeStyle = '#b99a63'; g.lineWidth = 3; g.stroke(); g.setLineDash([]);
        if (!still) {
            spin += (9 - spin) * Math.min(1, dt * .8); ang += spin * dt;
            wait -= dt; if (wait <= 0) { balls.push({ k: 'nft'[n++ % 3], x: -20, y: SY, vx: 85, vy: 0, a: 0, hit: false }); wait = 1.25; }
        }
        for (const b of balls) {
            b.x += b.vx * dt; b.y += b.vy * dt;
            if (b.hit) { b.vy += 420 * dt; b.a += 12 * dt; }
            else if (b.x > SX - 52) { b.hit = true; b.vx = -(70 + spin * 7); b.vy = -(110 + spin * 6) * (n % 2 ? 1 : .75); spin = Math.max(5, spin - 2); }
            const r = ED[b.k].r * 1.15; g.save(); g.translate(b.x, b.y); g.save(); g.rotate(b.a + b.x / 30); paper(g, b.k, r); g.restore(); face(g, r); g.restore();
        }
        balls = balls.filter(b => b.y < 190 && b.x > -40);
        g.fillStyle = 'rgba(60,35,10,.25)'; g.beginPath(); g.ellipse(SX, SY + 8, 50, 48, 0, 0, 7); g.fill();
        g.save(); g.translate(SX, SY); g.scale(2, 2); spinner(0, 0, ang, TD[0].col, 3, spin, g); g.restore();
        requestAnimationFrame(step);
    }
    runDemo = () => { if (running) return; running = true; prev = performance.now(); requestAnimationFrame(step); }; runDemo();
})();

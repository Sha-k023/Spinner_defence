// 中断: ゲームを止めて、再開かタイトルへ戻るかを選ぶ
function setPause(on) {
    if (S.over) return; S.paused = on && !DUEL; $('pause').classList.toggle('show', on);
    (on ? $('resume') : $('home')).focus({ preventScroll: true });
}
addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('vs').hidden) closeVs(); else if (!$('gacha').hidden) closeGacha(); else if (!$('squad').hidden) closeSquad(); else if ($('start').hidden) setPause(!S.paused);
});
$('go').onclick = () => {
    if (S.active || S.over) return; S.wave++; S.active = true;
    const n = 6 + S.wave * 2 + (cur >> 1); S.queue = []; for (let i = 0; i < n; i++) {
        const r = Math.random();
        const k = cur >= 5 && r < .12 ? 'g' : cur >= 3 && r < .25 ? 's' : S.wave >= (cur > 1 ? 3 : 5) && r < .2 ? 't' : (S.wave >= 3 || cur > 1) && r < .5 ? 'f' : 'n'; S.queue.push(...Array(k === 's' ? 3 : 1).fill(k));
    }
    S.hpm = 30 * Math.pow(1.19, S.wave) * (1 + .35 * (cur - 1)); if (S.wave >= WAVES && cur >= 4) for (let b = 0; b < 1 + ((cur - 4) / 3 | 0); b++)S.queue.push('b'); S.spT = 0; ui();
};
// 常時スタート: ON なら敵がいなくなり次第、次のウェーブを始める（最初のウェーブは置く時間を残す）
$('auto').onclick = () => { auto = !auto; save(); ui() };
$('again').onclick = () => { if (nx) { cur++; setStage(cur); paintBg(); updSP(); save(); } reset(); document.querySelector('.app').inert = false; $('go').focus({ preventScroll: true }); };
$('home').onclick = () => setPause(true);
$('resume').onclick = () => setPause(false);
$('quit').onclick = () => { if (NET === 'guest') send({ k: 'bye' }); $('pause').classList.remove('show'); S.paused = false; showResult('quit'); };
$('edit').onclick = () => openStart();
function tileAt(e) {
    const r = cv.getBoundingClientRect();
    const [x, y] = P((e.clientX - r.left) / r.width * (V ? 576 : 960), (e.clientY - r.top) / r.height * (V ? 960 : 576));
    return { x: Math.floor(x / T), y: Math.floor(y / T), fx: x / T, fy: y / T };
}
cv.addEventListener('pointermove', e => { S.hov = tileAt(e) });
cv.addEventListener('pointerleave', () => { S.hov = null });
// 盤面の外（背景・パネルなど）をタップしても、強化・売却の表示を閉じる
addEventListener('pointerdown', e => { if (!S || !S.sel || e.target === cv || e.target.closest('#pop')) return; S.sel = null; ui(); });
cv.addEventListener('pointerdown', e => {
    if (S.over) return; const p = tileAt(e); S.hov = p;
    const t = S.tw.find(t => p.x >= t.tx && p.x < t.tx + t.w && p.y >= t.ty && p.y < t.ty + t.w);
    if (t) { S.sel = S.sel === t ? null : t; S.build = null; ui(); return; }
    if (S.build !== null && NET === 'guest') { const d = TD[S.build], b = d.big ? bigSpot(p) : p; if (d.big ? !bigOK(b.x, b.y) : !freeTile(b.x, b.y)) showToast('ここには置けません。'); else if (S.money >= d.c) send({ k: 'build', di: S.build, x: b.x, y: b.y }); } else if (S.build !== null) {
        const d = TD[S.build];
        if (d.big) {
            const b = bigSpot(p);
            if (!bigOK(b.x, b.y)) showToast('ここには置けません。道に重なる2×2のマスが必要です。');
            else if (S.money >= d.c) {
                S.money -= d.c; S.tw.push({ id: ++TID, own: 'h', d, w: 2, tx: b.x, ty: b.y, x: (b.x + 1) * T, y: (b.y + 1) * T, lv: 1, ang: Math.random() * 6, spin: 2, cd: 0, spent: d.c });
                if (S.money < d.c) S.build = null;
            }
        } else if (freeTile(p.x, p.y) && S.money >= d.c) {
            S.money -= d.c; S.tw.push({ id: ++TID, own: 'h', d, w: 1, tx: p.x, ty: p.y, x: p.x * T + T / 2, y: p.y * T + T / 2, lv: 1, ang: Math.random() * 6, spin: 2, cd: 0, spent: d.c });
            if (S.money < d.c) S.build = null;
        }
    } else { S.sel = null; }
    ui();
});
addEventListener('keydown', e => { if (!$('start').hidden || S.paused) return; const i = team[+e.key - 1]; if (i !== undefined && S.money >= TD[i].c) { S.build = i; S.sel = null; ui(); } });
// マスの空き判定とラージスピナー（2×2）の設置・攻撃
const covers = (t, x, y) => x >= t.tx && x < t.tx + t.w && y >= t.ty && y < t.ty + t.w;
const terr = (y, w) => { if (!DUEL) return true; w = w || (NET === 'guest' ? 'g' : 'h'); return w === 'g' ? y >= 4 : y <= 4; };
const freeTile = (x, y, w) => terr(y, w) && x >= 0 && x < C && y >= 0 && y < R && !pathT.has(x + ',' + y) && !S.tw.some(t => covers(t, x, y));
// タップ位置に一番近いマスの角を中心にする
const bigSpot = p => ({ x: Math.round(p.fx) - 1, y: Math.round(p.fy) - 1 });
// 4マスが小道具・基地・他のスピナーに被らず、どこかが道に重なっていること
const bigOK = (x, y, w) => {
    let road = false;
    for (let i = 0; i < 2; i++)for (let j = 0; j < 2; j++) {
        const X = x + i, Y = y + j;
        if (!terr(Y, w) || X < 0 || X >= C || Y < 0 || Y >= R || propT.has(X + ',' + Y) || S.tw.some(t => covers(t, X, Y))) return false;
        if (roadT.has(X + ',' + Y)) road = true;
    }
    return road;
};
// ゆっくり回り、羽に触れた敵にダメージ（同じ羽は同じ敵に1回だけ）
function blades(t, st, dt) {
    t.ang += 1.5 * st.spd * dt; t.spin = 1.5; const R = st.rng - 30;
    for (let i = 0; i < t.d.arms; i++) {
        const a = t.ang + i * Math.PI * 2 / t.d.arms, ux = Math.cos(a) * R, uy = Math.sin(a) * R;
        for (const e of S.en) {
            if (e.hp <= 0) continue;
            const px = e.x - t.x, py = e.y - t.y, k = Math.max(0, Math.min(1, (px * ux + py * uy) / (ux * ux + uy * uy)));
            if (Math.hypot(px - ux * k, py - uy * k) < e.hr + 16 || Math.hypot(px - ux, py - uy) < e.hr + 26) {
                // 同じ羽は、同じ敵に一度しか当たらない（スピナーごと・羽ごとに記録）
                e.hb = e.hb || new Map(); let hs = e.hb.get(t); if (!hs) { hs = new Set(); e.hb.set(t, hs); }
                if (!hs.has(i)) { hs.add(i); e.hp -= st.dmg; S.fx.push({ x: e.x, y: e.y, r: 4, max: e.r + 8, col: '#aeb6c2' }); for (let k = 0; k < 6; k++) { const a = Math.random() * 6.283, v = 70 + Math.random() * 90; S.fx.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .35, max: .35, col: k % 2 ? '#fff4b8' : '#ffffff' }); } }
            }
        }
    }
}
function bigSpinner(x, y, ang, R, arms, ctx = cv.getContext('2d')) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); const BS = .82; ctx.scale(BS, BS); R /= BS; ctx.lineCap = 'round';
    // 白いハンドスピナー：丸いボディ、真ん中のキャップ、先端に黒いベアリング
    const each = f => { for (let i = 0; i < arms; i++) { ctx.save(); ctx.rotate(i * Math.PI * 2 / arms); f(); ctx.restore(); } };
    const body = (w, r, hub, c) => {
        ctx.fillStyle = ctx.strokeStyle = c; ctx.lineWidth = w;
        each(() => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(R, 0, r, 0, 7); ctx.fill(); });
        ctx.beginPath(); ctx.arc(0, 0, hub, 0, 7); ctx.fill();
    };
    ctx.shadowColor = 'rgba(60,35,10,.14)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
    body(48, 35, 38, '#b9bec6'); ctx.shadowColor = 'transparent';
    body(42, 31, 34, '#fbfbf9');
    each(() => {
        const arc = (r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(R, 0, r, 0, 7); ctx.fill(); };
        arc(23, '#c9ccd1'); arc(22, '#1b1b1d'); arc(14, '#b7bbc0'); arc(11, '#8d9299'); arc(9, '#17171a');
    });
    ctx.fillStyle = '#fdfdfc'; ctx.strokeStyle = '#c9ccd1'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 27, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
}
// ギアスピナー：4枚の刃が回転し、接触した敵に0.55秒ごとに攻撃
function gearBlades(t, st, dt) {
    t.ang += 1.8 * dt; t.spin = 1.8; const R = st.rng - 30;
    for (const e of S.en) {
        if (e.hp <= 0) continue; const px = e.x - t.x, py = e.y - t.y; let touched = false;
        for (let i = 0; i < t.d.arms; i++) {
            const a = t.ang + i * Math.PI * 2 / t.d.arms, ux = Math.cos(a) * R, uy = Math.sin(a) * R;
            const k = Math.max(0, Math.min(1, (px * ux + py * uy) / (ux * ux + uy * uy)));
            if (Math.hypot(px - ux * k, py - uy * k) < e.hr + 12) { touched = true; break; }
        }
        if (!touched) continue; e.gearHit = e.gearHit || new Map(); const last = e.gearHit.get(t) ?? -999;
        if (S.t - last >= t.d.rate) { e.gearHit.set(t, S.t); e.hp -= st.dmg; S.fx.push({ x: e.x, y: e.y, r: 3, max: e.r + 5, col: '#d6a45d' }); }
    }
}
function gearSpinner(x, y, ang, col, arms, spin, ctx = cv.getContext('2d')) {
    spinner(x, y, ang, col, arms, spin, ctx); ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, r = i % 2 ? 11 : 15; const px = Math.cos(a) * r, py = Math.sin(a) * r; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.closePath(); ctx.fillStyle = '#d9a65f'; ctx.strokeStyle = '#76502a'; ctx.lineWidth = 2; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fillStyle = '#704b29'; ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 2, 0, Math.PI * 2); ctx.fillStyle = '#f3d59a'; ctx.fill(); ctx.restore();
}
function spawnQ(q) { if (!DUEL) { spawn(q); return; } const m = /^([01]):(.)$/.exec(q); if (m) spawn(m[2], +m[1]); else { spawn(q, 0); spawn(q, 1); } }
function spawn(k, p) { const d = ED[k], w = p ? wp2 : wp; S.en.push({ kind: k, p: p || 0, x: w[0].x, y: w[0].y, i: 0, hp: S.hpm * d.hp, max: S.hpm * d.hp, spd: d.spd, r: d.r, hr: d.r - 2, rew: d.rew, col: d.col, dm: d.dmg, slow: 0, prog: 0 }); }
// スピナーポイント(SP): ゲーム終了時に1回だけ、クリアしたウェーブ数に応じてもらえる（全クリアで+10）
function updSP() { $('stPrev').disabled = cur <= 1; $('stNext').disabled = cur >= Math.min(STAGES.length, cleared + 1); $('gachaSP').textContent = sp + ' / ' + GCOST + ' SP'; $('stg').textContent = 'ステージ ' + STAGE + '（全' + WAVES + 'ウェーブ）'; $('spv').textContent = 'スピナーポイント　' + sp + ' SP'; }
function award(win) {
    if (S.paid) return 0; S.paid = true;
    const FIRST = [0, 15, 3, 4, 5, 6, 6, 7, 8, 9, 10, 11], rep = Math.min(5, 1 + ((cur - 1) >> 1)), cw = Math.max(0, S.wave - (S.active ? 1 : 0));
    const n = win ? (cur > cleared ? FIRST[cur] : rep) : Math.floor(rep * cw / WAVES);
    if (n) { sp += n; save(); } updSP(); return n;
}
function showToast(m) { const t = $('toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3000); }
function end(win) { showResult(win ? 'win' : 'lose'); }
function duelEnd() { S.life = Math.max(0, S.life); S.life2 = Math.max(0, S.life2); showResult(S.life > S.life2 ? 'dwin' : S.life < S.life2 ? 'dlose' : 'ddraw'); }
// リザルト画面: クリア・やられた・中断のどれでもここを通る
function showResult(kind) {
    if (NET === 'host') send({ k: 'end', kind: DUEL ? ({ dwin: 'dlose', dlose: 'dwin', ddraw: 'ddraw', quit: 'dwin' })[kind] || kind : kind });
    const win = kind === 'win', cw = Math.max(0, S.wave - (S.active ? 1 : 0)), n = award(win);
    S.over = true; S.active = false; S.paused = false; if (win && cur > cleared) { cleared = cur; save(); } nx = win && cur < STAGES.length; $('again').textContent = nx ? 'つぎのステージ' : 'もう一度あそぶ';
    $('rt').textContent = win ? 'ゲームクリア｜' + STAGE : kind === 'quit' ? '中断｜' + STAGE : 'ゲームオーバー｜' + STAGE; if (DUEL && kind !== 'quit') $('rt').textContent = (kind === 'dwin' ? '勝利！｜' : kind === 'ddraw' ? '引き分け｜' : '敗北｜') + '1v1';

    const hp = Math.max(0, S.life), st = win ? (hp >= 80 ? 3 : hp >= 50 ? 2 : 1) : 0;
    $('stars').hidden = !win; $('stars').textContent = '★'.repeat(st) + '☆'.repeat(3 - st); $('stars').setAttribute('aria-label', '評価 ' + st + '/3');
    $('rstat').innerHTML = [['クリアしたウェーブ', cw + ' / ' + WAVES], ['倒したストレス', S.kills + ' 体'], ['基地HP', hp + ' / 100']].map(([a, b]) => '<li><span>' + a + '</span><b>' + b + '</b></li>').join('');
    $('rsp').textContent = n ? 'スピナーポイント +' + n + ' SP（合計 ' + sp + '）' : 'スピナーポイントはありません（合計 ' + sp + ' SP）';
    $('result').hidden = false; $('result').scrollTop = 0; document.querySelector('.app').inert = true; $('again').focus({ preventScroll: true }); ui();
}
function update(dt) {
    S.t = (S.t || 0) + dt;
    if (S.over) return;
    // プレイ画面を開いている間だけ、実時間で数える（倍速の影響を受けない）
    if (!S.active && !document.querySelector('.app').inert) { S.next -= dt / S.speed; if (S.next <= 0 || (auto && S.wave > 0)) $('go').onclick(); }
    if (S.queue.length) { S.spT -= dt; if (S.spT <= 0) { spawnQ(S.queue.shift()); S.spT = .7; } }
    for (const e of S.en) {
        e.slow -= dt; const f = e.slow > 0 ? .45 : 1, a = (e.p ? wp2 : wp)[e.i + 1];
        const dx = a.x - e.x, dy = a.y - e.y, d = Math.hypot(dx, dy), st = e.spd * f * dt;
        if (d <= st) { e.x = a.x; e.y = a.y; e.i++; if (e.i >= (e.p ? wp2 : wp).length - 1) e.leak = true; } else { e.x += dx / d * st; e.y += dy / d * st; }
        e.prog = e.i * 2000 - d;
    }
    for (const e of S.en) if (e.leak) { if (e.p) S.life2 -= e.dm; else S.life -= e.dm; S.hitT = .35; }
    S.en = S.en.filter(e => !e.leak); S.hitT = Math.max(0, (S.hitT || 0) - dt);
    const H = new Map(S.en.map(e => [e, e.hp])), att = t => { if (t) for (const e of S.en) if (e.hp < H.get(e)) { e.lo = t.own || 'h'; H.set(e, e.hp); } }; let pt = null;
    for (const t of S.tw) {
        att(pt); pt = t; const st = stats(t); if (t.d.big) { blades(t, st, dt); continue; } if (t.d.gear) { gearBlades(t, st, dt); continue; } let tg = null;
        for (const e of S.en) if (Math.hypot(e.x - t.x, e.y - t.y) <= st.rng + e.hr && (!tg || e.prog > tg.prog)) tg = e;
        let want = 2;
        if (t.d.rate === 0) { for (const e of S.en) if (Math.hypot(e.x - t.x, e.y - t.y) <= st.rng + e.hr) { e.slow = .3; e.hp -= st.dmg * dt; want = 12; } }
        else if (tg) {
            want = 16; t.cd -= dt; if (t.cd <= 0) {
                t.cd = t.d.rate;
                S.bu.push({ x: t.x + Math.cos(t.ang) * 18, y: t.y + Math.sin(t.ang) * 18, tg, dmg: st.dmg, sp: t.d.splash, col: t.d.col, own: t.own || 'h' });
            }
        }
        t.spin += (want - t.spin) * Math.min(1, dt * 4); t.ang += t.spin * dt;
    } att(pt);
    for (const b of S.bu) {
        if (b.tg.hp <= 0 || b.tg.leak) { b.dead = true; continue; }
        const dx = b.tg.x - b.x, dy = b.tg.y - b.y, d = Math.hypot(dx, dy), st = 380 * dt;
        if (d <= st + b.tg.hr * .6) {
            b.dead = true;
            if (b.sp) {
                S.fx.push({ x: b.tg.x, y: b.tg.y, r: 6, max: b.sp, col: b.col });
                for (const e of S.en) if (Math.hypot(e.x - b.tg.x, e.y - b.tg.y) <= b.sp) { e.hp -= b.dmg; e.lo = b.own; }
            }
            else { b.tg.hp -= b.dmg; b.tg.lo = b.own; }
        }
        else { b.x += dx / d * st; b.y += dy / d * st; }
    }
    S.bu = S.bu.filter(b => !b.dead);
    for (const e of S.en) if (e.hp <= 0) { if (DUEL) { const o = e.lo === 'g' ? 'g' : 'h'; S[o === 'g' ? 'gm' : 'money'] += e.rew; S.ap[o] += e.rew; while (S.ap[o] >= 25) { S.ap[o] -= 25; S.queue.push((o === 'g' ? '0' : '1') + ':f'); } } else { S.money += e.rew; S.gm += e.rew; } S.kills++; e.dead = true; S.fx.push({ x: e.x, y: e.y, r: 4, max: e.r + 8, col: e.col }); ui(); }
    S.en = S.en.filter(e => !e.dead);
    for (const f of S.fx) { if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= .92; f.vy *= .92; f.life -= dt; continue; } f.r += (f.max - f.r) * dt * 10 + dt * 20; f.a = 1 - f.r / f.max; }
    S.fx = S.fx.filter(f => f.vx !== undefined ? f.life > 0 : f.r < f.max - 1);
    if (DUEL && (S.life <= 0 || S.life2 <= 0)) duelEnd(); else if (S.life <= 0) { S.life = 0; end(false); }
    else if (S.active && !S.queue.length && !S.en.length) {
        S.active = false; S.next = WAIT; S.money += 15 + S.wave * 3; S.gm += 15 + S.wave * 3;
        if (S.wave > best) { best = S.wave; save(); }
        if (S.wave >= WAVES) { if (DUEL) duelEnd(); else end(true); }
    }
    $('sl').textContent = S.life; $('sm').textContent = S.money;
    if (!S.active || S.over) ui();
}

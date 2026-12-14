// ===== 対戦ロビー: PeerJS(WebRTC)。合言葉 sd-XXXX で先に入った人が部屋主、次の人がそこへ接続 =====
let PR = null, CN = null, MODE = 'coop', RDY = false, HOST = false, RTT = '', OP = { mode: 'coop', ready: false };
const vsMsg = t => { $('vsst').textContent = t };
const send = o => { if (CN && CN.open) CN.send(o) };
const live = () => !!(CN && CN.open);
function vsDraw() {
    const ul = $('vsList'); ul.innerHTML = ''; $('vsRdy').disabled = !live();
    if (!PR) { vsMsg('同じ4けたの合言葉を、遊ぶ相手と入力してください。'); return; }
    const row = (n, m, r) => { const li = document.createElement('li'); li.textContent = n + '：' + (m === 'duel' ? '1v1' : '協力') + (r ? '　✓ 準備OK' : ''); ul.append(li); };
    row('あなた', MODE, RDY);
    if (!live()) { vsMsg(HOST ? '相手を待っています…（同じ合言葉を入れてもらってください）' : '接続しています…'); return; }
    row('相手', OP.mode, OP.ready);
    const ping = RTT === '' ? '' : '（遅延 ' + RTT + 'ms）';
    vsMsg(OP.mode !== MODE ? '相手とモードが違います。' : RDY && OP.ready ? '2人とも準備OK！ P2P接続済み' + ping + '' : 'P2P接続OK' + ping + '。準備OKを押してください。');
    if (HOST && !NET && OP.mode === MODE && RDY && OP.ready) netStart();
}
function vsLeave() { try { CN && CN.close() } catch (e) { } try { PR && PR.destroy() } catch (e) { } PR = CN = null; RDY = false; HOST = false; RTT = ''; OP = { mode: 'coop', ready: false }; }
function vsRdyUi() { $('vsRdy').classList.toggle('on', RDY); $('vsRdy').textContent = RDY ? '準備を取り消す' : '準備OK'; }
function bind(c) {
    CN = c;
    c.on('open', () => { if (CN !== c) return; send({ k: 'st', mode: MODE, ready: RDY }); send({ k: 'ping', t: Date.now() }); vsDraw(); });
    c.on('data', m => {
        if (CN !== c || !m || typeof m !== 'object') return;
        if (m.k === 'st') { OP = { mode: m.mode === 'duel' ? 'duel' : 'coop', ready: m.ready === true }; vsDraw(); }
        else if (m.k === 'ping') send({ k: 'pong', t: m.t });
        else if (m.k === 'pong' && typeof m.t === 'number') { RTT = Math.max(0, Date.now() - m.t); vsDraw(); }
        else onNet(m);
    });
    c.on('close', () => { if (CN !== c) return; CN = null; if (NET === 'guest' && S && !S.over) { showToast('部屋主との接続が切れました。'); showResult('quit'); } else if (NET === 'host') { if (DUEL && S && !S.over) { showToast('相手との接続が切れました。'); showResult('dwin'); } else showToast('相手との接続が切れました。ひとりで続けます。'); } OP = { mode: 'coop', ready: false }; RTT = ''; vsDraw(); vsMsg(HOST ? '相手が退室しました。待っています…' : '部屋主が退室しました。'); });
}
function setMode(m) {
    MODE = m; RDY = false; $('vsCoop').classList.toggle('on', m === 'coop'); $('vsDuel').classList.toggle('on', m === 'duel');
    $('vsCoop').setAttribute('aria-pressed', m === 'coop'); $('vsDuel').setAttribute('aria-pressed', m === 'duel'); vsRdyUi(); send({ k: 'st', mode: MODE, ready: false }); vsDraw();
}
$('vsCoop').onclick = () => setMode('coop'); $('vsDuel').onclick = () => setMode('duel');
$('vsRdy').onclick = () => { if (!live()) return; RDY = !RDY; vsRdyUi(); send({ k: 'st', mode: MODE, ready: RDY }); vsDraw(); };
$('vsJoin').onclick = () => {
    const code = $('vsc').value.trim();
    if (!/^\d{4}$/.test(code)) { vsMsg('4けたの数字を入れてください。'); return; }
    if (typeof Peer === 'undefined') { vsMsg('通信ライブラリを読み込めませんでした。ネットワークを確認してください。'); return; }
    vsLeave(); vsRdyUi(); $('vsJoin').textContent = '入りなおす';
    const id = 'sd-' + code, p = new Peer(id); PR = p; HOST = true; vsMsg('接続しています…');
    p.on('open', () => { if (PR === p) vsDraw(); });
    p.on('connection', c => { if (live()) { c.on('open', () => c.close()); return; } bind(c); });
    p.on('error', e => {
        if (PR !== p) return;
        if (e.type === 'unavailable-id') {// すでに部屋がある → 参加者として接続する
            p.destroy(); const g = new Peer(); PR = g; HOST = false; vsDraw();
            g.on('open', () => { if (PR === g) bind(g.connect(id, { reliable: true, serialization: 'json' })); });
            g.on('error', er => { if (PR === g) vsMsg(er.type === 'peer-unavailable' ? '部屋が見つかりません。もう一度入室してください。' : '接続できませんでした（' + er.type + '）。'); });
        }
        else vsMsg('接続できませんでした（' + e.type + '）。');
    });
};
// ===== 協力モードの同期: 部屋主が計算し、参加者は操作を送って状態を受け取る =====
function enterGame() { setStage(cur, DUEL); AP = 0; OLF = 100; LHP = 100; BT = 0; OPP = { tw: [], en: [] }; $('opp').hidden = NET !== 'duel'; $('vsbar').hidden = NET !== 'duel'; reset(); fit(); $('vs').hidden = true; const st = $('start'); st.hidden = true; st.classList.remove('bye'); st.inert = false; document.querySelector('.app').inert = false; }
function netStart() { NET = 'host'; DUEL = MODE === 'duel'; enterGame(); send({ k: 'start', stage: cur, mode: MODE }); }
function guestStart(n, md) { n = +n; if (!Number.isInteger(n) || n < 1 || n > STAGES.length) return; NET = 'guest'; DUEL = md === 'duel'; LSN = performance.now(); setStage(n); paintBg(); enterGame(); updSP(); }
function mine(t) { return !NET || (t.own === 'g') === (NET === 'guest'); }
function hostBuild(di, x, y) {
    const d = TD[di]; if (!d || !Number.isInteger(x) || !Number.isInteger(y) || S.over || S.gm < d.c) return;
    if (d.big ? !bigOK(x, y, 'g') : !freeTile(x, y, 'g')) return;
    S.gm -= d.c; S.tw.push({ id: ++TID, own: 'g', d, w: d.big ? 2 : 1, tx: x, ty: y, x: d.big ? (x + 1) * T : x * T + T / 2, y: d.big ? (y + 1) * T : y * T + T / 2, lv: 1, ang: Math.random() * 6, spin: 2, cd: 0, spent: d.c }); ui();
}
function applyAct(a, t, w) {
    const k = w === 'g' ? 'gm' : 'money'; if ((t.own || 'h') !== w) return;
    if (a === 'up') { const c = Math.round(t.d.c * .6 * t.lv); if (t.lv < 3 && S[k] >= c) { S[k] -= c; t.spent += c; t.lv++; } }
    else if (a === 'sell') { S[k] += Math.floor(t.spent * .6); S.tw = S.tw.filter(x => x !== t); S.en.forEach(e => { if (e.hb) e.hb.delete(t); if (e.gearHit) e.gearHit.delete(t); }); if (S.sel === t) S.sel = null; } ui();
}
function act(a, t) { if (NET === 'guest') { send({ k: 'act', a, id: t.id }); if (a === 'sell') S.sel = null; ui(); return; } applyAct(a, t, 'h'); }
function snap(dt) {
    SNT += dt; if (SNT < .05 || !live()) return; SNT = 0; const r = Math.round;
    send({
        k: 's', l: S.life, l2: S.life2, m: S.gm, w: S.wave, a: S.active ? 1 : 0, n: Math.ceil(S.next), kl: S.kills,
        E: S.en.map(e => [e.kind, r(e.x), r(e.y), r(e.hp), r(e.max), e.r, e.slow > 0 ? 1 : 0, r(e.prog)]),
        T: S.tw.map(t => [t.id, TD.indexOf(t.d), t.tx, t.ty, t.lv, +t.ang.toFixed(2), +t.spin.toFixed(1), t.spent, t.own || 'h']),
        B: S.bu.map(b => [r(b.x), r(b.y), b.col, b.sp ? 1 : 0])
    });
}
function applySnap(m) {
    if (!S || S.over || !Array.isArray(m.E) || !Array.isArray(m.T) || !Array.isArray(m.B)) return;
    const sid = S.sel ? S.sel.id : 0; LSN = performance.now();
    S.life = m.l; S.life2 = m.l2; S.money = m.m; S.wave = m.w; S.active = m.a === 1; S.next = m.n; S.kills = m.kl;
    S.en = m.E.filter(a => PAPER[a[0]]).map(([kind, x, y, hp, max, r, sl, prog]) => ({ kind, x, y, hp, max, r, slow: sl, prog }));
    S.tw = m.T.filter(a => TD[a[1]]).map(([id, di, tx, ty, lv, ang, spin, spent, own]) => { const d = TD[di]; return { id, own: own === 'g' ? 'g' : 'h', d, w: d.big ? 2 : 1, tx, ty, x: d.big ? (tx + 1) * T : tx * T + T / 2, y: d.big ? (ty + 1) * T : ty * T + T / 2, lv, ang, spin, spent, cd: 0 }; });
    S.bu = m.B.map(([x, y, col, sp]) => ({ x, y, col: String(col), sp }));
    S.sel = sid ? S.tw.find(t => t.id === sid) || null : null; ui();
}
function vsBar() { const b = $('vsbar'), d = b.classList.contains('v') ? 'to bottom' : 'to right', f = (el, l, t) => { const r = Math.max(0, Math.min(100, l)); el.textContent = t + ' HP ' + Math.round(Math.max(0, l)); el.style.background = 'linear-gradient(' + d + ',rgba(107,224,138,.55) ' + r + '%,rgba(0,0,0,.25) ' + r + '%)'; }; f($('vsO'), OLF, '相手'); f($('vsM'), S.life, 'あなた'); }
function drawOpp() {
    const o = $('opp'); if (o.hidden) return; const sS = S, sC = ctx, g = o.getContext('2d');
    S = { tw: OPP.tw, en: OPP.en, bu: [], fx: [], hov: null, sel: null, build: null, life: OLF, hitT: 0 }; ctx = g;
    try { draw(); } finally { S = sS; ctx = sC; }
}
function duelNet(m) {
    if (!S || S.over) return;
    if (m.k === 'atk' && ['n', 'f', 't', 's', 'g'].includes(m.e)) { S.hpm = S.hpm || 30 * Math.pow(1.19, Math.max(1, S.wave)); S.queue.push(m.e); }
    else if (m.k === 'hp' && Number.isFinite(m.l)) { OLF = Math.max(0, Math.round(m.l)); ui(); drawOpp(); }
    else if (m.k === 'bd' && Array.isArray(m.T) && Array.isArray(m.E)) { OPP = { tw: m.T.slice(0, 80).filter(a => TD[a[2]]).map(([x, y, di, lv, ang, spin]) => ({ d: TD[di], w: TD[di].big ? 2 : 1, x, y, lv, ang, spin })), en: m.E.slice(0, 200).filter(a => PAPER[a[0]]).map(([kind, x, y, hp, max, r, slow, prog]) => ({ kind, x, y, hp, max, r, slow, prog })) }; }
    else if (m.k === 'fin') { S.fin = 1; showResult(m.kind === 'dwin' ? 'dlose' : 'dwin'); }
}
function onNet(m) {
    if (NET === 'duel' && m.k !== 'start') { duelNet(m); return; }
    if (NET === 'host') {
        if (m.k === 'build') hostBuild(m.di, m.x, m.y);
        else if (m.k === 'act') { const t = S.tw.find(x => x.id === m.id); if (t && (m.a === 'up' || m.a === 'sell')) applyAct(m.a, t, 'g'); }
        else if (m.k === 'go') { if (!S.active && !S.over) $('go').onclick(); }
        else if (m.k === 'bye') { if (DUEL && !S.over) showResult('dwin'); else showToast('相手が退室しました。ひとりで続けます。'); }
    }
    else if (!HOST && m.k === 'start') guestStart(m.stage, m.mode);
    else if (NET === 'guest') { if (m.k === 's') applySnap(m); else if (m.k === 'end' && !S.over && ['win', 'lose', 'quit', 'dwin', 'dlose', 'ddraw'].includes(m.kind)) showResult(m.kind); }
}
{
    const g0 = $('go').onclick; $('go').onclick = () => { if (NET === 'guest') { send({ k: 'go' }); return; } g0(); };
    const a0 = $('again').onclick; $('again').onclick = () => { if (NET === 'guest') { showToast('部屋主が開始するのを待ちます。'); return; } a0(); if (NET === 'host') netStart(); };
}
try {
    const W = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'])));
    W.onmessage = () => { if (document.hidden && NET === 'host' && S && !S.over) { if (!S.paused) update(.05); snap(.05); } };
} catch (e) { }
function openVs() { $('start').inert = true; $('vs').hidden = false; $('vs').scrollTop = 0; vsDraw(); $('vsc').focus({ preventScroll: true }); }
function closeVs() { vsLeave(); $('vsJoin').textContent = '入室'; vsRdyUi(); $('vs').hidden = true; $('start').inert = false; $('vsBtn').focus({ preventScroll: true }); }
$('vsBtn').onclick = openVs; $('vsBack').onclick = closeVs;

const TD = [
    { n: 'ベーシック', c: 50, col: '#ff4f8b', rng: 125, dmg: 14, rate: .55, arms: 3, t: '単発・バランス型' },
    { n: 'ツイン', c: 90, col: '#ffc233', rng: 105, dmg: 6, rate: .12, arms: 2, t: '高速連射' },
    { n: 'フリーズ', c: 80, col: '#3fd5e8', rng: 110, dmg: 7, rate: 0, arms: 4, t: '範囲で減速＋継続ダメージ', info: '射程内の敵をまとめて減速させ、毎秒少しずつダメージを与える。' },
    { n: 'ボム', c: 150, col: '#a78bfa', rng: 150, dmg: 30, rate: 1.5, arms: 5, t: '着弾点を範囲攻撃', info: 'ゆっくり撃ち、着弾した点のまわりの敵をまとめて攻撃する。', splash: 55 },
    { n: 'ラージ', c: 150, col: '#ffffff', rng: 88, dmg: 30, rate: 1, arms: 3, big: true, t: '2×2・道に重ねて置く', info: '2×2マスで道の上にも置ける。羽は同じ敵に1回ずつ当たる。強化で回転と攻撃力が上がる。' },
    { n: 'ギア', c: 120, col: '#c58b48', rng: 105, dmg: 5, rate: .55, arms: 4, gear: true, t: '回転刃で接触攻撃', info: '4枚の歯車刃が回転し、触れた敵に一定間隔でダメージ。複数の敵を同時に攻撃できる。' }];
const ED = { n: { hp: 1, spd: 66, r: 15, rew: 5, col: '#7b8794', dmg: 5 }, f: { hp: .6, spd: 119, r: 12, rew: 4, col: '#e5533d', dmg: 5 }, t: { hp: 3.2, spd: 46, r: 19, rew: 12, col: '#b07c42', dmg: 10 }, s: { hp: .35, spd: 92, r: 10, rew: 2, col: '#8fbf72', dmg: 3 }, g: { hp: 1.7, spd: 82, r: 17, rew: 7, col: '#9f86d6', dmg: 8 }, b: { hp: 14, spd: 34, r: 27, rew: 60, col: '#3a3a44', dmg: 30 } };
let S;
let DUEL = false, NET = null, TID = 0, SNT = 0, LSN = 0, AP = 0, OLF = 100, LHP = 100, BT = 0, OPP = { tw: [], en: [] }; // NET: 'duel'=1v1（各自が自分の盤面を計算） // NET: null=ひとり / 'host'=部屋主(計算する) / 'guest'=参加者(描くだけ)
const GCOST = 15; // ステージ1-1は5ウェーブで終了
const WAIT = 15; // 次のウェーブが自動で始まるまでの秒数
// 持っているスピナーと編成。UNLOCK[i] ウェーブをクリアすると使えるようになる
const SLOTS = 4, KEY = 'spinner-defense';
let best = 0, team = [0, 1], auto = false, sp = 0, got = [], pulls = 0;
// ガチャで手に入るスピナー。最初は持っていない（got に入ったら所持）
const GACHA_POOL = [2, 3, 4, 5];
const owned = i => !TD[i].off && (!GACHA_POOL.includes(i) || got.includes(i));
try {
    const d = JSON.parse(localStorage.getItem(KEY)); best = +d.best || 0; sp = +d.sp || 0; auto = d.auto === true; got = Array.isArray(d.got) ? d.got.filter(i => GACHA_POOL.includes(i)) : []; pulls = +d.pulls || 0; cleared = +d.cleared || 0; cur = Math.max(1, Math.min(STAGES.length, cleared + 1, +d.st || 1));
    const t = d.team.filter((i, n, a) => TD[i] && owned(i) && a.indexOf(i) === n).slice(0, SLOTS); if (t.length) team = t;
} catch (e) { }
setStage(cur); const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ best, team, auto, sp, got, pulls, cleared, st: cur, lg: 1 })) } catch (e) { } };
function reset() {
    S = { life: 100, life2: 100, ap: { h: 0, g: 0 }, money: 120 + (cur - 1) * 20, gm: 120 + (cur - 1) * 20, wave: 0, active: false, over: false, paused: false, paid: false, kills: 0, speed: 1, queue: [], spT: 0, next: WAIT, en: [], tw: [], bu: [], fx: [], sel: null, build: null, hov: null };
    $('result').hidden = true; $('pause').classList.remove('show'); ui();
}
function ui() {
    $('sl').textContent = DUEL && NET === 'guest' ? S.life2 : S.life; $('sm').textContent = S.money; $('sw').textContent = S.wave; $('sg').textContent = STAGE + ' ウェーブ' + (DUEL ? '｜相手HP ' + (NET === 'guest' ? S.life : S.life2) : ''); $('sx').textContent = WAVES;
    $('go').disabled = S.active || S.over; const label = S.active ? 'ウェーブ ' + S.wave + ' 進行中' : S.over ? '終了' : 'ウェーブ ' + (S.wave + 1) + ' 開始（' + Math.ceil(S.next) + '秒）';
    if ($('go').textContent !== label) $('go').textContent = label;
    $('home').disabled = S.over;
    $('auto').textContent = '常時 ' + (auto ? 'ON' : 'OFF'); $('auto').classList.toggle('on', auto); $('auto').setAttribute('aria-pressed', auto);
    document.querySelectorAll('#shop button').forEach(b => { const i = +b.dataset.i; b.classList.toggle('on', S.build === i); b.disabled = S.money < TD[i].c && S.build !== i; });
    const t = S.sel, inf = $('info');
    // 表示内容が変わる時だけ作り直す（毎フレーム作り直すとボタンが押せない）
    const key = t ? [t.tx, t.ty, t.lv, S.money >= Math.round(t.d.c * .6 * t.lv)].join() : 'b' + S.build;
    if (inf.dataset.key === key) return;
    inf.dataset.key = key; inf.innerHTML = '';
    const pop = $('pop'); pop.innerHTML = ''; pop.hidden = !t;
    // 選んだスピナーの強化・売却は、スピナーのすぐ近くに出す
    if (t) {
        const st = stats(t); const s = document.createElement('span');
        s.textContent = t.d.n + (mine(t) ? '' : '（相手）') + ' Lv' + t.lv + '\nダメージ ' + Math.round(st.dmg) + (t.d.gear ? '\n接触間隔 ' + t.d.rate + '秒' : '') + '\n射程 ' + st.rng + (t.d.big ? String.fromCharCode(10) + '回転 ×' + st.spd.toFixed(1) : ''); pop.append(s);
        const row = document.createElement('div'); pop.append(row);
        if (t.lv < 3 && mine(t)) {
            const u = document.createElement('button'); const cost = Math.round(t.d.c * .6 * t.lv);
            u.textContent = '強化 ' + cost + 'コイン'; u.disabled = S.money < cost; u.onclick = () => act('up', t); row.append(u);
        }
        const b = document.createElement('button'); b.textContent = '売却 ' + Math.floor(t.spent * .6) + 'コイン';
        b.onclick = () => act('sell', t); if (mine(t)) row.append(b);
        inf.textContent = '選んだスピナーの強化・売却は、スピナーのそばに出ています。'; placePop();
    } else if (S.build !== null) { inf.textContent = TD[S.build].n + '：' + TD[S.build].t + '。置きたいマスをタップ。'; }
    else inf.textContent = '下のスピナーを選んでマスをタップ。置いたスピナーをタップすると強化・売却できます。';
}
function placePop() {
    const pop = $('pop'), t = S && S.sel; if (!t || pop.hidden) return;
    const k = cv.clientWidth / (V ? 576 : 960), [x, y] = P(t.x, t.y), w = pop.offsetWidth, h = pop.offsetHeight,
        L = cv.offsetLeft, Tp = cv.offsetTop;
    const off = (t.w || 1) * 32; let top = Tp + y * k - off * k - h - 4; if (top < Tp + 2) top = Tp + y * k + off * k + 4;
    const left = Math.max(L + 2, Math.min(L + cv.clientWidth - w - 2, L + x * k - w / 2));
    pop.style.left = left + 'px'; pop.style.top = top + 'px';
}
function stats(t) { return { dmg: t.d.dmg * (1 + .5 * (t.lv - 1)), rng: t.d.rng + 10 * (t.lv - 1), spd: t.d.big ? 1 + .3 * (t.lv - 1) : 1 } }
const shop = $('shop');
function buildShop() {
    shop.innerHTML = ''; team.forEach(i => {
        const d = TD[i], b = document.createElement('button'); b.className = 'tw'; b.dataset.i = i;
        b.innerHTML = '<i class="dot" style="--c:' + d.col + '"></i><div>' + d.n + '<span>' + d.t + '</span></div><em>' + d.c + '</em>';
        b.onclick = () => { S.build = S.build === i ? null : i; S.sel = null; ui() }; shop.append(b);
    });
}
function buildTeam() {
    const box = $('team'), slots = $('slots'); box.innerHTML = slots.innerHTML = '';
    const dot = i => '<i class="dot" style="--c:' + TD[i].col + '"></i>';
    const change = (i, focus) => {
        if (team.includes(i)) { if (team.length > 1) team = team.filter(x => x !== i); } else team = [...team, i].slice(-SLOTS);
        save(); buildTeam(); buildShop(); ui(); const nb = $('team').querySelector('[data-i="' + focus + '"]'); if (nb) nb.focus({ preventScroll: true });
    };
    for (let n = 0; n < SLOTS; n++) {
        const i = team[n], b = document.createElement('button');
        if (i === undefined) { b.className = 'empty'; b.disabled = true; b.textContent = '空き'; }
        else { b.innerHTML = dot(i) + TD[i].n; b.setAttribute('aria-label', TD[i].n + 'を外す'); b.onclick = () => change(i, i); }
        slots.append(b);
    }
    TD.forEach((d, i) => {
        if (d.off || !owned(i)) return; const b = document.createElement('button'), on = team.includes(i), has = owned(i);
        b.className = on ? 'on' : ''; b.dataset.i = i; b.disabled = !has; b.setAttribute('aria-pressed', on);
        b.innerHTML = dot(i) + '<b>' + d.n + '</b><small>' + d.t + '</small><em>コイン' + d.c + '・射程' + d.rng + '</em><small>' + (on ? '✓ 編成中' : 'タップで追加') + '</small>';
        b.onclick = () => change(i, i); box.append(b);
    });
    $('mini').innerHTML = team.map(dot).join('');
}
function openSquad() {
    if ($('start').hidden || $('start').classList.contains('bye')) openStart();
    buildTeam(); $('start').inert = true; $('squad').hidden = false; $('squad').scrollTop = 0; $('done').focus({ preventScroll: true });
}
function closeSquad() { $('squad').hidden = true; $('start').inert = false; $('squadBtn').focus({ preventScroll: true }); }
function pickStage(d) { cur = Math.max(1, Math.min(Math.min(STAGES.length, cleared + 1), cur + d)); setStage(cur); paintBg(); reset(); updSP(); save(); }
$('stPrev').onclick = () => pickStage(-1); $('stNext').onclick = () => pickStage(1);
$('squadBtn').onclick = openSquad; $('done').onclick = closeSquad;
// ガチャ画面: 持っていないスピナーの中から1つ出る。最初の1回は必ずラージ
// 手に入れたスピナーの、盤面での見た目・攻撃力・速度・説明を出す
function showHit(i) {
    const d = TD[i], g = $('gcv').getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 240, 240); g.translate(120, 120);
    if (d.big) { g.scale(1.25, 1.25); bigSpinner(0, 0, .4, d.rng - 30, d.arms, g); } else if (d.gear) { g.scale(3.4, 3.4); gearSpinner(0, 0, .4, d.col, d.arms, 0, g); } else { g.scale(3.4, 3.4); spinner(0, 0, .4, d.col, d.arms, 0, g); }
    const spd = d.big ? '回転 ' + (1.5 / Math.PI / 2).toFixed(2) + '周/秒' : d.gear ? '接触間隔 ' + d.rate.toFixed(2) + '秒' : d.rate ? (1 / d.rate).toFixed(1) + '発/秒' : '常時';
    $('gname').textContent = d.n; $('gstat').innerHTML = '<li>攻撃力 <b>' + d.dmg + (d.rate ? '' : '/秒') + '</b></li><li>速度 <b>' + spd + '</b></li>';
    $('gdesc').textContent = d.info || d.t; $('ghit').hidden = false; $('gok').focus({ preventScroll: true });
}
// ガチャの内容一覧（「内容」ボタンで開閉）
function showPool() {
    const box = $('gpool'); box.innerHTML = '';
    const hd = document.createElement('div'), x = document.createElement('button'); hd.className = 'gph'; hd.innerHTML = '<b>ガチャの内容</b>'; x.textContent = '閉じる'; x.onclick = () => $('glist').click(); hd.append(x); box.append(hd);
    GACHA_POOL.forEach(i => {
        const d = TD[i], row = document.createElement('div'), c = document.createElement('canvas'), t = document.createElement('div'); c.width = c.height = 96; c.setAttribute('aria-hidden', 'true');
        const g = c.getContext('2d'); g.translate(48, 48);
        if (d.big) { g.scale(.62, .62); bigSpinner(0, 0, .4, d.rng - 30, d.arms, g); } else if (d.gear) { g.scale(1.7, 1.7); gearSpinner(0, 0, .4, d.col, d.arms, 0, g); } else { g.scale(1.7, 1.7); spinner(0, 0, .4, d.col, d.arms, 0, g); }
        const spd = d.big ? '回転 ' + (1.5 / Math.PI / 2).toFixed(2) + '周/秒' : d.gear ? '接触間隔 ' + d.rate.toFixed(2) + '秒' : d.rate ? (1 / d.rate).toFixed(1) + '発/秒' : '常時';
        t.innerHTML = '<b>' + d.n + '</b> <small>' + (owned(i) ? '所持中' : '未所持') + '</small><br>攻撃力 ' + d.dmg + (d.rate ? '' : '/秒') + '・速度 ' + spd + '<br>' + (d.info || d.t); row.append(c, t); box.append(row);
    });
}
$('gok').onclick = () => { $('ghit').hidden = true; ($('gpull').disabled ? $('gback') : $('gpull')).focus({ preventScroll: true }); };
$('glist').onclick = () => { const b = $('gpool'), was = !b.hidden; if (!was) showPool(); b.hidden = was; $('glist').setAttribute('aria-expanded', !was); };
function openGacha() {
    $('gsp2').textContent = '所持 ' + sp + ' SP'; $('gm').classList.remove('spin');
    $('ghit').hidden = true; $('gpool').hidden = true; $('glist').setAttribute('aria-expanded', false); const left = GACHA_POOL.some(i => !owned(i)); $('gpull').disabled = sp < GCOST || !left; $('gmsg').textContent = !left ? 'ガチャの中身はすべて手に入れました。' : sp >= GCOST ? GCOST + ' SPでガチャが引けます。' : 'あと ' + (GCOST - sp) + ' SP 必要です。';
    $('start').inert = true; $('gacha').hidden = false; $('gacha').scrollTop = 0; ($('gpull').disabled ? $('gback') : $('gpull')).focus({ preventScroll: true });
}
function closeGacha() { $('gacha').hidden = true; $('start').inert = false; $('gachaBtn').focus({ preventScroll: true }); }
$('gachaBtn').onclick = openGacha; $('gback').onclick = closeGacha;
$('gpull').onclick = () => {
    const m = $('gm'), b = $('gpull'), fresh = GACHA_POOL.filter(i => !owned(i)); if (!fresh.length || sp < GCOST) return; b.disabled = true; $('ghit').hidden = true; $('gpool').hidden = true; $('glist').setAttribute('aria-expanded', false);
    sp -= GCOST; const hit = pulls === 0 && fresh.includes(4) ? 4 : fresh[Math.floor(Math.random() * fresh.length)]; pulls++; got.push(hit); if (team.length < SLOTS) team = [...team, hit];
    save(); updSP(); buildTeam(); buildShop(); ui(); $('gsp2').textContent = '所持 ' + sp + ' SP'; m.classList.remove('spin'); void m.getBoundingClientRect(); m.classList.add('spin'); $('gmsg').textContent = '…';
    setTimeout(() => { showHit(hit); $('gmsg').textContent = TD[hit].n + 'スピナーを手に入れた！' + (team.includes(hit) ? '編成に入りました。' : '「編成」から入れ替えられます。'); b.disabled = sp < GCOST || !GACHA_POOL.some(i => !owned(i)); }, 1000);
};

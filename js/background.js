// 縦長の画面では盤面の縦横を入れ替える。K は論理座標1に対する実ピクセル数。
let V = false, K = 1;
const P = (x, y) => V ? [y, x] : [x, y];
const bg = document.createElement('canvas');
function paintBg2(g) {
    const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); }, ci = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); },
        sh = () => { g.shadowColor = 'rgba(60,35,10,.35)'; g.shadowBlur = 9 * K; g.shadowOffsetY = 4 * K; }, ns = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; };
    g.fillStyle = '#fbf3e4'; g.fillRect(0, 0, 960, 576); g.fillStyle = 'rgba(214,84,84,.26)';
    for (let i = 0; i < 30; i += 2)g.fillRect(i * 32, 0, 32, 576); for (let j = 0; j < 18; j += 2)g.fillRect(0, j * 32, 960, 32);
    g.fillStyle = 'rgba(150,50,50,.25)'; for (let x = 0; x < C; x++)for (let y = 0; y < R; y++)if (!pathT.has(x + ',' + y)) { ci(x * T + 32, y * T + 32, 2.5); g.fill(); }
    const road = () => { g.beginPath(); wp.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); };
    g.lineJoin = 'round'; g.save(); g.translate(0, 5); road(); g.strokeStyle = 'rgba(60,25,10,.32)'; g.lineWidth = 58; g.stroke(); g.restore();
    road(); g.strokeStyle = '#8a5a3b'; g.lineWidth = 56; g.stroke(); road(); g.strokeStyle = '#d9a873'; g.lineWidth = 50; g.stroke();
    road(); g.setLineDash([2, 12]); g.lineCap = 'round'; g.strokeStyle = '#f6e2c4'; g.lineWidth = 3; g.stroke(); g.setLineDash([]); g.lineCap = 'butt';
    const DR = {
        plate: (x, y) => {
            const cx = x * T + 64, cy = y * T + 64; sh(); g.fillStyle = '#fbfaf7'; ci(cx, cy, 56); g.fill(); ns(); g.strokeStyle = '#d5cfc2'; g.lineWidth = 3; ci(cx, cy, 56); g.stroke(); ci(cx, cy, 40); g.stroke();
            g.fillStyle = '#fff'; g.beginPath(); g.ellipse(cx, cy, 26, 20, .3, 0, 7); g.fill(); g.strokeStyle = '#e5ddcb'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#f6b93b'; ci(cx - 2, cy - 1, 9); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; ci(cx - 5, cy - 4, 3); g.fill();
        },
        cup: (x, y) => { const cx = x * T + 32, cy = y * T + 32; sh(); g.fillStyle = '#e6f2f7'; ci(cx, cy, 24); g.fill(); ns(); g.strokeStyle = '#a9cbd8'; g.lineWidth = 3; ci(cx, cy, 24); g.stroke(); g.fillStyle = '#f39c3d'; ci(cx, cy, 18); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; ci(cx - 6, cy - 6, 5); g.fill(); },
        apple: (x, y) => {
            const cx = x * T + 32, cy = y * T + 34; sh(); g.fillStyle = '#d94b45'; ci(cx - 6, cy, 18); g.fill(); ci(cx + 7, cy, 18); g.fill(); ns(); g.strokeStyle = '#6b4a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy - 12); g.lineTo(cx + 3, cy - 24); g.stroke();
            g.fillStyle = '#4caf50'; g.beginPath(); g.ellipse(cx + 11, cy - 20, 9, 5, -.5, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; ci(cx - 10, cy - 6, 4); g.fill();
        },
        bread: (x, y) => { sh(); g.fillStyle = '#d9a45a'; rr(x * T + 4, y * T + 8, 2 * T - 8, T - 16, 16); g.fill(); ns(); g.fillStyle = '#f3d59a'; rr(x * T + 12, y * T + 16, 2 * T - 24, T - 32, 10); g.fill(); g.fillStyle = 'rgba(180,120,50,.35)'; for (let i = 0; i < 4; i++) { ci(x * T + 34 + i * 20, y * T + 32 + (i % 2 ? 5 : -5), 2.5); g.fill(); } },
        fork: (x, y) => { const cx = x * T + 32; sh(); g.strokeStyle = '#9aa2ac'; g.lineWidth = 4.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, y * T + 22); g.lineTo(cx, y * T + 58); g.stroke(); for (const d of [-6, 0, 6]) { g.beginPath(); g.moveTo(cx + d, y * T + 8); g.lineTo(cx + d, y * T + 24); g.stroke(); } ns(); g.lineCap = 'butt'; }
    };
    ST.props.forEach(([k, x, y]) => DR[k](x, y));
    const E = pts[pts.length - 1], bx = E[0] * T, by = E[1] * T; sh(); g.fillStyle = '#5aa7c9'; rr(bx + 1, by + 7, 62, 50, 10); g.fill(); ns(); g.fillStyle = '#4a93b4'; rr(bx + 1, by + 7, 62, 16, [10, 10, 0, 0]); g.fill();
    g.strokeStyle = '#3d7f9c'; g.lineWidth = 2; rr(bx + 1, by + 7, 62, 50, 10); g.stroke(); g.fillStyle = '#f4efe2'; rr(bx + 10, by + 30, 20, 20, 4); g.fill(); g.fillStyle = '#e9b44c'; rr(bx + 34, by + 30, 20, 20, 4); g.fill(); g.fillStyle = '#f5f2ec'; g.fillRect(bx + 8, by + 12, 48, 3);
}
function paintBg() {
    bg.width = cv.width; bg.height = cv.height; const g = bg.getContext('2d');
    g.setTransform(...(V ? [0, K, K, 0, 0, 0] : [K, 0, 0, K, 0, 0]));
    if (ST.theme === 2) { paintBg2(g); return; }
    const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); }, sh = () => { g.shadowColor = 'rgba(60,35,10,.38)'; g.shadowBlur = 9 * K; g.shadowOffsetY = 4 * K; }, ns = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; }, ci = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); };
    const tn = ['#dcbd90', '#d5b487', '#dfc398', '#d1af80'];
    for (let i = 0; i < 12; i++) {
        g.fillStyle = tn[i % 4]; g.fillRect(i * 80, 0, 80, 576); g.fillStyle = 'rgba(90,55,20,.2)'; g.fillRect(i * 80, 0, 2, 576);
        g.strokeStyle = 'rgba(120,80,40,.1)'; g.lineWidth = 1;
        for (let k = 0; k < 5; k++) { const x = i * 80 + 10 + (i * 37 + k * 29) % 60; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 7, 190, x - 7, 380, x + 3, 576); g.stroke(); }
    }
    g.strokeStyle = 'rgba(110,70,30,.16)'; g.lineWidth = 3; ci(740, 424, 27); g.stroke(); g.beginPath(); g.arc(240, 40, 24, .4, 5.6); g.stroke();
    g.fillStyle = 'rgba(90,55,20,.22)';
    for (let x = 0; x < C; x++)for (let y = 0; y < R; y++)if (!pathT.has(x + ',' + y)) { ci(x * T + 32, y * T + 32, 2.5); g.fill(); }
    let cw = wp; const road = () => { g.beginPath(); cw.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); };
    for (const w of (wp2 ? [wp, wp2] : [wp])) {
        cw = w;
        g.lineJoin = 'round';
        g.save(); g.translate(0, 5); road(); g.strokeStyle = 'rgba(60,35,10,.3)'; g.lineWidth = 58; g.stroke(); g.restore();
        road(); g.strokeStyle = '#e3cfa4'; g.lineWidth = 56; g.stroke();
        road(); g.strokeStyle = '#fbf3df'; g.lineWidth = 50; g.stroke();
        road(); g.setLineDash([2, 12]); g.lineCap = 'round'; g.strokeStyle = '#b99a63'; g.lineWidth = 3; g.stroke(); g.setLineDash([]); g.lineCap = 'butt';
    }
    const DR = {}; DR.book = () => {
        sh(); g.fillStyle = '#3f6fb5'; rr(454, 134, 116, 116, 8); g.fill(); ns();
        g.fillStyle = '#34599a'; rr(454, 134, 18, 116, [8, 0, 0, 8]); g.fill();
        g.fillStyle = '#e8eaee'; for (let i = 0; i < 8; i++) { ci(463, 150 + i * 13, 3.5); g.fill(); }
        g.fillStyle = '#f6efdc'; rr(490, 158, 60, 40, 4); g.fill(); g.fillStyle = '#b9ad8e'; g.fillRect(498, 170, 44, 3); g.fillRect(498, 180, 32, 3);
        g.fillStyle = '#d9534f'; g.fillRect(552, 134, 6, 116);
    };
    DR.mug = () => {
        sh(); g.fillStyle = '#f4f1ea'; ci(96, 160, 25); g.fill(); ns();
        g.strokeStyle = '#f4f1ea'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(116, 160, 12, -1.5, 1.5); g.stroke(); g.lineCap = 'butt';
        g.fillStyle = '#6b3f22'; ci(96, 160, 19); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; ci(90, 154, 5); g.fill();
    };
    DR.plant = () => {
        sh(); g.fillStyle = '#c0623a'; ci(864, 160, 23); g.fill(); ns(); g.fillStyle = '#4a2f1b'; ci(864, 160, 17); g.fill();
        for (let i = 0; i < 7; i++) { g.save(); g.translate(864, 160); g.rotate(i * .9); g.fillStyle = i % 2 ? '#3f9a5a' : '#2f8650'; g.beginPath(); g.ellipse(0, -13, 6, 15, 0, 0, 7); g.fill(); g.restore(); }
    };
    DR.kb = () => {
        sh(); g.fillStyle = '#e9e6e1'; rr(388, 388, 184, 56, 8); g.fill(); ns(); g.strokeStyle = '#b9b4aa'; g.lineWidth = 1.5; g.stroke();
        g.fillStyle = '#fbfaf7'; for (let r = 0; r < 2; r++)for (let i = 0; i < 11; i++) { rr(394 + i * 16, 396 + r * 16, 13, 12, 2); g.fill(); } rr(420, 428, 112, 12, 2); g.fill();
    };
    DR.note = () => { g.save(); g.translate(32, 416); g.rotate(-.1); sh(); g.fillStyle = '#ffe36e'; g.fillRect(-26, -26, 52, 52); ns(); g.fillStyle = 'rgba(120,90,10,.4)'; g.fillRect(-18, -14, 36, 3); g.fillRect(-18, -5, 26, 3); g.fillRect(-18, 4, 30, 3); g.restore(); };
    DR.eraser = () => { g.save(); g.translate(800, 352); g.rotate(.5); sh(); g.fillStyle = '#f58fb0'; rr(-24, -12, 48, 24, 5); g.fill(); ns(); g.fillStyle = '#3f6fd0'; rr(-4, -12, 28, 24, [0, 5, 5, 0]); g.fill(); g.restore(); };
    DR.pencil = () => {
        sh(); g.fillStyle = '#f2c230'; g.fillRect(216, 534, 190, 20); ns(); g.fillStyle = 'rgba(180,120,0,.5)'; g.fillRect(216, 540, 190, 2); g.fillRect(216, 546, 190, 2);
        g.fillStyle = '#ebcd9b'; g.beginPath(); g.moveTo(406, 534); g.lineTo(446, 544); g.lineTo(406, 554); g.fill();
        g.fillStyle = '#3a3a3a'; g.beginPath(); g.moveTo(446, 544); g.lineTo(436, 541); g.lineTo(436, 547); g.fill();
        g.fillStyle = '#b8bcc4'; g.fillRect(198, 534, 20, 20); g.fillStyle = '#f08aa5'; rr(184, 534, 16, 20, [7, 0, 0, 7]); g.fill();
    };
    // 自分の基地: 筆箱（道の終点）
    DR.base = () => {
        sh(); g.fillStyle = '#7d9a92'; rr(897, 456, 61, 50, 10); g.fill(); ns();
        g.fillStyle = '#6b877f'; rr(897, 456, 61, 16, [10, 10, 0, 0]); g.fill();
        g.strokeStyle = '#5a766e'; g.lineWidth = 2; rr(897, 456, 61, 50, 10); g.stroke();
        g.strokeStyle = '#e9e6e1'; g.lineWidth = 2; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(906, 472); g.lineTo(949, 472); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#d8cfbd'; rr(940, 465, 10, 14, 3); g.fill();
        g.fillStyle = '#f4efe2'; rr(907, 483, 28, 16, 3); g.fill(); g.fillStyle = '#b9ad8e'; g.fillRect(911, 488, 20, 2); g.fillRect(911, 493, 14, 2);
    };
    const OR = { book: [7, 2], mug: [1, 2], plant: [13, 2], kb: [6, 6], note: [0, 6], eraser: [12, 5], pencil: [3, 8] }, E = pts[pts.length - 1];
    ST.props.forEach(([k, x, y]) => { g.save(); g.translate((x - OR[k][0]) * T, (y - OR[k][1]) * T); DR[k](); g.restore(); });
    g.save(); g.translate((E[0] - 14) * T, (E[1] - 7) * T); DR.base(); g.restore();
    if (pts2) { const E2 = pts2[pts2.length - 1]; g.save(); g.translate((E2[0] - 14) * T, (E2[1] - 7) * T); DR.base(); g.restore(); }
}

const T = 64, C = 15, R = 9, cv = document.getElementById('cv'); let ctx = cv.getContext('2d');
const $ = id => document.getElementById(id);
const STAGES = [
    { waves: 5, pts: [[0, 1], [11, 1], [11, 4], [2, 4], [2, 7], [14, 7]], props: [['book', 7, 2], ['mug', 1, 2], ['plant', 13, 2], ['kb', 6, 6], ['note', 0, 6], ['eraser', 12, 5], ['pencil', 3, 8]] },
    { waves: 5, pts: [[0, 2], [12, 2], [12, 5], [2, 5], [2, 7], [14, 7]], props: [['book', 5, 3], ['mug', 8, 0], ['plant', 14, 0], ['kb', 6, 6], ['note', 0, 5], ['eraser', 13, 4], ['pencil', 4, 8]] },
    { waves: 6, pts: [[0, 7], [3, 7], [3, 1], [7, 1], [7, 7], [11, 7], [11, 1], [14, 1]], props: [['book', 4, 3], ['mug', 1, 3], ['plant', 9, 4], ['kb', 8, 0], ['note', 13, 5], ['eraser', 5, 6], ['pencil', 0, 8]] },
    { waves: 6, pts: [[0, 0], [13, 0], [13, 8], [1, 8], [1, 2], [10, 2], [10, 6], [4, 6]], props: [['book', 5, 3], ['mug', 3, 4], ['plant', 12, 3], ['kb', 5, 7], ['note', 7, 4], ['eraser', 8, 3], ['pencil', 3, 1]] },
    { waves: 7, pts: [[0, 4], [4, 4], [4, 1], [8, 1], [8, 7], [12, 7], [12, 3], [14, 3]], props: [['book', 5, 3], ['mug', 1, 1], ['plant', 10, 5], ['kb', 0, 6], ['note', 2, 2], ['eraser', 10, 2], ['pencil', 0, 8]] },
    { waves: 7, pts: [[0, 1], [3, 1], [3, 7], [6, 7], [6, 1], [9, 1], [9, 7], [12, 7], [12, 1], [14, 1]], props: [['book', 4, 3], ['mug', 1, 4], ['plant', 7, 4], ['kb', 0, 8], ['note', 10, 4], ['eraser', 13, 4], ['pencil', 6, 8]] },
    { waves: 8, pts: [[0, 8], [6, 8], [6, 5], [1, 5], [1, 1], [8, 1], [8, 4], [13, 4], [13, 7], [14, 7]], props: [['book', 3, 2], ['mug', 10, 1], ['plant', 12, 2], ['kb', 8, 6], ['note', 4, 6], ['eraser', 10, 5], ['pencil', 9, 8]] },
    { waves: 8, pts: [[0, 1], [13, 1], [13, 3], [1, 3], [1, 5], [13, 5], [13, 7], [1, 7]], props: [['kb', 2, 0], ['mug', 8, 0], ['plant', 14, 0], ['note', 5, 2], ['eraser', 9, 2], ['pencil', 5, 8]] },
    { waves: 9, pts: [[0, 0], [4, 0], [4, 4], [8, 4], [8, 0], [12, 0], [12, 8], [6, 8], [6, 6], [2, 6]], props: [['book', 1, 2], ['mug', 5, 2], ['plant', 10, 2], ['kb', 8, 6], ['note', 1, 8], ['eraser', 13, 2], ['pencil', 0, 4]] },
    { waves: 10, pts: [[0, 7], [2, 7], [2, 2], [5, 2], [5, 6], [8, 6], [8, 2], [11, 2], [11, 6], [13, 6], [13, 1], [14, 1]], props: [['book', 3, 4], ['mug', 0, 3], ['plant', 6, 3], ['kb', 0, 8], ['note', 9, 4], ['eraser', 12, 3], ['pencil', 3, 0]] },
    { theme: 2, waves: 10, pts: [[0, 6], [4, 6], [4, 2], [9, 2], [9, 6], [12, 6], [12, 1], [14, 1]], props: [['plate', 6, 3], ['cup', 2, 3], ['apple', 10, 3], ['bread', 1, 8], ['fork', 13, 4]] }];
const SZ = { plate: [2, 2], cup: [1, 1], apple: [1, 1], bread: [2, 1], fork: [1, 1], book: [2, 2], mug: [1, 1], plant: [1, 1], kb: [3, 1], note: [1, 1], eraser: [1, 1], pencil: [4, 1] };
let pts, pts2, wp, wp2, pathT, roadT, propT, ST, WAVES = 5, STAGE = '1-1', cur = 1, cleared = 0, nx = false;
const stLbl = n => n <= 10 ? '1-' + n : '2-' + (n - 10);
const DUEL_ST = { waves: 10, pts: [[0, 1], [13, 1], [13, 3], [2, 3]], pts2: [[14, 7], [1, 7], [1, 5], [12, 5]], props: [['mug', 7, 2], ['plant', 7, 6], ['note', 0, 4]] };
function setStage(n, du) {
    ST = du ? DUEL_ST : STAGES[n - 1]; pts = ST.pts; pts2 = ST.pts2 || null;
    wp = [[-.6, pts[0][1]], ...pts.slice(1)].map(([x, y]) => ({ x: x * T + T / 2, y: y * T + T / 2 }));
    pathT = new Set();
    wp2 = pts2 ? [[15.6, pts2[0][1]], ...pts2.slice(1)].map(([x, y]) => ({ x: x * T + T / 2, y: y * T + T / 2 })) : null;
    for (const pp of (pts2 ? [pts, pts2] : [pts])) for (let i = 0; i < pp.length - 1; i++) {
        let [a, b] = pp[i], [c, d] = pp[i + 1];
        for (let x = Math.min(a, c); x <= Math.max(a, c); x++)for (let y = Math.min(b, d); y <= Math.max(b, d); y++)pathT.add(x + ',' + y);
    }
    roadT = new Set(pathT); // 道だけ（小道具は含めない）
    const props = ST.props.map(([k, x, y]) => [k, x, y, ...SZ[k]]);
    props.forEach(([k, x, y, w, h]) => { for (let i = 0; i < w; i++)for (let j = 0; j < h; j++)pathT.add((x + i) + ',' + (y + j)); });
    propT = new Set([...pathT].filter(k => !roadT.has(k))); propT.add(pts[pts.length - 1].join()); if (pts2) propT.add(pts2[pts2.length - 1].join()); cur = n; WAVES = ST.waves; STAGE = du ? '対戦' : stLbl(n);
} setStage(1); // 小道具と基地のマスには2×2を重ねられない

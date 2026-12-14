// ---------- Helpers ----------
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("neon-" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("neon-" + k, JSON.stringify(v)); } catch { /* storage blocked: the game still works, just without saving */ } },
};
const setOn = (box, attr, val) => [...box.children].forEach(b => b.classList.toggle("on", b.dataset[attr] === val));
const pick = a => a[Math.floor(Math.random() * a.length)];

// =====================================================
//  TIC TAC TOE
// =====================================================
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
let mode = store.get("mode", "cpu"), level = store.get("level", "hard");
let sc = store.get("sc-" + mode, { X: 0, O: 0, D: 0 });
let board, turn, starter = "X", over, busy, winLine = [];

const lineWinner = b => { for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return { p: b[a], l: [a, c, d] }; return null; };
function minimax(b, isO, d) {
  const w = lineWinner(b);
  if (w) return w.p === "O" ? 10 - d : d - 10;
  if (b.every(Boolean)) return 0;
  let best = isO ? -99 : 99;
  b.forEach((v, i) => {
    if (v) return;
    b[i] = isO ? "O" : "X";
    const s = minimax(b, !isO, d + 1);
    b[i] = null;
    best = isO ? Math.max(best, s) : Math.min(best, s);
  });
  return best;
}
function cpuPick() {
  const free = board.map((v, i) => (v ? -1 : i)).filter(i => i >= 0);
  if (level === "easy") return pick(free);
  let best = -99, move = free[0];
  for (const i of free) { board[i] = "O"; const s = minimax(board, false, 1); board[i] = null; if (s > best) { best = s; move = i; } }
  return move;
}
function newRound() {
  board = Array(9).fill(null); over = false; busy = false; winLine = []; turn = starter;
  drawTTT(); maybeCpu();
}
function maybeCpu() {
  if (mode !== "cpu" || turn !== "O" || over) return;
  busy = true; drawTTT();
  setTimeout(() => { busy = false; play(cpuPick()); }, 450);
}
function play(i) {
  if (over || busy || board[i]) return;
  board[i] = turn;
  const w = lineWinner(board);
  if (w) { over = true; winLine = w.l; sc[w.p]++; }
  else if (board.every(Boolean)) { over = true; sc.D++; }
  else turn = turn === "X" ? "O" : "X";
  if (over) store.set("sc-" + mode, sc);
  drawTTT();
  if (!over) maybeCpu();
}
function drawTTT() {
  $("board").innerHTML = board.map((v, i) =>
    `<button class="cell ${v ? v.toLowerCase() : ""} ${winLine.includes(i) ? "win" : ""}" data-i="${i}" aria-label="Cell ${i + 1}${v ? ", " + v : ""}">${v || ""}</button>`).join("");
  $("sX").textContent = sc.X; $("sO").textContent = sc.O; $("sD").textContent = sc.D;
  $("lX").textContent = mode === "cpu" ? "You (X)" : "Player X"; $("lO").textContent = mode === "cpu" ? "CPU (O)" : "Player O";
  setOn($("tMode"), "mode", mode); setOn($("tLevel"), "lvl", level);
  $("tLevel").hidden = mode !== "cpu";
  const w = lineWinner(board);
  $("tStatus").textContent = over
    ? (!w ? "It's a draw!" : mode === "cpu" ? (w.p === "X" ? "You win! 🎉" : "Computer wins") : `${w.p} wins! 🎉`)
    : busy ? "Computer is thinking…" : mode === "cpu" ? "Your turn (X)" : `${turn}'s turn`;
}
$("board").addEventListener("click", e => { const i = e.target.dataset.i; if (i !== undefined && !(mode === "cpu" && turn === "O")) play(Number(i)); });
$("tMode").addEventListener("click", e => {
  if (!e.target.dataset.mode) return;
  mode = e.target.dataset.mode; store.set("mode", mode); sc = store.get("sc-" + mode, { X: 0, O: 0, D: 0 }); starter = "X"; newRound();
});
$("tLevel").addEventListener("click", e => { if (!e.target.dataset.lvl) return; level = e.target.dataset.lvl; store.set("level", level); starter = "X"; newRound(); });
$("tNew").addEventListener("click", () => { if (over) starter = starter === "X" ? "O" : "X"; newRound(); });
$("tReset").addEventListener("click", () => { sc = { X: 0, O: 0, D: 0 }; store.set("sc-" + mode, sc); drawTTT(); });

// =====================================================
//  WORD JUMBLE
// =====================================================
const WORDS = {
  Animals: ["elephant", "giraffe", "penguin", "dolphin", "kangaroo", "tiger", "zebra", "panther", "buffalo", "octopus"],
  Tech: ["keyboard", "browser", "internet", "battery", "pixel", "python", "server", "laptop", "network", "program"],
  Food: ["pizza", "burger", "noodles", "pancake", "biryani", "chocolate", "sandwich", "popcorn", "mango", "cheese"],
  Space: ["galaxy", "planet", "rocket", "comet", "asteroid", "meteor", "orbit", "nebula", "saturn", "eclipse"],
};
const TIME = 30;
let wCat = "All", cur = null, tiles = [], ans = [], score = 0, streak = 0, best = store.get("best", 0), locked = false, hints = 0, endAt = 0, wTick, nextT;

const scramble = w => { let a; do { a = [...w].sort(() => Math.random() - 0.5); } while (a.join("") === w); return a; };
function newWord() {
  clearTimeout(nextT); clearInterval(wTick);
  const pool = (wCat === "All" ? Object.keys(WORDS) : [wCat]).flatMap(c => WORDS[c].map(w => ({ c, w: w.toUpperCase() })));
  let p; do { p = pick(pool); } while (pool.length > 1 && cur && p.w === cur.w);
  cur = p; hints = 0; ans = []; locked = false; tiles = scramble(cur.w);
  drawWords(); $("slots").className = "slots";
  $("wStatus").textContent = `${cur.c} · ${cur.w.length} letters`;
  endAt = Date.now() + TIME * 1000; wTick = setInterval(tickWords, 200); tickWords();
}
function drawWords() {
  $("slots").innerHTML = [...cur.w].map((_, i) => `<button class="slot ${ans[i] !== undefined ? "fill" : ""}" data-s="${i}" aria-label="Letter ${i + 1}">${ans[i] !== undefined ? tiles[ans[i]] : ""}</button>`).join("");
  $("tiles").innerHTML = tiles.map((ch, i) => `<button class="tile" data-t="${i}" ${ans.includes(i) ? "disabled" : ""}>${ch}</button>`).join("");
  $("wScore").textContent = score; $("wStreak").textContent = streak; $("wBest").textContent = best;
}
function tickWords() {
  const left = Math.max(0, (endAt - Date.now()) / 1000);
  $("wBar").style.width = (left / TIME) * 100 + "%";
  $("wTimer").classList.toggle("low", left < 10);
  if (left <= 0 && !locked) timeUp();
}
function timeUp() {
  locked = true; clearInterval(wTick); streak = 0;
  ans = []; fillTo(cur.w.length); drawWords();
  $("slots").className = "slots bad"; $("wStatus").textContent = `Time's up! The word was ${cur.w}`;
  nextT = setTimeout(newWord, 2400);
}
function fillTo(n) {
  ans = [];
  for (let i = 0; i < n; i++) ans.push(tiles.findIndex((ch, idx) => ch === cur.w[i] && !ans.includes(idx)));
}
function addTile(i) {
  if (locked || ans.includes(i) || ans.length >= cur.w.length) return;
  ans.push(i); drawWords();
  if (ans.length === cur.w.length) checkWord();
}
function checkWord() {
  if (ans.map(i => tiles[i]).join("") === cur.w) {
    locked = true; clearInterval(wTick);
    const left = Math.max(0, (endAt - Date.now()) / 1000), gain = Math.max(2, 10 + Math.floor(left / 3) - 3 * hints);
    score += gain; streak++; if (score > best) { best = score; store.set("best", best); }
    drawWords(); $("slots").className = "slots ok"; $("wStatus").textContent = `Correct! +${gain} points 🔥`;
    nextT = setTimeout(newWord, 1500);
  } else {
    locked = true; streak = 0; $("slots").className = "slots bad shake"; $("wStatus").textContent = "Not quite. Try again!";
    setTimeout(() => { if (!cur) return; ans = []; locked = false; drawWords(); $("slots").className = "slots"; $("wStatus").textContent = `${cur.c} · ${cur.w.length} letters`; }, 650);
  }
}
$("tiles").addEventListener("click", e => { if (e.target.dataset.t !== undefined) addTile(Number(e.target.dataset.t)); });
$("slots").addEventListener("click", e => { if (!locked && e.target.dataset.s !== undefined && ans.length) { ans.pop(); drawWords(); } });
$("wClear").addEventListener("click", () => { if (!locked) { ans = []; drawWords(); } });
$("wShuffle").addEventListener("click", () => { if (locked) return; ans = []; tiles = scramble(cur.w); drawWords(); });
$("wSkip").addEventListener("click", () => { if (!locked) { streak = 0; newWord(); } });
$("wHint").addEventListener("click", () => {
  if (locked) return;
  let k = 0; while (ans[k] !== undefined && tiles[ans[k]] === cur.w[k]) k++;
  if (k + 1 >= cur.w.length) { $("wStatus").textContent = "No more hints for this word. You've got this!"; return; }
  fillTo(k + 1); hints++; score = Math.max(0, score - 3); drawWords();
});
$("wCats").innerHTML = ["All", ...Object.keys(WORDS)].map(c => `<button class="neon-btn" data-cat="${c}">${c}</button>`).join("");
$("wCats").addEventListener("click", e => { if (e.target.dataset.cat) { wCat = e.target.dataset.cat; setOn($("wCats"), "cat", wCat); newWord(); } });
document.addEventListener("keydown", e => {
  if ($("words").hidden || locked || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Backspace" && ans.length) { ans.pop(); drawWords(); }
  else if (/^[a-z]$/i.test(e.key)) { const i = tiles.findIndex((ch, idx) => ch === e.key.toUpperCase() && !ans.includes(idx)); if (i >= 0) addTile(i); }
});

// =====================================================
//  ROUTING
// =====================================================
function route() {
  clearInterval(wTick); clearTimeout(nextT);
  const h = location.hash;
  const v = h === "#/tictactoe" ? "ttt" : h === "#/words" ? "words" : "menu";
  ["menu", "ttt", "words"].forEach(id => ($(id).hidden = id !== v));
  $("backBtn").hidden = v === "menu";
  if (v === "ttt") { starter = "X"; newRound(); }
  if (v === "words") { setOn($("wCats"), "cat", wCat); cur = null; newWord(); }
  scrollTo(0, 0);
}
window.addEventListener("hashchange", route);
route();
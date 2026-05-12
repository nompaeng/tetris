/* ── Theme (persisted via localStorage) ────────────────────────────────── */
(function applyTheme() {
  if (localStorage.getItem('tetris-theme') === 'light')
    document.body.classList.add('light');
})();

function syncThemeBtn(isLight) {
  const btn = document.getElementById('themeBtn');
  if (btn) btn.textContent = isLight ? '🌙 DARK' : '☀ LIGHT';
}
syncThemeBtn(document.body.classList.contains('light'));

document.getElementById('themeBtn').addEventListener('click', () => {
  const isLight = document.body.classList.toggle('light');
  localStorage.setItem('tetris-theme', isLight ? 'light' : 'dark');
  syncThemeBtn(isLight);
  if (!gameOver) draw();
});

/* ── Music ──────────────────────────────────────────────────────────────── */
const music = new TetrisAudio();

document.getElementById('musicBtn').addEventListener('click', () => {
  setMuteUI(music.toggleMute());
});

function setMuteUI(muted) {
  const btn = document.getElementById('musicBtn');
  btn.classList.toggle('muted', muted);
  btn.textContent = muted ? '♪ MUTED' : '♪ MUSIC';
}

/* ── Navigation ──────────────────────────────────────────────────────────── */
document.getElementById('backBtn').addEventListener('click', goMenu);
document.getElementById('toLandingBtn').addEventListener('click', goMenu);

function goMenu() {
  music.stop();
  if (rafId) cancelAnimationFrame(rafId);
  window.location.href = 'index.html';
}

/* ── Game Constants ──────────────────────────────────────────────────────── */
const COLS = 10, ROWS = 20, BLOCK = 30;
const canvas = document.getElementById('board');
const ctx    = canvas.getContext('2d');
const nextCanvas = document.getElementById('next');
const nCtx   = nextCanvas.getContext('2d');

const PIECES = {
  I: { matrix: [[1,1,1,1]],         color: '#00d4ff' },
  O: { matrix: [[1,1],[1,1]],        color: '#ffd700' },
  T: { matrix: [[0,1,0],[1,1,1]],    color: '#c44dff' },
  S: { matrix: [[0,1,1],[1,1,0]],    color: '#4dff91' },
  Z: { matrix: [[1,1,0],[0,1,1]],    color: '#ff4d4d' },
  J: { matrix: [[1,0,0],[1,1,1]],    color: '#4d79ff' },
  L: { matrix: [[0,0,1],[1,1,1]],    color: '#ff9f4d' },
};
const PIECE_KEYS  = Object.keys(PIECES);
const LINE_SCORES = [0, 100, 300, 500, 800];

/* ── State ───────────────────────────────────────────────────────────────── */
let board, current, next, score, level, lines,
    gameOver, paused, rafId, lastDrop, dropInterval;

/* ── Board Helpers ───────────────────────────────────────────────────────── */
function newBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function randomPiece() {
  const key = PIECE_KEYS[Math.floor(Math.random() * PIECE_KEYS.length)];
  const p   = PIECES[key];
  return {
    matrix: p.matrix.map(r => [...r]),
    color:  p.color,
    x: Math.floor(COLS / 2) - Math.floor(p.matrix[0].length / 2),
    y: 0,
  };
}

function rotate(matrix) {
  const rows = matrix.length, cols = matrix[0].length;
  return Array.from({ length: cols }, (_, c) =>
    Array.from({ length: rows }, (__, r) => matrix[rows - 1 - r][c])
  );
}

function isValid(mat, ox, oy) {
  for (let r = 0; r < mat.length; r++)
    for (let c = 0; c < mat[r].length; c++) {
      if (!mat[r][c]) continue;
      const nx = ox + c, ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return false;
      if (ny >= 0 && board[ny][nx]) return false;
    }
  return true;
}

function lock() {
  const { matrix, color, x, y } = current;
  for (let r = 0; r < matrix.length; r++)
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      if (y + r < 0) { endGame(); return; }
      board[y + r][x + c] = color;
    }
  clearLines();
  current = next;
  next    = randomPiece();
  if (!isValid(current.matrix, current.x, current.y)) { endGame(); return; }
}

function clearLines() {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(c => c)) {
      board.splice(r, 1);
      board.unshift(Array(COLS).fill(null));
      cleared++;
      r++;
    }
  }
  if (!cleared) return;
  score += LINE_SCORES[cleared] * level;
  lines += cleared;
  level  = Math.floor(lines / 10) + 1;
  dropInterval = Math.max(100, 1000 - (level - 1) * 90);
  updateUI();
}

function moveDown() {
  if (isValid(current.matrix, current.x, current.y + 1)) current.y++;
  else lock();
}

function hardDrop() {
  while (isValid(current.matrix, current.x, current.y + 1)) current.y++;
  lock();
}

function ghostY() {
  let gy = current.y;
  while (isValid(current.matrix, current.x, gy + 1)) gy++;
  return gy;
}

/* ── Rendering ───────────────────────────────────────────────────────────── */
function drawBlock(c, x, y, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle   = c;
  ctx.fillRect(x * BLOCK + 1, y * BLOCK + 1, BLOCK - 2, BLOCK - 2);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x * BLOCK + 1, y * BLOCK + 1, BLOCK - 2, 4);
  ctx.globalAlpha = 1;
}

function draw() {
  const isLight  = document.body.classList.contains('light');
  const canvasBg = isLight ? '#dde1ec' : '#0d0d1a';
  const gridClr  = isLight ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.05)';

  ctx.fillStyle = canvasBg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = gridClr;
  ctx.lineWidth   = 1;
  for (let r = 0; r <= ROWS; r++) {
    ctx.beginPath(); ctx.moveTo(0, r*BLOCK); ctx.lineTo(canvas.width, r*BLOCK); ctx.stroke();
  }
  for (let c = 0; c <= COLS; c++) {
    ctx.beginPath(); ctx.moveTo(c*BLOCK, 0); ctx.lineTo(c*BLOCK, canvas.height); ctx.stroke();
  }

  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (board[r][c]) drawBlock(board[r][c], c, r);

  if (!gameOver) {
    const { matrix, color, x } = current;
    const gy = ghostY();
    for (let r = 0; r < matrix.length; r++)
      for (let c = 0; c < matrix[r].length; c++)
        if (matrix[r][c]) drawBlock(color, x + c, gy + r, 0.2);

    for (let r = 0; r < matrix.length; r++)
      for (let c = 0; c < matrix[r].length; c++)
        if (matrix[r][c]) drawBlock(color, x + c, current.y + r);
  }

  // Next piece preview
  const nb = 22;
  nCtx.fillStyle = isLight ? '#dde1ec' : '#0d0d1a';
  nCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
  const nm   = next.matrix;
  const offX = Math.floor((nextCanvas.width  / nb - nm[0].length) / 2);
  const offY = Math.floor((nextCanvas.height / nb - nm.length)    / 2);
  for (let r = 0; r < nm.length; r++)
    for (let c = 0; c < nm[r].length; c++)
      if (nm[r][c]) {
        nCtx.fillStyle = next.color;
        nCtx.fillRect((offX+c)*nb+1, (offY+r)*nb+1, nb-2, nb-2);
        nCtx.fillStyle = 'rgba(255,255,255,0.15)';
        nCtx.fillRect((offX+c)*nb+1, (offY+r)*nb+1, nb-2, 4);
      }
}

function updateUI() {
  document.getElementById('scoreVal').textContent = score;
  document.getElementById('levelVal').textContent = level;
  document.getElementById('linesVal').textContent = lines;
}

/* ── Game Loop ───────────────────────────────────────────────────────────── */
function gameLoop(ts) {
  if (!paused && !gameOver) {
    if (ts - lastDrop >= dropInterval) { moveDown(); lastDrop = ts; }
    draw();
  }
  rafId = requestAnimationFrame(gameLoop);
}

function endGame() {
  gameOver = true;
  music.stop();
  draw();
  document.getElementById('overlayScore').textContent =
    `Score: ${score}  |  Lines: ${lines}  |  Level: ${level}`;
  document.getElementById('overlay').classList.remove('hidden');
}

function startGame() {
  board    = newBoard();
  current  = randomPiece();
  next     = randomPiece();
  score    = 0; level = 1; lines = 0;
  gameOver = false; paused = false;
  dropInterval = 1000;
  lastDrop     = 0;
  updateUI();
  document.getElementById('overlay').classList.add('hidden');
  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(gameLoop);
  music.play();
}

document.getElementById('restartBtn').addEventListener('click', startGame);

/* ── Keyboard ────────────────────────────────────────────────────────────── */
document.addEventListener('keydown', e => {
  if (gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      if (isValid(current.matrix, current.x - 1, current.y)) current.x--;
      break;
    case 'ArrowRight':
      if (isValid(current.matrix, current.x + 1, current.y)) current.x++;
      break;
    case 'ArrowDown':
      moveDown();
      break;
    case 'ArrowUp': {
      const rot = rotate(current.matrix);
      if (isValid(rot, current.x, current.y)) current.matrix = rot;
      break;
    }
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
    case 'KeyP':
      paused = !paused;
      if (paused) music.pause();
      else { music.resume(); rafId = requestAnimationFrame(gameLoop); }
      break;
    case 'KeyM':
      setMuteUI(music.toggleMute());
      break;
    default: return;
  }
  draw();
});

/* ── Start on load ───────────────────────────────────────────────────────── */
startGame();

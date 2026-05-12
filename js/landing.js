/* ── Theme (persisted via localStorage) ────────────────────────────────── */
(function applyTheme() {
  if (localStorage.getItem('tetris-theme') === 'light')
    document.body.classList.add('light');
})();

function syncThemeBtn(isLight) {
  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.textContent = isLight ? '🌙' : '☀';
    btn.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
    btn.title = isLight ? 'Dark mode' : 'Light mode';
  });
}
syncThemeBtn(document.body.classList.contains('light'));

document.querySelectorAll('.theme-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const isLight = document.body.classList.toggle('light');
    localStorage.setItem('tetris-theme', isLight ? 'light' : 'dark');
    syncThemeBtn(isLight);
  });
});

/* ── Navigation ──────────────────────────────────────────────────────────── */
document.getElementById('startBtn').addEventListener('click', () => {
  window.location.href = 'game.html';
});

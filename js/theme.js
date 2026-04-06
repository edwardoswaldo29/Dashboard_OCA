/**
 * theme.js
 * ─────────────────────────────────────────────
 * Manejo de modo claro / oscuro para el Dashboard OCA
 * Persiste la preferencia en localStorage
 * ─────────────────────────────────────────────
 */

const OCA_THEME = {
  STORAGE_KEY: 'oca_theme',
  DARK: 'dark',
  LIGHT: 'light',
};

/**
 * Retorna el tema actual guardado o el preferido del sistema
 */
function getCurrentTheme() {
  const saved = localStorage.getItem(OCA_THEME.STORAGE_KEY);
  if (saved) return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? OCA_THEME.DARK
    : OCA_THEME.LIGHT;
}

/**
 * Aplica el tema al body y actualiza el ícono del toggle
 */
function applyTheme(theme) {
  const body = document.body;
  const icon = document.getElementById('theme-icon');
  const label = document.getElementById('theme-label');

  if (theme === OCA_THEME.DARK) {
    // AdminLTE dark skin
    body.classList.remove('sidebar-mini', 'layout-fixed');
    body.className = body.className
      .replace(/skin-\S+/g, '')
      .replace(/dark-mode/g, '')
      .trim();
    body.classList.add('dark-mode', 'sidebar-mini', 'layout-fixed');
    if (icon) { icon.className = 'fas fa-sun'; }
    if (label) label.textContent = 'Modo Claro';
  } else {
    body.classList.remove('dark-mode');
    body.className = body.className.replace(/skin-\S+/g, '').trim();
    body.classList.add('sidebar-mini', 'layout-fixed');
    if (icon) { icon.className = 'fas fa-moon'; }
    if (label) label.textContent = 'Modo Oscuro';
  }

  localStorage.setItem(OCA_THEME.STORAGE_KEY, theme);
}

/**
 * Alterna entre claro y oscuro
 */
function toggleTheme() {
  const current = getCurrentTheme();
  const next = current === OCA_THEME.DARK ? OCA_THEME.LIGHT : OCA_THEME.DARK;
  applyTheme(next);
}

// Aplicar tema en cuanto carga el script (evita parpadeo)
document.addEventListener('DOMContentLoaded', () => {
  applyTheme(getCurrentTheme());

  const btn = document.getElementById('theme-toggle');
  if (btn) btn.addEventListener('click', toggleTheme);
});

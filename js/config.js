/**
 * config.js
 * ─────────────────────────────────────────────
 * Configuración global del Dashboard OCA
 * Si el proyecto crece → mantener este archivo en /js/config.js
 * ─────────────────────────────────────────────
 */

const OCA_CONFIG = {
  API_BASE: 'https://oca-api-backend.onrender.com',
  APP_NAME: 'OCA Dashboard',
  VERSION: '2.0.0',
  // Moneda
  CURRENCY: 'S/',
  // Paginación por defecto
  PAGE_SIZE: 10,
};

/**
 * Obtiene el token JWT guardado en localStorage
 */
function getToken() {
  return localStorage.getItem('oca_token');
}

/**
 * Obtiene el usuario logueado
 */
function getUser() {
  const raw = localStorage.getItem('oca_user');
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
}

/**
 * Cierra sesión y redirige al login
 */
function logout() {
  localStorage.removeItem('oca_token');
  localStorage.removeItem('oca_user');
  window.location.href = 'index.html';
}

/**
 * Helper principal para fetch a la API con token
 */
async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${OCA_CONFIG.API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    logout();
    return null;
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.detail || data.message || `Error ${res.status}`);
  }

  return data;
}

/**
 * Formatea moneda peruana
 */
function formatCurrency(amount) {
  if (amount == null) return '—';
  return `${OCA_CONFIG.CURRENCY} ${parseFloat(amount).toFixed(2)}`;
}

/**
 * Formatea fecha a formato legible
 */
function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('es-PE', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}

/**
 * Badge de estado con color según valor
 */
function statusBadge(estado) {
  const map = {
    'Activo': 'success', 'activo': 'success', 'Activa': 'success', 'Aprobado': 'success', 'Convertido': 'success',
    'Inactivo': 'secondary', 'Inactiva': 'secondary', 'Rechazado': 'danger', 'Revocada': 'danger', 'Bloqueado': 'danger',
    'Pendiente': 'warning', 'En_Revision': 'info', 'En_Progreso': 'info', 'Contactado': 'info',
    'Suspendido': 'warning', 'Suspendida': 'warning', 'Abierto': 'primary', 'Nuevo': 'primary',
    'Resuelto': 'success', 'Cerrado': 'secondary', 'Eliminado': 'danger', 'Expirada': 'warning',
    'Calificado': 'purple', 'Reembolsado': 'teal',
  };
  const color = map[estado] || 'secondary';
  return `<span class="badge badge-${color}">${estado || '—'}</span>`;
}

/**
 * Muestra toast de notificación
 */
function showToast(message, type = 'success') {
  const icon = type === 'success' ? 'check-circle' : type === 'error' ? 'times-circle' : 'info-circle';
  const color = type === 'success' ? '#00c851' : type === 'error' ? '#ff4444' : '#33b5e5';
  const el = document.createElement('div');
  el.className = 'oca-toast';
  el.innerHTML = `<i class="fas fa-${icon}"></i> ${message}`;
  el.style.cssText = `
    position:fixed;bottom:24px;right:24px;z-index:9999;
    background:${color};color:#fff;padding:12px 20px;border-radius:8px;
    font-size:14px;box-shadow:0 4px 20px rgba(0,0,0,.25);
    display:flex;align-items:center;gap:8px;
    animation:slideInRight .3s ease;
  `;
  document.body.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .4s'; setTimeout(() => el.remove(), 400); }, 3500);
}

/**
 * Confirmar acción crítica
 */
function confirmAction(message) {
  return Swal.fire({
    title: '¿Estás seguro?',
    text: message,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#007bff',
    cancelButtonColor: '#6c757d',
    confirmButtonText: 'Sí, continuar',
    cancelButtonText: 'Cancelar',
  }).then(r => r.isConfirmed);
}

// Guard: si no hay token y no estamos en index.html → redirigir
(function authGuard() {
  const isLoginPage = window.location.pathname.endsWith('index.html') || window.location.pathname === '/';
  if (!isLoginPage && !getToken()) {
    window.location.href = 'index.html';
  }
})();

/**
 * sidebar.js
 * ─────────────────────────────────────────────
 * Carga dinámica del sidebar y datos del usuario
 * Se incluye en todas las páginas del dashboard
 * ─────────────────────────────────────────────
 */

document.addEventListener('DOMContentLoaded', () => {
  const user = getUser();
  if (!user) return;

  // ── Nombre y rol en el sidebar ──────────────────
  const sidebarName   = document.getElementById('sidebar-username');
  const sidebarRole   = document.getElementById('sidebar-role');
  const sidebarAvatar = document.getElementById('sidebar-avatar');
  const navbarName    = document.getElementById('navbar-username');

  if (sidebarName)   sidebarName.textContent   = user.nombre || user.email;
  if (sidebarRole)   sidebarRole.textContent   = user.rol === 'admin' ? 'Administrador' : 'Soporte';
  if (navbarName)    navbarName.textContent     = user.nombre || user.email;
  if (sidebarAvatar) {
    if (user.avatar) {
      sidebarAvatar.src = user.avatar;
    } else {
      // Genera avatar con iniciales
      const initials = (user.nombre || 'OC').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
      sidebarAvatar.src = `https://ui-avatars.com/api/?name=${initials}&background=007bff&color=fff&size=64&font-size=0.4`;
    }
  }

  // ── Botón logout ────────────────────────────────
  document.querySelectorAll('.btn-logout').forEach(btn => {
    btn.addEventListener('click', () => logout());
  });

  // ── Marcar enlace activo en sidebar ────────────
  const currentPage = window.location.pathname.split('/').pop();
  document.querySelectorAll('.nav-sidebar .nav-link').forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage) {
      link.classList.add('active');
      // Expandir menú padre si existe
      const parentMenu = link.closest('.nav-treeview')?.parentElement?.querySelector('.nav-link');
      if (parentMenu) {
        parentMenu.classList.add('active');
        link.closest('.nav-item.has-treeview')?.classList.add('menu-open');
      }
    }
  });

  // ── Cargar notificaciones sin leer (navbar badge) ──
  loadUnreadNotifications();
});

async function loadUnreadNotifications() {
  try {
    const user = getUser();
    if (!user) return;
    const data = await apiFetch(`/mis-notificaciones?usuario_id=${user.id}`);
    if (!data) return;
    const unread = data.filter(n => !n.leido).length;
    const badge = document.getElementById('notif-badge');
    if (badge) {
      badge.textContent = unread > 0 ? unread : '';
      badge.style.display = unread > 0 ? 'inline-block' : 'none';
    }
  } catch (_) {}
}

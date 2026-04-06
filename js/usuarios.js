/**
 * usuarios.js
 * ─────────────────────────────────────────────
 * Módulo de gestión de usuarios del Dashboard OCA
 * Conecta con: /admin/usuarios, /admin/usuarios/{id}/estado
 *              /admin/usuarios/{id}/rol, /admin/usuarios (POST)
 * ─────────────────────────────────────────────
 */

let usuariosData = [];
let currentUserId = null;

document.addEventListener('DOMContentLoaded', () => {
  loadUsuarios();
  bindFilters();
  bindModal();
});

// ── Cargar listado de usuarios ───────────────────────
async function loadUsuarios(filtros = {}) {
  const tbody = document.getElementById('usuarios-tbody');
  tbody.innerHTML = `<tr><td colspan="7" class="text-center"><i class="fas fa-spinner fa-spin"></i> Cargando...</td></tr>`;

  try {
    let qs = new URLSearchParams(filtros).toString();
    const data = await apiFetch(`/admin/usuarios${qs ? '?' + qs : ''}`);
    usuariosData = data || [];

    if (!usuariosData.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">No se encontraron usuarios.</td></tr>`;
      return;
    }

    tbody.innerHTML = usuariosData.map(u => `
      <tr>
        <td><code class="text-xs">${u.id.slice(0,8)}…</code></td>
        <td>
          <img src="${u.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.nombre_completo || 'U')}&background=007bff&color=fff&size=32&font-size=0.4`}"
               class="img-circle img-size-32 mr-2" alt="">
          ${u.nombre_completo || '—'}
        </td>
        <td>${u.email}</td>
        <td>${rolBadge(u.rol)}</td>
        <td>${statusBadge(u.activo ? 'Activo' : 'Inactivo')}</td>
        <td>${formatDate(u.ultimo_acceso)}</td>
        <td>
          <button class="btn btn-xs btn-info mr-1" onclick="verDetalleUsuario('${u.id}')">
            <i class="fas fa-eye"></i>
          </button>
          <button class="btn btn-xs btn-warning mr-1" onclick="openEstadoModal('${u.id}', '${u.activo ? 'activo' : 'inactivo'}')">
            <i class="fas fa-toggle-on"></i>
          </button>
          <button class="btn btn-xs btn-secondary" onclick="openRolModal('${u.id}', '${u.rol}')">
            <i class="fas fa-user-tag"></i>
          </button>
        </td>
      </tr>
    `).join('');

  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center text-danger"><i class="fas fa-exclamation-circle"></i> ${e.message}</td></tr>`;
  }
}

// ── Detalle completo de un usuario ──────────────────
async function verDetalleUsuario(id) {
  currentUserId = id;
  try {
    const data = await apiFetch(`/admin/usuarios/${id}`);
    const u = data.usuario;

    document.getElementById('det-nombre').textContent   = u.nombre_completo;
    document.getElementById('det-email').textContent    = u.email;
    document.getElementById('det-rol').innerHTML        = rolBadge(u.rol);
    document.getElementById('det-estado').innerHTML     = statusBadge(u.activo ? 'Activo' : 'Inactivo');
    document.getElementById('det-registro').textContent = formatDate(u.fecha_registro);
    document.getElementById('det-acceso').textContent   = formatDate(u.ultimo_acceso);

    // Cliente
    const cl = u.clientes;
    if (cl) {
      document.getElementById('det-telefono').textContent = cl.telefono || '—';
      document.getElementById('det-empresa').textContent  = cl.empresa  || '—';
      document.getElementById('det-ciudad').textContent   = cl.ciudad   || '—';
      document.getElementById('det-ruc').textContent      = cl.ruc      || '—';
    }

    // Compras
    document.getElementById('det-compras-count').textContent   = data.compras?.length || 0;
    document.getElementById('det-tickets-count').textContent   = data.tickets?.length || 0;
    document.getElementById('det-pagos-count').textContent     = data.pagos?.length || 0;

    $('#modal-detalle-usuario').modal('show');
  } catch (e) {
    showToast('Error al cargar usuario: ' + e.message, 'error');
  }
}

// ── Cambiar estado ───────────────────────────────────
function openEstadoModal(id, estadoActual) {
  currentUserId = id;
  document.getElementById('select-estado-usuario').value = estadoActual;
  $('#modal-estado-usuario').modal('show');
}

async function guardarEstadoUsuario() {
  const estado = document.getElementById('select-estado-usuario').value;
  try {
    await apiFetch(`/admin/usuarios/${currentUserId}/estado`, {
      method: 'POST',
      body: JSON.stringify({ estado }),
    });
    showToast(`Estado actualizado a "${estado}"`);
    $('#modal-estado-usuario').modal('hide');
    loadUsuarios();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

// ── Cambiar rol ──────────────────────────────────────
function openRolModal(id, rolActual) {
  currentUserId = id;
  document.getElementById('select-rol-usuario').value = rolActual;
  $('#modal-rol-usuario').modal('show');
}

async function guardarRolUsuario() {
  const rol = document.getElementById('select-rol-usuario').value;
  const ok = await confirmAction(`¿Cambiar rol a "${rol}"? Esto afecta los permisos del usuario.`);
  if (!ok) return;
  try {
    await apiFetch(`/admin/usuarios/${currentUserId}/rol`, {
      method: 'POST',
      body: JSON.stringify({ rol }),
    });
    showToast('Rol actualizado');
    $('#modal-rol-usuario').modal('hide');
    loadUsuarios();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

// ── Crear usuario ────────────────────────────────────
function openCrearModal() {
  document.getElementById('form-crear-usuario').reset();
  $('#modal-crear-usuario').modal('show');
}

async function guardarNuevoUsuario() {
  const nombre    = document.getElementById('new-nombre').value.trim();
  const email     = document.getElementById('new-email').value.trim();
  const password  = document.getElementById('new-password').value;
  const rol       = document.getElementById('new-rol').value;

  if (!nombre || !email || !password) {
    showToast('Completa todos los campos', 'error');
    return;
  }

  try {
    await apiFetch('/admin/usuarios', {
      method: 'POST',
      body: JSON.stringify({ nombre_completo: nombre, email, password, rol }),
    });
    showToast('Usuario creado exitosamente');
    $('#modal-crear-usuario').modal('hide');
    loadUsuarios();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

// ── Filtros ──────────────────────────────────────────
function bindFilters() {
  document.getElementById('btn-filtrar-usuarios')?.addEventListener('click', () => {
    const filtros = {};
    const rol    = document.getElementById('filtro-rol')?.value;
    const email  = document.getElementById('filtro-email')?.value?.trim();
    const activo = document.getElementById('filtro-activo')?.value;
    if (rol)    filtros.rol = rol;
    if (email)  filtros.email = email;
    if (activo !== '') filtros.activo = activo;
    loadUsuarios(filtros);
  });

  document.getElementById('btn-limpiar-usuarios')?.addEventListener('click', () => {
    document.getElementById('form-filtros-usuarios')?.reset();
    loadUsuarios();
  });
}

// ── Modal buttons ────────────────────────────────────
function bindModal() {
  document.getElementById('btn-guardar-estado')?.addEventListener('click', guardarEstadoUsuario);
  document.getElementById('btn-guardar-rol')?.addEventListener('click', guardarRolUsuario);
  document.getElementById('btn-guardar-usuario')?.addEventListener('click', guardarNuevoUsuario);
  document.getElementById('btn-abrir-crear-usuario')?.addEventListener('click', openCrearModal);
}

// ── Helpers ──────────────────────────────────────────
function rolBadge(rol) {
  const map = { admin: 'danger', soporte: 'warning', cliente: 'primary' };
  return `<span class="badge badge-${map[rol] || 'secondary'}">${rol}</span>`;
}

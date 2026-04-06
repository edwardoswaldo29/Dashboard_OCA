/**
 * software.js
 * ─────────────────────────────────────────────
 * Módulo de gestión de software del Dashboard OCA
 * Conecta con: /admin/software, /admin/software/{id}
 *              /admin/software (POST), /admin/software/{id} (POST edit)
 *              /admin/software/{id}/estado
 *              /admin/software/{id}/oferta
 * ─────────────────────────────────────────────
 */

let softwareActual = null;
let categorias = [];

document.addEventListener('DOMContentLoaded', async () => {
  await loadCategorias();
  loadSoftware();
  bindButtons();
});

// ── Cargar categorías para selects ──────────────────
async function loadCategorias() {
  try {
    categorias = await apiFetch('/admin/categorias') || [];
    const selects = document.querySelectorAll('.select-categoria');
    selects.forEach(sel => {
      sel.innerHTML = '<option value="">— Todas las categorías —</option>' +
        categorias.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');
    });
  } catch (_) {}
}

// ── Listado ──────────────────────────────────────────
async function loadSoftware(filtros = {}) {
  const tbody = document.getElementById('software-tbody');
  tbody.innerHTML = `<tr><td colspan="7" class="text-center"><i class="fas fa-spinner fa-spin"></i> Cargando...</td></tr>`;

  try {
    let qs = new URLSearchParams(filtros).toString();
    const data = await apiFetch(`/admin/software${qs ? '?' + qs : ''}`);

    if (!data?.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">No hay software registrado.</td></tr>`;
      return;
    }

    tbody.innerHTML = data.map(sw => `
      <tr>
        <td>
          ${sw.url_imagen
            ? `<img src="${sw.url_imagen}" class="img-size-32 img-thumbnail mr-2" style="object-fit:cover;" alt="">`
            : `<span class="badge badge-light"><i class="fas fa-box"></i></span>`}
          <strong>${sw.nombre_sistema}</strong>
          ${sw.es_oferta ? '<span class="badge badge-warning ml-1">OFERTA</span>' : ''}
        </td>
        <td>${sw.categorias?.nombre || '—'}</td>
        <td>${formatCurrency(sw.precio_regular)}</td>
        <td>${sw.es_oferta ? formatCurrency(sw.precio_oferta) : '—'}</td>
        <td>${statusBadge(sw.estado)}</td>
        <td><span class="badge badge-light"><i class="fas fa-download"></i> ${sw.contador_descargas || 0}</span></td>
        <td>
          <button class="btn btn-xs btn-info mr-1" onclick="verDetalleSoftware(${sw.id})">
            <i class="fas fa-eye"></i>
          </button>
          <button class="btn btn-xs btn-primary mr-1" onclick="openEditarSoftware(${sw.id})">
            <i class="fas fa-edit"></i>
          </button>
          <button class="btn btn-xs btn-warning mr-1" onclick="openOfertaModal(${sw.id}, ${sw.precio_regular})">
            <i class="fas fa-tag"></i>
          </button>
          <button class="btn btn-xs btn-${sw.estado === 'Activo' ? 'danger' : 'success'}"
                  onclick="toggleEstadoSoftware(${sw.id}, '${sw.estado}')">
            <i class="fas fa-${sw.estado === 'Activo' ? 'eye-slash' : 'eye'}"></i>
          </button>
        </td>
      </tr>
    `).join('');

  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-danger text-center">${e.message}</td></tr>`;
  }
}

// ── Ver detalle completo ─────────────────────────────
async function verDetalleSoftware(id) {
  try {
    const data = await apiFetch(`/admin/software/${id}`);
    softwareActual = data.software;

    document.getElementById('det-sw-nombre').textContent       = data.software.nombre_sistema;
    document.getElementById('det-sw-descripcion').textContent  = data.software.descripcion || '—';
    document.getElementById('det-sw-tecnologias').textContent  = data.software.tecnologias_usadas || '—';
    document.getElementById('det-sw-precio').textContent       = formatCurrency(data.software.precio_regular);
    document.getElementById('det-sw-oferta').textContent       = data.software.es_oferta ? formatCurrency(data.software.precio_oferta) : 'Sin oferta';
    document.getElementById('det-sw-estado').innerHTML         = statusBadge(data.software.estado);
    document.getElementById('det-sw-descargas').textContent    = data.software.contador_descargas || 0;
    document.getElementById('det-sw-resenas-count').textContent= data.resenas?.length || 0;
    document.getElementById('det-sw-licencias-count').textContent = data.licencias?.length || 0;

    // Detalles/características
    const detList = document.getElementById('det-sw-detalles');
    detList.innerHTML = (data.detalles || []).map(d =>
      `<li class="${d.incluido ? '' : 'text-muted text-decoration-line-through'}">
        <i class="fas fa-${d.incluido ? 'check text-success' : 'times text-danger'}"></i> ${d.caracteristica}
      </li>`
    ).join('') || '<li class="text-muted">Sin características</li>';

    // Demo / video links
    const demoLink = document.getElementById('det-sw-demo');
    const videoLink = document.getElementById('det-sw-video');
    if (demoLink) { demoLink.href = data.software.url_demo || '#'; demoLink.style.display = data.software.url_demo ? '' : 'none'; }
    if (videoLink) { videoLink.href = data.software.url_video || '#'; videoLink.style.display = data.software.url_video ? '' : 'none'; }

    $('#modal-detalle-software').modal('show');
  } catch (e) {
    showToast('Error: ' + e.message, 'error');
  }
}

// ── Crear / Editar software ──────────────────────────
function openCrearSoftware() {
  softwareActual = null;
  document.getElementById('form-software').reset();
  document.getElementById('sw-modal-titulo').textContent = 'Nuevo Software';
  document.getElementById('sw-id-hidden').value = '';
  $('#modal-software').modal('show');
}

async function openEditarSoftware(id) {
  try {
    const data = await apiFetch(`/admin/software/${id}`);
    const sw = data.software;
    softwareActual = sw;

    document.getElementById('sw-modal-titulo').textContent    = 'Editar Software';
    document.getElementById('sw-id-hidden').value             = sw.id;
    document.getElementById('sw-nombre').value                = sw.nombre_sistema;
    document.getElementById('sw-descripcion-corta').value     = sw.descripcion_corta || '';
    document.getElementById('sw-descripcion').value           = sw.descripcion || '';
    document.getElementById('sw-precio').value                = sw.precio_regular;
    document.getElementById('sw-tecnologias').value           = sw.tecnologias_usadas || '';
    document.getElementById('sw-url-imagen').value            = sw.url_imagen || '';
    document.getElementById('sw-url-demo').value              = sw.url_demo || '';
    document.getElementById('sw-url-video').value             = sw.url_video || '';
    document.getElementById('sw-categoria').value             = sw.categoria_id || '';

    $('#modal-software').modal('show');
  } catch (e) {
    showToast('Error: ' + e.message, 'error');
  }
}

async function guardarSoftware() {
  const id     = document.getElementById('sw-id-hidden').value;
  const payload = {
    nombre_sistema:    document.getElementById('sw-nombre').value.trim(),
    descripcion_corta: document.getElementById('sw-descripcion-corta').value.trim(),
    descripcion:       document.getElementById('sw-descripcion').value.trim(),
    precio_regular:    parseFloat(document.getElementById('sw-precio').value),
    tecnologias_usadas:document.getElementById('sw-tecnologias').value.trim(),
    url_imagen:        document.getElementById('sw-url-imagen').value.trim(),
    url_demo:          document.getElementById('sw-url-demo').value.trim(),
    url_video:         document.getElementById('sw-url-video').value.trim(),
    categoria_id:      parseInt(document.getElementById('sw-categoria').value) || null,
  };

  if (!payload.nombre_sistema || !payload.precio_regular) {
    showToast('Nombre y precio son obligatorios', 'error');
    return;
  }

  try {
    if (id) {
      await apiFetch(`/admin/software/${id}`, { method: 'POST', body: JSON.stringify(payload) });
      showToast('Software actualizado');
    } else {
      await apiFetch('/admin/software', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Software creado');
    }
    $('#modal-software').modal('hide');
    loadSoftware();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

// ── Toggle estado ────────────────────────────────────
async function toggleEstadoSoftware(id, estadoActual) {
  const nuevoEstado = estadoActual === 'Activo' ? 'Inactivo' : 'Activo';
  const ok = await confirmAction(`¿Cambiar estado a "${nuevoEstado}"?`);
  if (!ok) return;
  try {
    await apiFetch(`/admin/software/${id}/estado`, {
      method: 'POST',
      body: JSON.stringify({ estado: nuevoEstado }),
    });
    showToast(`Estado cambiado a ${nuevoEstado}`);
    loadSoftware();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

// ── Oferta ────────────────────────────────────────────
let ofertaSwId = null;
function openOfertaModal(id, precioRegular) {
  ofertaSwId = id;
  document.getElementById('oferta-precio-regular').textContent = formatCurrency(precioRegular);
  document.getElementById('oferta-precio').value = '';
  document.getElementById('oferta-activa').checked = true;
  $('#modal-oferta').modal('show');
}

async function guardarOferta() {
  const precio  = parseFloat(document.getElementById('oferta-precio').value);
  const activa  = document.getElementById('oferta-activa').checked;
  if (!precio || precio <= 0) { showToast('Ingresa un precio válido', 'error'); return; }
  try {
    await apiFetch(`/admin/software/${ofertaSwId}/oferta`, {
      method: 'POST',
      body: JSON.stringify({ precio_oferta: precio, es_oferta: activa }),
    });
    showToast('Oferta actualizada');
    $('#modal-oferta').modal('hide');
    loadSoftware();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

// ── Buttons binding ──────────────────────────────────
function bindButtons() {
  document.getElementById('btn-nuevo-software')?.addEventListener('click', openCrearSoftware);
  document.getElementById('btn-guardar-software')?.addEventListener('click', guardarSoftware);
  document.getElementById('btn-guardar-oferta')?.addEventListener('click', guardarOferta);

  document.getElementById('btn-filtrar-software')?.addEventListener('click', () => {
    const filtros = {};
    const cat = document.getElementById('filtro-sw-categoria')?.value;
    const est = document.getElementById('filtro-sw-estado')?.value;
    const oferta = document.getElementById('filtro-sw-oferta')?.value;
    if (cat)    filtros.categoria = cat;
    if (est)    filtros.estado = est;
    if (oferta !== '') filtros.oferta = oferta;
    loadSoftware(filtros);
  });

  document.getElementById('btn-limpiar-software')?.addEventListener('click', () => {
    document.getElementById('form-filtros-software')?.reset();
    loadSoftware();
  });
}

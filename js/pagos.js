/**
 * pagos.js
 * ─────────────────────────────────────────────
 * Módulo de gestión de pagos del Dashboard OCA
 * Conecta con: /admin/pagos, /admin/pagos/{id}
 *              /admin/pagos/{id}/revisar
 *              /admin/pagos/{id}/aprobar
 *              /admin/pagos/{id}/rechazar
 *              /admin/pagos/{id}/reembolso
 * ─────────────────────────────────────────────
 */

let pagoActual = null;
const adminId = () => getUser()?.id;

document.addEventListener('DOMContentLoaded', () => {
  loadPagos();
  bindFilters();
  bindButtons();
});

// ── Listado de pagos ─────────────────────────────────
async function loadPagos(filtros = {}) {
  const tbody = document.getElementById('pagos-tbody');
  tbody.innerHTML = `<tr><td colspan="7" class="text-center"><i class="fas fa-spinner fa-spin"></i> Cargando...</td></tr>`;

  try {
    let qs = new URLSearchParams(filtros).toString();
    const data = await apiFetch(`/admin/pagos${qs ? '?' + qs : ''}`);

    if (!data?.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">No hay pagos registrados.</td></tr>`;
      return;
    }

    tbody.innerHTML = data.map(p => `
      <tr>
        <td><strong>#${p.id}</strong></td>
        <td>${p.usuarios?.nombre_completo || '—'}<br>
            <small class="text-muted">${p.usuarios?.email || ''}</small></td>
        <td>${formatCurrency(p.monto_final)}</td>
        <td><span class="badge badge-secondary">${p.metodo_pago}</span></td>
        <td>${statusBadge(p.estado_pago)}</td>
        <td>${formatDate(p.comprobante_subido_en)}</td>
        <td>
          <button class="btn btn-xs btn-info" onclick="verDetallePago(${p.id})">
            <i class="fas fa-eye"></i> Ver
          </button>
        </td>
      </tr>
    `).join('');
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-danger text-center">${e.message}</td></tr>`;
  }
}

// ── Detalle del pago ─────────────────────────────────
async function verDetallePago(id) {
  try {
    const data = await apiFetch(`/admin/pagos/${id}`);
    pagoActual = data;

    // Cabecera
    document.getElementById('det-pago-id').textContent        = `#${data.id}`;
    document.getElementById('det-pago-cliente').textContent   = data.usuarios?.nombre_completo || '—';
    document.getElementById('det-pago-email').textContent     = data.usuarios?.email || '—';
    document.getElementById('det-pago-monto').textContent     = formatCurrency(data.monto_final);
    document.getElementById('det-pago-original').textContent  = formatCurrency(data.monto_original);
    document.getElementById('det-pago-descuento').textContent = formatCurrency(data.descuento_aplicado);
    document.getElementById('det-pago-metodo').textContent    = data.metodo_pago;
    document.getElementById('det-pago-operacion').textContent = data.numero_operacion || '—';
    document.getElementById('det-pago-telefono').textContent  = data.numero_telefono_pagador || '—';
    document.getElementById('det-pago-titular').textContent   = data.nombre_titular_cuenta || '—';
    document.getElementById('det-pago-estado').innerHTML      = statusBadge(data.estado_pago);
    document.getElementById('det-pago-fecha').textContent     = formatDate(data.comprobante_subido_en);
    document.getElementById('det-pago-notas').textContent     = data.notas_revision || '—';

    // Producto
    const servicio = data.servicios_adquiridos;
    const producto = servicio?.software_venta?.nombre_sistema
      || servicio?.planes_web?.nombre_plan || '—';
    document.getElementById('det-pago-producto').textContent  = producto;

    // Comprobante imagen
    const compImg = document.getElementById('det-pago-comprobante');
    if (data.comprobante_url) {
      compImg.src          = data.comprobante_url;
      compImg.style.display = 'block';
    } else {
      compImg.style.display = 'none';
    }

    // Botones según estado
    const estado = data.estado_pago;
    document.getElementById('btn-pago-revisar').style.display   = estado === 'Pendiente' ? '' : 'none';
    document.getElementById('btn-pago-aprobar').style.display   = ['Pendiente','En_Revision'].includes(estado) ? '' : 'none';
    document.getElementById('btn-pago-rechazar').style.display  = ['Pendiente','En_Revision'].includes(estado) ? '' : 'none';
    document.getElementById('btn-pago-reembolso').style.display = estado === 'Aprobado' ? '' : 'none';

    $('#modal-detalle-pago').modal('show');
  } catch (e) {
    showToast('Error al cargar pago: ' + e.message, 'error');
  }
}

// ── Acciones del pago ────────────────────────────────
async function accionPago(accion) {
  if (!pagoActual) return;
  const id = pagoActual.id;
  const acciones = {
    revisar:  { msg: '¿Marcar este pago como En Revisión?',  ep: `/admin/pagos/${id}/revisar`,  body: {} },
    aprobar:  { msg: '¿Aprobar este pago? Se generará la licencia y se notificará al cliente.', ep: `/admin/pagos/${id}/aprobar`, qs: `?revisado_por=${adminId()}`, body: {} },
    rechazar: { msg: null, ep: `/admin/pagos/${id}/rechazar`, qs: `?revisado_por=${adminId()}` },
    reembolso:{ msg: '¿Procesar reembolso? Se desactivará el servicio.', ep: `/admin/pagos/${id}/reembolso`, qs: `?revisado_por=${adminId()}`, body: {} },
  };

  const cfg = acciones[accion];
  if (!cfg) return;

  // Rechazo requiere motivo
  if (accion === 'rechazar') {
    const { value: motivo } = await Swal.fire({
      title: 'Motivo de rechazo',
      input: 'textarea',
      inputPlaceholder: 'Explica por qué se rechaza el pago...',
      inputAttributes: { minlength: 10 },
      showCancelButton: true,
      confirmButtonText: 'Rechazar',
      confirmButtonColor: '#dc3545',
    });
    if (!motivo) return;
    cfg.body = { motivo };
  } else {
    const ok = await confirmAction(cfg.msg);
    if (!ok) return;
  }

  try {
    const qs = cfg.qs || '';
    await apiFetch(`${cfg.ep}${qs}`, {
      method: 'POST',
      body: JSON.stringify(cfg.body || {}),
    });
    showToast('Acción ejecutada exitosamente');
    $('#modal-detalle-pago').modal('hide');
    loadPagos();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

// ── Filtros ──────────────────────────────────────────
function bindFilters() {
  document.getElementById('btn-filtrar-pagos')?.addEventListener('click', () => {
    const filtros = {};
    const estado  = document.getElementById('filtro-estado-pago')?.value;
    const metodo  = document.getElementById('filtro-metodo-pago')?.value;
    const fecha   = document.getElementById('filtro-fecha-pago')?.value;
    if (estado) filtros.estado_pago = estado;
    if (metodo) filtros.metodo_pago = metodo;
    if (fecha)  filtros.fecha       = fecha;
    loadPagos(filtros);
  });

  document.getElementById('btn-limpiar-pagos')?.addEventListener('click', () => {
    document.getElementById('form-filtros-pagos')?.reset();
    loadPagos();
  });
}

// ── Botones del modal ────────────────────────────────
function bindButtons() {
  document.getElementById('btn-pago-revisar')?.addEventListener('click',   () => accionPago('revisar'));
  document.getElementById('btn-pago-aprobar')?.addEventListener('click',   () => accionPago('aprobar'));
  document.getElementById('btn-pago-rechazar')?.addEventListener('click',  () => accionPago('rechazar'));
  document.getElementById('btn-pago-reembolso')?.addEventListener('click', () => accionPago('reembolso'));
}

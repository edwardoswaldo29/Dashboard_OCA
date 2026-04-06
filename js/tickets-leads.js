/**
 * tickets-leads.js
 * ─────────────────────────────────────────────
 * Módulo de Tickets y Leads del Dashboard OCA
 * Conecta con: /admin/tickets, /admin/tickets/{id}/asignar
 *              /admin/tickets/{id}/estado, /admin/tickets/{id}/mensaje
 *              /admin/leads, /admin/leads/{id}/estado
 * ─────────────────────────────────────────────
 */

// ══════════════════════════════════════════════
//  TICKETS
// ══════════════════════════════════════════════

let ticketActual = null;

async function loadTickets(filtros = {}) {
  const tbody = document.getElementById('tickets-tbody');
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="7" class="text-center"><i class="fas fa-spinner fa-spin"></i></td></tr>`;

  try {
    let qs = new URLSearchParams(filtros).toString();
    const data = await apiFetch(`/admin/tickets${qs ? '?' + qs : ''}`);

    if (!data?.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">No hay tickets.</td></tr>`;
      return;
    }

    tbody.innerHTML = data.map(t => `
      <tr>
        <td><strong>#${t.id}</strong></td>
        <td>${t.usuarios?.nombre_completo || '—'}</td>
        <td>${t.asunto}</td>
        <td>${prioridadBadge(t.prioridad)}</td>
        <td>${statusBadge(t.estado)}</td>
        <td>${formatDate(t.fecha_creacion)}</td>
        <td>
          <button class="btn btn-xs btn-info" onclick="verDetalleTicket(${t.id})">
            <i class="fas fa-eye"></i> Ver
          </button>
        </td>
      </tr>
    `).join('');
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-danger text-center">${e.message}</td></tr>`;
  }
}

async function verDetalleTicket(id) {
  try {
    const data = await apiFetch(`/admin/tickets/${id}`);
    ticketActual = data.ticket;

    document.getElementById('det-ticket-id').textContent      = `#${data.ticket.id}`;
    document.getElementById('det-ticket-cliente').textContent = data.ticket.usuarios?.nombre_completo || '—';
    document.getElementById('det-ticket-asunto').textContent  = data.ticket.asunto;
    document.getElementById('det-ticket-estado').innerHTML    = statusBadge(data.ticket.estado);
    document.getElementById('det-ticket-prioridad').innerHTML = prioridadBadge(data.ticket.prioridad);
    document.getElementById('det-ticket-descripcion').textContent = data.ticket.descripcion;

    // Mensajes
    const mensajesEl = document.getElementById('det-ticket-mensajes');
    mensajesEl.innerHTML = (data.mensajes || []).map(m => `
      <div class="card ${m.es_interno ? 'bg-warning-light border-warning' : ''} mb-2 p-2">
        <div class="d-flex justify-content-between">
          <strong class="text-sm">${m.usuarios?.nombre_completo || 'Sistema'}</strong>
          <small class="text-muted">${m.usuarios?.rol || ''} ${m.es_interno ? '🔒 Nota interna' : ''}</small>
        </div>
        <p class="mb-0 text-sm mt-1">${m.mensaje}</p>
      </div>
    `).join('') || '<p class="text-muted">Sin mensajes.</p>';

    $('#modal-detalle-ticket').modal('show');
  } catch (e) {
    showToast('Error: ' + e.message, 'error');
  }
}

async function asignarTicket() {
  if (!ticketActual) return;
  const agentId = document.getElementById('ticket-asignar-id')?.value?.trim();
  if (!agentId) { showToast('Ingresa el ID del agente', 'error'); return; }
  try {
    await apiFetch(`/admin/tickets/${ticketActual.id}/asignar`, {
      method: 'POST',
      body: JSON.stringify({ asignado_a: agentId }),
    });
    showToast('Ticket asignado');
    loadTickets();
  } catch (e) { showToast(e.message, 'error'); }
}

async function cambiarEstadoTicket(nuevoEstado) {
  if (!ticketActual) return;
  try {
    await apiFetch(`/admin/tickets/${ticketActual.id}/estado`, {
      method: 'POST',
      body: JSON.stringify({ estado: nuevoEstado }),
    });
    showToast(`Estado actualizado a ${nuevoEstado}`);
    $('#modal-detalle-ticket').modal('hide');
    loadTickets();
  } catch (e) { showToast(e.message, 'error'); }
}

async function responderTicket() {
  if (!ticketActual) return;
  const contenido  = document.getElementById('ticket-respuesta')?.value?.trim();
  const es_interno = document.getElementById('ticket-es-interno')?.checked;
  if (!contenido) { showToast('Escribe un mensaje', 'error'); return; }
  try {
    await apiFetch(`/admin/tickets/${ticketActual.id}/mensaje?autor_id=${getUser()?.id}`, {
      method: 'POST',
      body: JSON.stringify({ contenido, es_interno }),
    });
    showToast('Mensaje enviado');
    document.getElementById('ticket-respuesta').value = '';
    verDetalleTicket(ticketActual.id);
  } catch (e) { showToast(e.message, 'error'); }
}

function prioridadBadge(p) {
  const map = { Baja: 'success', Media: 'info', Alta: 'warning', Critica: 'danger' };
  return `<span class="badge badge-${map[p] || 'secondary'}">${p}</span>`;
}


// ══════════════════════════════════════════════
//  LEADS
// ══════════════════════════════════════════════

let leadActual = null;

async function loadLeads(filtros = {}) {
  const tbody = document.getElementById('leads-tbody');
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="6" class="text-center"><i class="fas fa-spinner fa-spin"></i></td></tr>`;

  try {
    let qs = new URLSearchParams(filtros).toString();
    const data = await apiFetch(`/admin/leads${qs ? '?' + qs : ''}`);

    if (!data?.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">No hay leads registrados.</td></tr>`;
      return;
    }

    tbody.innerHTML = data.map(l => `
      <tr>
        <td><strong>#${l.id}</strong></td>
        <td>${l.nombre}</td>
        <td>${l.email}</td>
        <td>${l.telefono || '—'}</td>
        <td>${statusBadge(l.estado)}</td>
        <td>
          <button class="btn btn-xs btn-info" onclick="verDetalleLead(${l.id})">
            <i class="fas fa-eye"></i> Ver
          </button>
        </td>
      </tr>
    `).join('');
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-danger text-center">${e.message}</td></tr>`;
  }
}

async function verDetalleLead(id) {
  try {
    const data = await apiFetch(`/admin/leads/${id}`);
    leadActual = data;

    document.getElementById('det-lead-nombre').textContent   = data.nombre;
    document.getElementById('det-lead-email').textContent    = data.email;
    document.getElementById('det-lead-telefono').textContent = data.telefono || '—';
    document.getElementById('det-lead-empresa').textContent  = data.empresa || '—';
    document.getElementById('det-lead-interes').textContent  = data.servicio_interes || '—';
    document.getElementById('det-lead-mensaje').textContent  = data.mensaje || '—';
    document.getElementById('det-lead-estado').innerHTML     = statusBadge(data.estado);
    document.getElementById('det-lead-fecha').textContent    = formatDate(data.fecha_contacto);

    document.getElementById('lead-nuevo-estado').value = data.estado;

    $('#modal-detalle-lead').modal('show');
  } catch (e) {
    showToast('Error: ' + e.message, 'error');
  }
}

async function guardarEstadoLead() {
  if (!leadActual) return;
  const estado = document.getElementById('lead-nuevo-estado').value;
  try {
    await apiFetch(`/admin/leads/${leadActual.id}/estado`, {
      method: 'POST',
      body: JSON.stringify({ estado }),
    });
    showToast('Lead actualizado');
    $('#modal-detalle-lead').modal('hide');
    loadLeads();
  } catch (e) { showToast(e.message, 'error'); }
}


// ══════════════════════════════════════════════
//  INICIALIZACIÓN SEGÚN PÁGINA
// ══════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  // Tickets page
  if (document.getElementById('tickets-tbody')) {
    loadTickets();
    document.getElementById('btn-filtrar-tickets')?.addEventListener('click', () => {
      const estado    = document.getElementById('filtro-ticket-estado')?.value;
      const prioridad = document.getElementById('filtro-ticket-prioridad')?.value;
      const filtros = {};
      if (estado)    filtros.estado    = estado;
      if (prioridad) filtros.prioridad = prioridad;
      loadTickets(filtros);
    });

    document.getElementById('btn-asignar-ticket')?.addEventListener('click', asignarTicket);
    document.getElementById('btn-ticket-progreso')?.addEventListener('click', () => cambiarEstadoTicket('En_Progreso'));
    document.getElementById('btn-ticket-resuelto')?.addEventListener('click', () => cambiarEstadoTicket('Resuelto'));
    document.getElementById('btn-ticket-cerrado')?.addEventListener('click',  () => cambiarEstadoTicket('Cerrado'));
    document.getElementById('btn-ticket-responder')?.addEventListener('click', responderTicket);
  }

  // Leads page
  if (document.getElementById('leads-tbody')) {
    loadLeads();
    document.getElementById('btn-filtrar-leads')?.addEventListener('click', () => {
      const estado = document.getElementById('filtro-lead-estado')?.value;
      loadLeads(estado ? { estado } : {});
    });
    document.getElementById('btn-guardar-lead-estado')?.addEventListener('click', guardarEstadoLead);
  }
});

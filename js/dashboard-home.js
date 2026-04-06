/**
 * dashboard-home.js
 * ─────────────────────────────────────────────
 * Página principal del dashboard: resumen y analytics
 * Conecta con: /admin/dashboard/resumen
 *              /admin/dashboard/ventas-mensuales
 *              /admin/dashboard/productos-top
 *              /admin/dashboard/ingresos-metodo-pago
 *              /admin/pagos (pendientes)
 * ─────────────────────────────────────────────
 */

document.addEventListener('DOMContentLoaded', async () => {
  await Promise.all([
    loadResumen(),
    loadVentasMensuales(),
    loadProductosTop(),
    loadIngresosPorMetodo(),
    loadPagosPendientes(),
  ]);
});

// ── Tarjetas de resumen superior ────────────────────
async function loadResumen() {
  try {
    const data = await apiFetch('/admin/dashboard/resumen');
    if (!data) return;

    setText('stat-ventas',   formatCurrency(data.ventas_totales_soles));
    setText('stat-pendientes', data.pagos_pendientes ?? 0);
    setText('stat-usuarios',   data.usuarios_registrados ?? 0);
    setText('stat-tickets',    data.tickets_abiertos ?? 0);
  } catch (e) {
    console.error('Error resumen:', e);
  }
}

// ── Gráfica de ventas mensuales (Chart.js Line) ─────
async function loadVentasMensuales() {
  try {
    const data = await apiFetch('/admin/dashboard/ventas-mensuales');
    if (!data || !data.length) return;

    const labels = data.map(d => d.mes);
    const values = data.map(d => d.total);

    const ctx = document.getElementById('chart-ventas');
    if (!ctx) return;

    new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Ingresos (S/)',
          data: values,
          borderColor: '#007bff',
          backgroundColor: 'rgba(0,123,255,0.08)',
          tension: 0.4,
          fill: true,
          pointBackgroundColor: '#007bff',
          pointRadius: 4,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { callback: v => `S/ ${v}` } }
        }
      }
    });
  } catch (e) {
    console.error('Error ventas:', e);
  }
}

// ── Gráfica de productos top (Bar) ─────────────────
async function loadProductosTop() {
  try {
    const data = await apiFetch('/admin/dashboard/productos-top');
    if (!data) return;

    // Software top
    const swCtx = document.getElementById('chart-sw-top');
    if (swCtx && data.software_top?.length) {
      new Chart(swCtx, {
        type: 'bar',
        data: {
          labels: data.software_top.map(d => truncate(d.nombre, 18)),
          datasets: [{
            label: 'Ventas',
            data: data.software_top.map(d => d.ventas),
            backgroundColor: [
              '#007bff','#28a745','#ffc107','#dc3545','#17a2b8'
            ],
            borderRadius: 6,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
        }
      });
    }

    // Planes top en lista
    const planesEl = document.getElementById('planes-top-list');
    if (planesEl && data.planes_top?.length) {
      planesEl.innerHTML = data.planes_top.map((p, i) => `
        <li class="list-group-item d-flex justify-content-between align-items-center px-0">
          <span><span class="badge badge-primary mr-2">${i+1}</span>${p.nombre}</span>
          <span class="badge badge-success badge-pill">${p.ventas} ventas</span>
        </li>
      `).join('');
    }
  } catch (e) {
    console.error('Error productos top:', e);
  }
}

// ── Gráfica ingresos por método de pago (Doughnut) ──
async function loadIngresosPorMetodo() {
  try {
    const data = await apiFetch('/admin/dashboard/ingresos-metodo-pago');
    if (!data || !data.length) return;

    const ctx = document.getElementById('chart-metodo-pago');
    if (!ctx) return;

    const colors = ['#28a745','#17a2b8','#ffc107','#007bff','#dc3545','#6f42c1'];
    new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: data.map(d => d.metodo),
        datasets: [{
          data: data.map(d => d.total),
          backgroundColor: colors.slice(0, data.length),
          borderWidth: 2,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              label: ctx => ` S/ ${ctx.parsed.toFixed(2)}`
            }
          }
        }
      }
    });
  } catch (e) {
    console.error('Error método pago:', e);
  }
}

// ── Tabla de pagos pendientes ────────────────────────
async function loadPagosPendientes() {
  try {
    const data = await apiFetch('/admin/pagos?estado_pago=Pendiente');
    if (!data) return;

    const tbody = document.getElementById('pagos-pendientes-tbody');
    if (!tbody) return;

    if (!data.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted">No hay pagos pendientes 🎉</td></tr>`;
      return;
    }

    tbody.innerHTML = data.slice(0, 8).map(p => `
      <tr>
        <td><strong>#${p.id}</strong></td>
        <td>${p.usuarios?.nombre_completo || '—'}</td>
        <td>${formatCurrency(p.monto_final)}</td>
        <td>${p.metodo_pago}</td>
        <td>
          <a href="pagos.html" class="btn btn-xs btn-warning">
            <i class="fas fa-eye"></i> Revisar
          </a>
        </td>
      </tr>
    `).join('');

  } catch (e) {
    console.error('Error pagos pendientes:', e);
  }
}

// ── Helpers ─────────────────────────────────────────
function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function truncate(str, n) {
  return str && str.length > n ? str.slice(0, n) + '…' : str;
}

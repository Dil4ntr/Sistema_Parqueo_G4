// public/vistas/reportes.js
// Reportes (Administrador y Supervisor): consume /api/reportes/* y dibuja gráficos con Chart.js.
import { esc, etiqueta, colones, fecha, hoyCR, encabezado, placaHtml, htmlError } from '../ui.js';

const AZUL = '#1b64be';
const GRIS = '#5b6570';

export async function vistaReportes(cont, ctx) {
  const hoy = hoyCR();
  const inicioMes = hoy.slice(0, 8) + '01';

  cont.innerHTML = `
    ${encabezado('Reportes', 'bi-bar-chart-line')}
    <form id="filtros" class="card card-body mb-3 row-gap-2 flex-row flex-wrap align-items-end gap-3">
      <div><label class="form-label small mb-1" for="desde">Desde</label><input type="date" class="form-control form-control-sm" id="desde" value="${inicioMes}" max="${hoy}"></div>
      <div><label class="form-label small mb-1" for="hasta">Hasta</label><input type="date" class="form-control form-control-sm" id="hasta" value="${hoy}" max="${hoy}"></div>
      <div><label class="form-label small mb-1" for="agrupar">Ingresos por</label>
        <select class="form-select form-select-sm" id="agrupar"><option value="dia">Día</option><option value="mes">Mes</option></select></div>
      <button class="btn btn-primary btn-sm" type="submit"><i class="bi bi-funnel me-1"></i>Aplicar</button>
    </form>
    <div id="errorReporte"></div>
    <div class="row g-3 mb-3" id="kpis"></div>
    <div class="row g-3">
      <div class="col-lg-8"><section class="card h-100"><div class="card-header">Ingresos por período</div><div class="card-body">
        <div class="grafico"><canvas id="gIngresos" role="img" aria-label="Gráfico de ingresos por período"></canvas></div>
        <div id="vacioIngresos" class="text-center text-body-secondary py-5 d-none">No hay pagos en el rango elegido.</div></div></section></div>
      <div class="col-lg-4"><section class="card h-100"><div class="card-header">Ingresos por método de pago</div><div class="card-body">
        <div class="grafico"><canvas id="gMetodo" role="img" aria-label="Gráfico de ingresos por método de pago"></canvas></div>
        <div class="table-responsive mt-2"><table class="table table-sm mb-0 tabla-datos"><thead><tr><th>Método</th><th class="text-end">Pagos</th><th class="text-end">Total</th><th class="text-end">%</th></tr></thead><tbody id="tMetodo"></tbody></table></div></div></section></div>
      <div class="col-lg-6"><section class="card h-100"><div class="card-header">Rendimiento por tipo de vehículo</div><div class="card-body">
        <div class="grafico grafico-corto"><canvas id="gTipo" role="img" aria-label="Gráfico de ingresos por tipo de vehículo"></canvas></div>
        <div class="table-responsive mt-2"><table class="table table-sm mb-0 tabla-datos"><thead><tr><th>Tipo</th><th class="text-end">Tickets</th><th class="text-end">Activos</th><th class="text-end">Ingresos</th><th class="text-end">Permanencia prom.</th></tr></thead><tbody id="tTipo"></tbody></table></div></div></section></div>
      <div class="col-lg-6"><section class="card h-100"><div class="card-header">Vehículos más frecuentes</div>
        <div class="table-responsive"><table class="table table-sm align-middle mb-0 tabla-datos"><thead><tr><th>Placa</th><th>Propietario</th><th>Tipo</th><th class="text-end">Visitas</th><th>Última visita</th></tr></thead><tbody id="tFrecuentes"></tbody></table></div>
        <div class="card-header border-top">Ocupación actual por tipo</div><div class="card-body" id="ocupacion"></div></section></div>
    </div>`;

  const $ = (id) => cont.querySelector('#' + id);
  const graficos = [];
  ctx.alDestruir(() => graficos.forEach((g) => g.destroy()));

  const dibujar = (id, config) => {
    const previo = graficos.findIndex((g) => g.canvas.id === id);
    if (previo >= 0) graficos.splice(previo, 1)[0].destroy();
    graficos.push(new Chart($(id), config));
  };
  const ejes = (formatoY) => ({
    x: { grid: { display: false }, ticks: { color: GRIS } },
    y: { beginAtZero: true, grid: { color: '#e3e6ea' }, ticks: { color: GRIS, callback: formatoY } }
  });
  const tooltipColones = { callbacks: { label: (i) => ` ${colones(i.parsed.y ?? i.parsed.x)}` } };

  async function cargar() {
    $('errorReporte').innerHTML = '';
    const q = new URLSearchParams({ desde: $('desde').value, hasta: $('hasta').value });
    for (const [k, v] of [...q]) if (!v) q.delete(k);
    const rango = q.toString();
    const con = (extra = '') => (rango || extra ? `?${[rango, extra].filter(Boolean).join('&')}` : '');

    const [ing, met, tipo, frec, ocu] = await Promise.all([
      ctx.api('GET', `/reportes/ingresos${con('agrupar=' + $('agrupar').value)}`),
      ctx.api('GET', `/reportes/ingresos/metodo-pago${con()}`),
      ctx.api('GET', `/reportes/por-tipo${con()}`),
      ctx.api('GET', `/reportes/vehiculos-frecuentes${con('limite=10')}`),
      ctx.api('GET', '/reportes/ocupacion')
    ]);

    const prom = ing.totalPagos ? Math.round(ing.totalIngresos / ing.totalPagos) : 0;
    const kpi = (t, v) => `<div class="col-6 col-lg-3"><div class="card dato"><div class="card-body"><div class="titulo">${esc(t)}</div><div class="valor">${v}</div></div></div></div>`;
    $('kpis').innerHTML = kpi('Ingresos del rango', esc(colones(ing.totalIngresos))) + kpi('Pagos realizados', ing.totalPagos)
      + kpi('Pago promedio', esc(colones(prom))) + kpi('Ocupación actual', `${ocu.porcentajeOcupacion}%`);

    // Ingresos por período
    const hay = ing.periodos.length > 0;
    $('vacioIngresos').classList.toggle('d-none', hay);
    $('gIngresos').parentElement.classList.toggle('d-none', !hay);
    if (hay) {
      dibujar('gIngresos', {
        type: 'bar',
        data: { labels: ing.periodos.map((p) => p.periodo), datasets: [{ label: 'Ingresos', data: ing.periodos.map((p) => p.total), backgroundColor: AZUL, borderRadius: 4, maxBarThickness: 48 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: tooltipColones }, scales: ejes((v) => colones(v)) }
      });
    }

    // Método de pago
    $('tMetodo').innerHTML = met.metodos.length
      ? met.metodos.map((m) => `<tr><td>${esc(etiqueta(m.metodoPago))}</td><td class="text-end">${m.pagos}</td><td class="text-end">${esc(colones(m.total))}</td><td class="text-end">${m.porcentaje}%</td></tr>`).join('')
      : '<tr><td colspan="4" class="text-center text-body-secondary">Sin pagos</td></tr>';
    dibujar('gMetodo', {
      type: 'bar',
      data: { labels: met.metodos.map((m) => etiqueta(m.metodoPago)), datasets: [{ label: 'Total', data: met.metodos.map((m) => m.total), backgroundColor: AZUL, borderRadius: 4, maxBarThickness: 36 }] },
      options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: tooltipColones },
        scales: { x: { beginAtZero: true, grid: { color: '#e3e6ea' }, ticks: { color: GRIS, callback: (v) => colones(v) } }, y: { grid: { display: false }, ticks: { color: GRIS } } } }
    });

    // Por tipo
    $('tTipo').innerHTML = tipo.tipos.length
      ? tipo.tipos.map((t) => `<tr><td>${esc(etiqueta(t.tipo))}</td><td class="text-end">${t.tickets}</td><td class="text-end">${t.activos}</td><td class="text-end">${esc(colones(t.ingresos))}</td><td class="text-end">${t.permanenciaPromedioHoras === null ? '—' : esc(t.permanenciaPromedioHoras + ' h')}</td></tr>`).join('')
      : '<tr><td colspan="5" class="text-center text-body-secondary">Sin tickets en el rango</td></tr>';
    dibujar('gTipo', {
      type: 'bar',
      data: { labels: tipo.tipos.map((t) => etiqueta(t.tipo)), datasets: [{ label: 'Ingresos', data: tipo.tipos.map((t) => t.ingresos), backgroundColor: AZUL, borderRadius: 4, maxBarThickness: 48 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: tooltipColones }, scales: ejes((v) => colones(v)) }
    });

    // Frecuentes
    $('tFrecuentes').innerHTML = frec.vehiculos.length
      ? frec.vehiculos.map((v) => `<tr><td>${placaHtml(v.placa)}</td><td>${esc(v.propietario)}</td><td>${esc(etiqueta(v.tipo))}</td><td class="text-end">${v.visitas}</td><td>${esc(fecha(v.ultimaVisita))}</td></tr>`).join('')
      : '<tr><td colspan="5" class="text-center text-body-secondary">Sin visitas en el rango</td></tr>';

    // Ocupación por tipo
    $('ocupacion').innerHTML = ocu.porTipo.map((t) => `
      <div class="mb-2"><div class="d-flex justify-content-between small"><span>${esc(etiqueta(t.tipo))}</span><span>${t.ocupados} de ${t.total} · ${t.porcentajeOcupacion}%</span></div>
        <div class="progress" role="progressbar" aria-label="Ocupación de ${esc(etiqueta(t.tipo))}" aria-valuenow="${t.porcentajeOcupacion}" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar" style="width:${t.porcentajeOcupacion}%"></div></div></div>`).join('');
  }

  $('filtros').addEventListener('submit', (e) => {
    e.preventDefault();
    if ($('desde').value && $('hasta').value && $('desde').value > $('hasta').value) {
      $('errorReporte').innerHTML = htmlError({ message: 'La fecha inicial no puede ser posterior a la final.' });
      return;
    }
    cargar().catch((err) => { if (!err.sesionExpirada) $('errorReporte').innerHTML = htmlError(err); });
  });

  await cargar();
}

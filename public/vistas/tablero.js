// public/vistas/tablero.js
// Resumen del día y mapa de bahías. Un clic en una bahía lleva a registrar la entrada o la salida.
import { esc, etiqueta, colones, duracion, encabezado, placaHtml } from '../ui.js';

const TIPOS = ['Automovil', 'SUV', 'Pickup', 'Motocicleta'];

export async function vistaTablero(cont, ctx) {
  cont.innerHTML = `
    ${encabezado('Tablero', 'bi-grid-3x3-gap',
      '<button type="button" class="btn btn-sm btn-outline-secondary" id="actualizar"><i class="bi bi-arrow-clockwise me-1"></i>Actualizar</button>')}
    <div id="resumen" class="row g-3 mb-4"></div>
    <section class="tablero" aria-label="Mapa de espacios"><div id="zonas"></div>
      <div class="leyenda" aria-hidden="true">
        <span><i class="bi bi-check-circle"></i>Libre</span><span><i class="bi bi-car-front-fill"></i>Ocupado</span>
      </div></section>`;

  const $ = (id) => cont.querySelector('#' + id);
  let espacios = [], activos = [];

  function tarjeta(titulo, valor, extra = '') {
    return `<div class="col-6 col-lg"><div class="card dato"><div class="card-body">
      <div class="titulo">${esc(titulo)}</div><div class="valor">${valor}</div>${extra}</div></div></div>`;
  }

  function pintarResumen(r) {
    const o = r.ocupacion;
    let html = tarjeta('Ocupación', `${o.porcentajeOcupacion}%`,
      `<div class="progress mt-2" role="progressbar" aria-label="Ocupación" aria-valuenow="${o.porcentajeOcupacion}" aria-valuemin="0" aria-valuemax="100">
         <div class="progress-bar" style="width:${o.porcentajeOcupacion}%"></div></div>
       <div class="small text-body-secondary mt-1">${o.ocupados} de ${o.total} espacios</div>`);
    html += tarjeta('Espacios libres', o.disponibles);
    html += tarjeta('Vehículos dentro', r.ticketsActivos);
    if (r.ingresosHoy) {
      html += tarjeta('Ingresos de hoy', colones(r.ingresosHoy.total), `<div class="small text-body-secondary mt-1">${r.ingresosHoy.pagos} pago${r.ingresosHoy.pagos === 1 ? '' : 's'}</div>`);
      html += tarjeta('Ingresos del mes', colones(r.ingresosMes.total), `<div class="small text-body-secondary mt-1">${r.ingresosMes.pagos} pago${r.ingresosMes.pagos === 1 ? '' : 's'}</div>`);
    }
    $('resumen').innerHTML = html;
  }

  function pintarBahias() {
    const ticketDe = Object.fromEntries(activos.map((t) => [t.idEspacio, t]));
    const ahora = Date.now();
    $('zonas').innerHTML = TIPOS.map((tipo) => {
      const lista = espacios.filter((e) => e.tipo === tipo).sort((a, b) => a.numero.localeCompare(b.numero));
      if (!lista.length) return '';
      const ocupados = lista.filter((e) => e.estado === 'Ocupado').length;
      const bahias = lista.map((e) => {
        const t = ticketDe[e._id];
        if (e.estado === 'Ocupado' && t) {
          const tiempo = duracion(ahora - new Date(t.fechaEntrada));
          return `<button type="button" class="bahia bahia-ocupada" data-espacio="${e._id}" data-placa="${esc(t.vehiculo.placa)}"
                    aria-label="Espacio ${esc(e.numero)}, ocupado por ${esc(t.vehiculo.placa)} desde hace ${esc(tiempo)}. Registrar salida">
                    <span class="bahia-numero">${esc(e.numero)}</span><i class="bi bi-car-front-fill bahia-icono" aria-hidden="true"></i>
                    <span class="bahia-pie">${placaHtml(t.vehiculo.placa)}<small>${esc(tiempo)}</small></span></button>`;
        }
        return `<button type="button" class="bahia bahia-libre" data-espacio="${e._id}"
                  aria-label="Espacio ${esc(e.numero)}, libre. Registrar entrada">
                  <span class="bahia-numero">${esc(e.numero)}</span><i class="bi bi-check-circle bahia-icono" aria-hidden="true"></i>
                  <span class="bahia-pie">Libre</span></button>`;
      }).join('');
      return `<div class="zona"><div class="zona-cabecera"><strong>${esc(etiqueta(tipo))}</strong>
                <span>${ocupados} de ${lista.length} ocupados</span></div><div class="bahias">${bahias}</div></div>`;
    }).join('');
  }

  async function cargar() {
    const [resumen, esp, tickets] = await Promise.all([
      ctx.api('GET', '/reportes/resumen'),
      ctx.api('GET', '/espacios'),
      ctx.api('GET', '/entradas-salidas?estado=Activo')
    ]);
    espacios = esp;
    activos = tickets;
    pintarResumen(resumen);
    pintarBahias();
  }

  // Clic en una bahía: ocupada => registrar salida de esa placa; libre => registrar entrada en ese espacio
  $('zonas').addEventListener('click', (e) => {
    const bahia = e.target.closest('.bahia');
    if (!bahia) return;
    if (bahia.dataset.placa) ctx.navegar('operacion', { salida: bahia.dataset.placa });
    else ctx.navegar('operacion', { entrada: { idEspacio: Number(bahia.dataset.espacio) } });
  });
  $('actualizar').addEventListener('click', () => cargar().catch(ctx.errorToast));

  await cargar();

  // Se refresca solo cada 30 segundos mientras esta vista esté abierta
  const temporizador = setInterval(() => cargar().catch(() => {}), 30000);
  ctx.alDestruir(() => clearInterval(temporizador));
}

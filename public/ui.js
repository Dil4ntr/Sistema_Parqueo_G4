// Funciones de apoyo compartidas por todas las vistas: formato, mensajes, ventanas y comprobante.
// Evita que un texto de la base de datos se interprete como HTML (protección contra XSS).
export const esc = (valor) =>
  String(valor ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// La base guarda los valores sin tilde; aquí se muestran como se escriben normalmente.
const ETIQUETAS = { Automovil: 'Automóvil', 'SINPE Movil': 'SINPE Móvil' };
export const etiqueta = (valor) => ETIQUETAS[valor] ?? valor;

export const colones = (n) => (n === null || n === undefined ? '—' : '₡' + Number(n).toLocaleString('es-CR'));

export const fecha = (valor) =>
  valor
    ? new Date(valor).toLocaleString('es-CR', { timeZone: 'America/Costa_Rica', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';

// Fecha de hoy (AAAA-MM-DD) en Costa Rica, que siempre está en UTC-6
export const hoyCR = () => new Date(Date.now() - 6 * 3600e3).toISOString().slice(0, 10);

export function duracion(ms) {
  const min = Math.max(0, Math.floor(ms / 60000));
  const d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
  if (d) return `${d} d ${h} h`;
  if (h) return `${h} h ${m} min`;
  return `${m} min`;
}

const COLORES = {
  Disponible: 'success', Ocupado: 'danger', Activo: 'warning', Finalizado: 'secondary', Pagado: 'success',
  Pendiente: 'warning', Inactivo: 'secondary', Administrador: 'dark', Supervisor: 'primary', Encargado: 'info', Cajero: 'secondary'
};
export const badge = (valor, color) => `<span class="badge text-bg-${color ?? COLORES[valor] ?? 'light'}">${esc(etiqueta(valor))}</span>`;
export const placaHtml = (placa) => `<span class="placa">${esc(placa)}</span>`;

export const encabezado = (titulo, icono, acciones = '') =>
  `<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
     <h1 class="h3 mb-0"><i class="bi ${icono} me-2 text-primary" aria-hidden="true"></i>${esc(titulo)}</h1>
     <div class="d-flex gap-2">${acciones}</div>
   </div>`;

export const spinner = () =>
  `<div class="text-center py-5 text-body-secondary"><div class="spinner-border" role="status"><span class="visually-hidden">Cargando…</span></div></div>`;

// Errores del API: el mensaje principal y, si vienen, la lista de campos inválidos
export function htmlError(err) {
  const detalles = err.detalles && err.detalles.length
    ? `<ul class="mb-0 mt-2">${err.detalles.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : '';
  return `<div class="alert alert-danger" role="alert"><strong>${esc(err.message)}</strong>${detalles}</div>`;
}

// Mensajes emergentes 
export function toast(mensaje, tipo = 'success') {
  const iconos = { success: 'bi-check-circle-fill', danger: 'bi-exclamation-octagon-fill', warning: 'bi-exclamation-triangle-fill', info: 'bi-info-circle-fill' };
  const el = document.createElement('div');
  el.className = `toast align-items-center text-bg-${tipo} border-0`;
  el.setAttribute('role', tipo === 'danger' ? 'alert' : 'status');
  el.innerHTML = `<div class="d-flex"><div class="toast-body"><i class="bi ${iconos[tipo]} me-2" aria-hidden="true"></i>${esc(mensaje)}</div>
    <button type="button" class="btn-close ${tipo === 'warning' ? '' : 'btn-close-white'} me-2 m-auto" data-bs-dismiss="toast" aria-label="Cerrar"></button></div>`;
  document.getElementById('toasts').append(el);
  const t = new bootstrap.Toast(el, { delay: tipo === 'danger' ? 7000 : 4000 });
  el.addEventListener('hidden.bs.toast', () => el.remove());
  t.show();
}

// Ventanas modales 
export function modal({ titulo, cuerpo = '', pie = '', tamano = '' }) {
  const el = document.createElement('div');
  el.className = 'modal fade';
  el.tabIndex = -1;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="modal-dialog modal-dialog-scrollable ${tamano}"><div class="modal-content">
      <div class="modal-header"><h2 class="modal-title fs-5">${esc(titulo)}</h2>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button></div>
      <div class="modal-body">${cuerpo}</div>
      ${pie ? `<div class="modal-footer">${pie}</div>` : ''}
    </div></div>`;
  document.getElementById('modales').append(el);
  const instancia = new bootstrap.Modal(el);
  el.addEventListener('hidden.bs.modal', () => { instancia.dispose(); el.remove(); });
  instancia.show();
  return { el, cuerpo: el.querySelector('.modal-body'), cerrar: () => instancia.hide() };
}

// Pregunta Sí/No y devuelve una promesa con true o false
export function confirmar({ titulo, mensaje, textoBoton = 'Confirmar', peligro = false }) {
  return new Promise((resolver) => {
    let respuesta = false;
    const m = modal({
      titulo,
      cuerpo: `<p class="mb-0">${esc(mensaje)}</p>`,
      pie: `<button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
            <button type="button" class="btn ${peligro ? 'btn-danger' : 'btn-primary'}" data-ok>${esc(textoBoton)}</button>`
    });
    m.el.querySelector('[data-ok]').addEventListener('click', () => { respuesta = true; m.cerrar(); });
    m.el.addEventListener('hidden.bs.modal', () => resolver(respuesta));
  });
}

// Comprobantes 
export function htmlComprobanteSalida(c) {
  return `<div class="comprobante">
    <h3>Sistema de Parqueo</h3><p class="centro">Comprobante de salida</p><hr>
    <dl>
      <dt>Ticket</dt><dd>#${esc(c.idTicket)}</dd>
      <dt>Placa</dt><dd>${esc(c.placa)}</dd>
      <dt>Tipo</dt><dd>${esc(etiqueta(c.tipo))}</dd>
      <dt>Espacio</dt><dd>${esc(c.espacio ?? '—')}</dd>
      <dt>Entrada</dt><dd>${esc(fecha(c.fechaEntrada))}</dd>
      <dt>Salida</dt><dd>${esc(fecha(c.fechaSalida))}</dd>
      <dt>Horas cobradas</dt><dd>${esc(c.horas)}</dd>
      <dt>Tarifa por hora</dt><dd>${esc(colones(c.precioHora))}</dd>
      <dt>Método de pago</dt><dd>${esc(etiqueta(c.metodoPago))}</dd>
    </dl><hr>
    <p class="total"><span>Total</span><span>${esc(colones(c.monto))}</span></p></div>`;
}

export function htmlTicketEntrada(t) {
  return `<div class="comprobante">
    <h3>Sistema de Parqueo</h3><p class="centro">Ticket de entrada</p><hr>
    <dl>
      <dt>Ticket</dt><dd>#${esc(t._id)}</dd>
      <dt>Placa</dt><dd>${esc(t.vehiculo?.placa)}</dd>
      <dt>Tipo</dt><dd>${esc(etiqueta(t.vehiculo?.tipo))}</dd>
      <dt>Espacio</dt><dd>${esc(t.espacio?.numero)}</dd>
      <dt>Entrada</dt><dd>${esc(fecha(t.fechaEntrada))}</dd>
    </dl></div>`;
}

const ESTILO_IMPRESION = `body{font-family:ui-monospace,Consolas,monospace;font-size:13px;margin:12px;color:#000}
.comprobante{max-width:300px;margin:auto}h3{font-size:15px;text-align:center;margin:0}.centro{text-align:center;margin:0 0 6px}
hr{border:0;border-top:2px dashed #555;margin:8px 0}dl{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;margin:0}
dd{margin:0;text-align:right}.total{display:flex;justify-content:space-between;font-size:16px;font-weight:700;margin:0}`;

// Imprime un comprobante usando un iframe oculto (así no depende de ventanas emergentes)
export function imprimir(titulo, cuerpoHtml) {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.append(iframe);
  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title><style>${ESTILO_IMPRESION}</style></head><body>${cuerpoHtml}</body></html>`);
  doc.close();
  setTimeout(() => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(() => iframe.remove(), 1500);
  }, 150);
}

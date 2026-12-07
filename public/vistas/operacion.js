// public/vistas/operacion.js
// Registro de entrada y de salida (con cálculo del cobro) y la lista de vehículos que están dentro.
import {
  esc, etiqueta, colones, fecha, duracion, badge, placaHtml, encabezado, toast, confirmar, modal,
  htmlError, imprimir, htmlComprobanteSalida, htmlTicketEntrada
} from '../ui.js';

const METODOS = ['Efectivo', 'Tarjeta', 'SINPE Movil'];
const normalizar = (texto) => String(texto).replace(/[-\s]/g, '').toUpperCase();

export async function vistaOperacion(cont, ctx, params = {}) {
  const esGestion = ctx.puede(ctx.ROLES.GESTION);
  const esAdmin = ctx.puede(ctx.ROLES.ADMIN);

  let vehiculos = [], espacios = [], activos = [];
  let cobro = null;                                       // resultado del último cálculo de cobro
  let fechaManualISO = null;                              // fecha de salida indicada a mano (solo Admin/Supervisor)
  let espacioPreferido = params.entrada?.idEspacio ?? null; // viene del clic en una bahía libre del tablero

  const TEXTO_CALCULAR = '<i class="bi bi-calculator me-1"></i>Calcular cobro';

  cont.innerHTML = `
    ${encabezado('Entrada y salida', 'bi-arrow-left-right')}
    <div class="row g-3">
      <div class="col-lg-6"><section class="card h-100">
        <div class="card-header"><i class="bi bi-box-arrow-in-right text-success me-2" aria-hidden="true"></i>Registrar entrada</div>
        <div class="card-body">
          <form id="formEntrada" novalidate>
            <div id="errorEntrada"></div>
            <label class="form-label" for="placaEntrada">Placa</label>
            <input class="form-control form-control-lg placa-input" id="placaEntrada" list="placasEntrada" maxlength="10" autocomplete="off" spellcheck="false" required>
            <datalist id="placasEntrada"></datalist>
            <div class="form-text" id="infoVehiculo" aria-live="polite"></div>
            <label class="form-label mt-3" for="espacioEntrada">Espacio</label>
            <select class="form-select" id="espacioEntrada"></select>
            <button class="btn btn-success mt-3" type="submit" id="botonEntrada"><i class="bi bi-box-arrow-in-right me-1"></i>Registrar entrada</button>
          </form>
          <div id="resultadoEntrada" class="mt-3"></div>
        </div>
      </section></div>

      <div class="col-lg-6"><section class="card h-100">
        <div class="card-header"><i class="bi bi-box-arrow-right text-danger me-2" aria-hidden="true"></i>Registrar salida y cobrar</div>
        <div class="card-body">
          <form id="formSalida" novalidate>
            <div id="errorSalida"></div>
            <label class="form-label" for="placaSalida">Placa</label>
            <input class="form-control form-control-lg placa-input" id="placaSalida" list="placasSalida" maxlength="10" autocomplete="off" spellcheck="false" required>
            <datalist id="placasSalida"></datalist>
            ${esGestion ? `<details class="mt-2"><summary class="small text-body-secondary">Corrección: indicar la fecha y hora de salida</summary>
              <input class="form-control mt-2" type="datetime-local" id="fechaManual" aria-label="Fecha y hora de salida">
              <div class="form-text">Úsela para tickets que no se cerraron a tiempo. Debe ser posterior a la entrada y no futura.</div></details>` : ''}
            <div id="panelCobro" class="mt-3"></div>
            <div id="zonaCobrar" class="d-none mt-3">
              <label class="form-label" for="metodoPago">Método de pago</label>
              <select class="form-select" id="metodoPago" required>
                <option value="">Seleccione…</option>
                ${METODOS.map((m) => `<option value="${esc(m)}">${esc(etiqueta(m))}</option>`).join('')}
              </select>
            </div>
            <button class="btn btn-primary mt-3" type="submit" id="botonSalida">${TEXTO_CALCULAR}</button>
          </form>
        </div>
      </section></div>
    </div>

    <section class="card mt-3">
      <div class="card-header d-flex justify-content-between align-items-center">
        <span><i class="bi bi-car-front me-2" aria-hidden="true"></i>Vehículos dentro del parqueo</span>
        <span class="small text-body-secondary fw-normal" id="contadorActivos"></span>
      </div>
      <div class="table-responsive"><table class="table table-hover align-middle mb-0 tabla-datos">
        <thead><tr><th>Ticket</th><th>Placa</th><th>Tipo</th><th>Espacio</th><th>Entrada</th><th>Tiempo</th><th class="text-end">Acciones</th></tr></thead>
        <tbody id="filasActivos"></tbody></table></div>
    </section>`;

  const $ = (id) => cont.querySelector('#' + id);
  const vehiculoDe = (placa) => vehiculos.find((v) => v.placa === normalizar(placa));
  const estaDentro = (idVehiculo) => activos.some((t) => t.idVehiculo === idVehiculo);

  // ---------------------------------------------------------------- Entrada
  function actualizarEntrada() {
    const texto = $('placaEntrada').value.trim();
    const v = texto ? vehiculoDe(texto) : null;
    const info = $('infoVehiculo'), select = $('espacioEntrada'), boton = $('botonEntrada');
    let opciones = '<option value="">Asignar automáticamente (primer espacio libre)</option>';
    let deshabilitar = false;

    if (!texto) {
      info.textContent = 'Escriba la placa de un vehículo registrado.';
    } else if (!v) {
      info.innerHTML = `La placa no está registrada. <button type="button" class="btn btn-link btn-sm p-0 align-baseline" id="registrarNuevo">Registrar el vehículo</button>`;
    } else if (estaDentro(v._id)) {
      info.innerHTML = `<span class="text-warning-emphasis"><i class="bi bi-exclamation-triangle me-1"></i>Este vehículo ya está dentro del parqueo.</span>`;
      deshabilitar = true;
    } else {
      info.textContent = `${v.marca} ${v.modelo}, ${v.color}. Propietario: ${v.propietario}. Tipo: ${etiqueta(v.tipo)}.`;
      const libres = espacios.filter((e) => e.estado === 'Disponible' && e.tipo === v.tipo);
      if (!libres.length) {
        info.innerHTML = `<span class="text-danger"><i class="bi bi-x-circle me-1"></i>No hay espacios disponibles para ${esc(etiqueta(v.tipo))}.</span>`;
        deshabilitar = true;
      }
      opciones += libres.map((e) => `<option value="${e._id}" ${e._id === espacioPreferido ? 'selected' : ''}>${esc(e.numero)}</option>`).join('');
    }
    select.innerHTML = opciones;
    boton.disabled = deshabilitar;
  }

  $('placaEntrada').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase(); actualizarEntrada(); });
  $('espacioEntrada').addEventListener('change', (e) => { espacioPreferido = e.target.value ? Number(e.target.value) : null; });
  $('infoVehiculo').addEventListener('click', (e) => {
    if (e.target.id === 'registrarNuevo') ctx.navegar('vehiculos', { crear: { placa: normalizar($('placaEntrada').value) } });
  });

  $('formEntrada').addEventListener('submit', async (e) => {
    e.preventDefault();
    const placa = normalizar($('placaEntrada').value);
    $('errorEntrada').innerHTML = '';
    if (!placa) { $('errorEntrada').innerHTML = htmlError({ message: 'Escriba la placa del vehículo.' }); $('placaEntrada').focus(); return; }

    const cuerpo = { placa };
    if ($('espacioEntrada').value) cuerpo.idEspacio = Number($('espacioEntrada').value);
    $('botonEntrada').disabled = true;
    try {
      const r = await ctx.api('POST', '/entradas-salidas/entrada', cuerpo);
      const t = r.ticket;
      $('resultadoEntrada').innerHTML = `
        <div class="alert alert-success mb-0" role="status">
          <div class="fw-semibold mb-1"><i class="bi bi-check-circle-fill me-1"></i>Entrada registrada</div>
          Ticket <strong>#${esc(t._id)}</strong> · ${placaHtml(t.vehiculo.placa)} · Espacio <strong>${esc(t.espacio.numero)}</strong><br>
          <span class="small">${esc(fecha(t.fechaEntrada))}</span>
          <div class="mt-2"><button type="button" class="btn btn-sm btn-outline-success" id="imprimirEntrada"><i class="bi bi-printer me-1"></i>Imprimir ticket</button></div>
        </div>`;
      $('imprimirEntrada').addEventListener('click', () => imprimir('Ticket de entrada', htmlTicketEntrada(t)));
      toast(`Entrada registrada en el espacio ${t.espacio.numero}`);
      $('placaEntrada').value = '';
      espacioPreferido = null;
      await cargar();
    } catch (err) {
      if (!err.sesionExpirada) $('errorEntrada').innerHTML = htmlError(err);
      actualizarEntrada();
    }
  });

  // ---------------------------------------------------------------- Salida
  function reiniciarCobro() {
    cobro = null;
    $('panelCobro').innerHTML = '';
    $('zonaCobrar').classList.add('d-none');
    $('botonSalida').className = 'btn btn-primary mt-3';
    $('botonSalida').innerHTML = TEXTO_CALCULAR;
  }

  async function calcular() {
    const placa = normalizar($('placaSalida').value);
    $('errorSalida').innerHTML = '';
    if (!placa) { $('errorSalida').innerHTML = htmlError({ message: 'Escriba la placa del vehículo.' }); $('placaSalida').focus(); return; }

    fechaManualISO = null;
    const manual = $('fechaManual')?.value;
    if (manual) fechaManualISO = new Date(manual).toISOString();

    const consulta = fechaManualISO ? `?fechaSalida=${encodeURIComponent(fechaManualISO)}` : '';
    $('botonSalida').disabled = true;
    try {
      cobro = await ctx.api('GET', `/entradas-salidas/cobro/${encodeURIComponent(placa)}${consulta}`);
      const ms = new Date(cobro.fechaCalculo) - new Date(cobro.fechaEntrada);
      $('panelCobro').innerHTML = `
        <div class="border rounded p-3 bg-body-tertiary">
          <div class="d-flex justify-content-between align-items-start mb-2">
            <div>${placaHtml(cobro.placa)} <span class="ms-1">${esc(etiqueta(cobro.tipo))}</span></div>
            <span class="small text-body-secondary">Espacio ${esc(cobro.espacio ?? '—')}</span>
          </div>
          <dl class="row small mb-2">
            <dt class="col-6 fw-normal text-body-secondary">Entrada</dt><dd class="col-6 text-end mb-1">${esc(fecha(cobro.fechaEntrada))}</dd>
            <dt class="col-6 fw-normal text-body-secondary">${fechaManualISO ? 'Salida indicada' : 'Salida (ahora)'}</dt><dd class="col-6 text-end mb-1">${esc(fecha(cobro.fechaCalculo))}</dd>
            <dt class="col-6 fw-normal text-body-secondary">Tiempo</dt><dd class="col-6 text-end mb-1">${esc(duracion(ms))}</dd>
            <dt class="col-6 fw-normal text-body-secondary">Horas a cobrar</dt><dd class="col-6 text-end mb-1">${esc(cobro.horas)} × ${esc(colones(cobro.precioHora))}</dd>
          </dl>
          <div class="d-flex justify-content-between align-items-baseline border-top pt-2">
            <span class="fw-semibold">Total a pagar</span><span class="fs-3 fw-bold" id="totalCobro">${esc(colones(cobro.monto))}</span>
          </div>
          <div class="form-text">Se cobra por hora o fracción. El monto final se confirma al registrar la salida.</div>
        </div>`;
      $('zonaCobrar').classList.remove('d-none');
      $('botonSalida').className = 'btn btn-danger mt-3';
      $('botonSalida').innerHTML = `<i class="bi bi-cash-coin me-1"></i>Cobrar ${esc(colones(cobro.monto))} y registrar salida`;
      $('metodoPago').focus();
    } catch (err) {
      reiniciarCobro();
      if (!err.sesionExpirada) $('errorSalida').innerHTML = htmlError(err);
    } finally {
      $('botonSalida').disabled = false;
    }
  }

  async function cobrar() {
    if (!$('metodoPago').value) {
      $('errorSalida').innerHTML = htmlError({ message: 'Seleccione el método de pago.' });
      $('metodoPago').focus();
      return;
    }
    $('errorSalida').innerHTML = '';
    const cuerpo = { placa: cobro.placa, metodoPago: $('metodoPago').value };
    if (fechaManualISO) cuerpo.fechaSalida = fechaManualISO;
    $('botonSalida').disabled = true;
    try {
      const r = await ctx.api('POST', '/entradas-salidas/salida', cuerpo);
      const c = r.comprobante;
      const m = modal({
        titulo: 'Salida registrada',
        cuerpo: htmlComprobanteSalida(c),
        pie: `<button type="button" class="btn btn-outline-primary" id="imprimirSalida"><i class="bi bi-printer me-1"></i>Imprimir</button>
              <button type="button" class="btn btn-primary" data-bs-dismiss="modal">Listo</button>`
      });
      m.el.querySelector('#imprimirSalida').addEventListener('click', () => imprimir('Comprobante de salida', htmlComprobanteSalida(c)));
      toast(`Salida registrada. Total cobrado: ${colones(c.monto)}`);
      $('placaSalida').value = '';
      if ($('fechaManual')) $('fechaManual').value = '';
      reiniciarCobro();
      await cargar();
    } catch (err) {
      if (!err.sesionExpirada) $('errorSalida').innerHTML = htmlError(err);
    } finally {
      $('botonSalida').disabled = false;
    }
  }

  $('formSalida').addEventListener('submit', (e) => { e.preventDefault(); if (cobro) cobrar(); else calcular(); });
  $('placaSalida').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase(); reiniciarCobro(); });
  $('fechaManual')?.addEventListener('input', reiniciarCobro);

  function prepararSalida(placa) {
    $('placaSalida').value = placa;
    reiniciarCobro();
    $('formSalida').scrollIntoView({ block: 'center' });
    return calcular();
  }

  // ---------------------------------------------------------------- Vehículos dentro
  function pintarActivos() {
    const ahora = Date.now();
    $('contadorActivos').textContent = `${activos.length} vehículo${activos.length === 1 ? '' : 's'}`;
    $('filasActivos').innerHTML = activos.length
      ? activos.map((t) => `<tr>
          <td>#${esc(t._id)}</td><td>${placaHtml(t.vehiculo.placa)}</td><td>${esc(etiqueta(t.vehiculo.tipo))}</td>
          <td>${esc(t.espacio.numero)}</td><td>${esc(fecha(t.fechaEntrada))}</td><td>${esc(duracion(ahora - new Date(t.fechaEntrada)))}</td>
          <td class="text-end text-nowrap">
            <button type="button" class="btn btn-sm btn-outline-primary" data-accion="cobrar" data-placa="${esc(t.vehiculo.placa)}"
                    title="Cobrar y registrar salida" aria-label="Cobrar la salida de ${esc(t.vehiculo.placa)}"><i class="bi bi-cash-coin"></i> Cobrar</button>
            ${esAdmin ? `<button type="button" class="btn btn-sm btn-outline-danger" data-accion="anular" data-id="${t._id}" data-placa="${esc(t.vehiculo.placa)}"
                    title="Anular el ticket" aria-label="Anular el ticket de ${esc(t.vehiculo.placa)}"><i class="bi bi-x-circle"></i></button>` : ''}
          </td></tr>`).join('')
      : `<tr><td colspan="7" class="text-center text-body-secondary py-4">No hay vehículos dentro del parqueo.</td></tr>`;
  }

  $('filasActivos').addEventListener('click', async (e) => {
    const boton = e.target.closest('button[data-accion]');
    if (!boton) return;
    if (boton.dataset.accion === 'cobrar') { prepararSalida(boton.dataset.placa); return; }
    const ok = await confirmar({
      titulo: 'Anular ticket',
      mensaje: `¿Anular el ticket de ${boton.dataset.placa}? Se libera el espacio y se elimina el pago pendiente. Úselo solo por errores de digitación.`,
      textoBoton: 'Anular ticket', peligro: true
    });
    if (!ok) return;
    try {
      await ctx.api('DELETE', `/entradas-salidas/${boton.dataset.id}`);
      toast('Ticket anulado y espacio liberado');
      await cargar();
    } catch (err) { ctx.errorToast(err); }
  });

  // ---------------------------------------------------------------- Carga de datos
  function pintarListas() {
    $('placasEntrada').innerHTML = vehiculos.filter((v) => !estaDentro(v._id))
      .map((v) => `<option value="${esc(v.placa)}">${esc(v.marca)} ${esc(v.modelo)}</option>`).join('');
    $('placasSalida').innerHTML = activos.map((t) => `<option value="${esc(t.vehiculo.placa)}">${esc(t.vehiculo.marca)} ${esc(t.vehiculo.modelo)}</option>`).join('');
  }

  async function cargar() {
    [vehiculos, espacios, activos] = await Promise.all([
      ctx.api('GET', '/vehiculos'),
      ctx.api('GET', '/espacios'),
      ctx.api('GET', '/entradas-salidas?estado=Activo')
    ]);
    pintarListas();
    pintarActivos();
    actualizarEntrada();
  }

  await cargar();

  // Viene del tablero: salida de una placa, o entrada en un espacio libre
  if (params.salida) ctx.alMontar(() => prepararSalida(params.salida));
  else if (params.entrada) ctx.alMontar(() => { $('placaEntrada').focus(); });

  // El tiempo transcurrido se actualiza cada minuto
  const temporizador = setInterval(pintarActivos, 60000);
  ctx.alDestruir(() => clearInterval(temporizador));
}

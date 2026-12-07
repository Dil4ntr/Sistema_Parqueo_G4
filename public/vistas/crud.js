// public/vistas/crud.js
// Fábrica de pantallas CRUD. Recibe una configuración (ver entidades.js) y devuelve una vista con:
//   - tabla dinámica que lista los registros desde la API (con búsqueda y filtros)
//   - formulario en una ventana modal para agregar y editar
//   - botones de acción para editar y eliminar (según el rol del usuario)
import { esc, etiqueta, encabezado, toast, confirmar, modal, htmlError } from '../ui.js';

// Las opciones pueden ser textos ('SUV') u objetos ({ valor, texto })
const normalizarOpciones = (opciones = []) =>
  opciones.map((o) => (typeof o === 'string' ? { valor: o, texto: etiqueta(o) } : o));

export function crearVistaCrud(cfg) {
  return async function vistaCrud(cont, ctx, params = {}) {
    const rol = ctx.sesion().usuario.rol;
    const puede = (accion) => (cfg.permisos[accion] || []).includes(rol);

    let filas = [];
    let extra = {};            // datos auxiliares (por ejemplo, los vehículos para mostrar placas)
    const filtros = {};        // filtros activos que se envían al API

    // ---------------------------------------------------------- Estructura de la pantalla
    const boton = puede('crear')
      ? `<button type="button" class="btn btn-primary" id="botonNuevo"><i class="bi bi-plus-lg me-1"></i>${esc(cfg.textoNuevo)}</button>` : '';
    cont.innerHTML = `
      ${encabezado(cfg.titulo, cfg.icono, boton)}
      ${cfg.nota ? `<p class="text-body-secondary">${esc(cfg.nota)}</p>` : ''}
      <div class="card">
        <div class="card-body border-bottom d-flex flex-wrap gap-2 align-items-center">
          <div class="input-group input-group-sm w-auto">
            <span class="input-group-text"><i class="bi bi-search" aria-hidden="true"></i></span>
            <input type="search" class="form-control" id="buscar" placeholder="Buscar…" aria-label="Buscar en la tabla">
          </div>
          ${(cfg.filtros || []).map((f) => `
            <select class="form-select form-select-sm w-auto" data-filtro="${f.campo}" aria-label="Filtrar por ${esc(f.etiqueta.toLowerCase())}">
              <option value="">${esc(f.etiqueta)}: todos</option>
              ${normalizarOpciones(f.opciones).map((o) => `<option value="${esc(o.valor)}">${esc(o.texto)}</option>`).join('')}
            </select>`).join('')}
          <span class="ms-auto small text-body-secondary" id="contador" aria-live="polite"></span>
        </div>
        <div class="table-responsive"><table class="table table-hover align-middle mb-0 tabla-datos">
          <thead><tr>${cfg.columnas.map((c) => `<th scope="col">${esc(c.titulo)}</th>`).join('')}
            ${puede('editar') || puede('eliminar') ? '<th scope="col" class="text-end">Acciones</th>' : ''}</tr></thead>
          <tbody id="filas"></tbody></table></div>
      </div>`;

    const $ = (id) => cont.querySelector('#' + id);

    // ---------------------------------------------------------- Tabla
    const textoDeColumna = (fila, c) => (c.texto ? c.texto(fila, extra) : String(fila[c.campo] ?? ''));
    const hayAcciones = puede('editar') || puede('eliminar');

    function pintarTabla() {
      const q = $('buscar').value.trim().toLowerCase();
      let lista = filas;
      if (q) lista = lista.filter((f) => cfg.columnas.some((c) => textoDeColumna(f, c).toLowerCase().includes(q)));
      if (cfg.ordenar) lista = [...lista].sort(cfg.ordenar);

      $('contador').textContent = `${lista.length} de ${filas.length} registro${filas.length === 1 ? '' : 's'}`;
      const columnas = cfg.columnas.length + (hayAcciones ? 1 : 0);
      if (!lista.length) {
        $('filas').innerHTML = `<tr><td colspan="${columnas}" class="text-center text-body-secondary py-4">
          ${filas.length ? 'Ningún registro coincide con la búsqueda.' : esc(cfg.vacio || 'Aún no hay registros.')}</td></tr>`;
        return;
      }
      $('filas').innerHTML = lista.map((f) => {
        const editar = puede('editar') && (!cfg.puedeEditarFila || cfg.puedeEditarFila(f));
        const eliminar = puede('eliminar');
        return `<tr>${cfg.columnas.map((c) => `<td>${c.formato ? c.formato(f, extra) : esc(f[c.campo])}</td>`).join('')}
          ${hayAcciones ? `<td class="text-end text-nowrap">
            ${editar ? `<button type="button" class="btn btn-sm btn-outline-primary" data-accion="editar" data-id="${f._id}"
                title="Editar" aria-label="Editar ${esc(cfg.singular)} ${f._id}"><i class="bi bi-pencil-square"></i></button>` : ''}
            ${eliminar ? `<button type="button" class="btn btn-sm btn-outline-danger" data-accion="eliminar" data-id="${f._id}"
                title="Eliminar" aria-label="Eliminar ${esc(cfg.singular)} ${f._id}"><i class="bi bi-trash"></i></button>` : ''}
          </td>` : ''}</tr>`;
      }).join('');
    }

    // Pide la lista al API (con los filtros activos) y vuelve a dibujar la tabla
    async function cargar() {
      const consulta = new URLSearchParams(Object.entries(filtros).filter(([, v]) => v)).toString();
      [filas, extra] = await Promise.all([
        ctx.api('GET', cfg.endpoint + (consulta ? `?${consulta}` : '')),
        cfg.cargarExtra ? cfg.cargarExtra(ctx.api) : {}
      ]);
      pintarTabla();
    }

    // ---------------------------------------------------------- Formulario agregar / editar
    function htmlCampo(c, valor, modo) {
      const id = `campo_${c.nombre}`;
      const requerido = modo === 'crear' ? (c.requeridoCrear ?? c.requerido) : (c.requeridoEditar ?? c.requerido);
      const atributos = `id="${id}" name="${c.nombre}" ${requerido ? 'required' : ''}`;
      let control;
      if (c.tipo === 'select') {
        control = `<select class="form-select" ${atributos}><option value="">Seleccione…</option>
          ${normalizarOpciones(c.opciones).map((o) => `<option value="${esc(o.valor)}" ${String(valor) === String(o.valor) ? 'selected' : ''}>${esc(o.texto)}</option>`).join('')}</select>`;
      } else {
        control = `<input class="form-control" ${atributos} type="${c.tipo || 'text'}" value="${esc(valor ?? '')}"
          ${c.min !== undefined ? `min="${c.min}"` : ''} ${c.paso ? `step="${c.paso}"` : ''} ${c.maxlength ? `maxlength="${c.maxlength}"` : ''}
          ${c.placeholder ? `placeholder="${esc(c.placeholder)}"` : ''} autocomplete="${c.tipo === 'password' ? 'new-password' : 'off'}" spellcheck="false">`;
      }
      return `<div class="${c.mitad ? 'col-md-6' : 'col-12'}"><label class="form-label" for="${id}">${esc(c.etiqueta)}${requerido ? ' <span class="text-danger" aria-hidden="true">*</span>' : ''}</label>
        ${control}${c.ayuda ? `<div class="form-text">${esc(c.ayuda)}</div>` : ''}</div>`;
    }

    function abrirFormulario(fila, inicial = {}) {
      const modo = fila ? 'editar' : 'crear';
      const campos = cfg.campos.filter((c) => (modo === 'crear' ? !c.soloEditar : !c.soloCrear));
      const m = modal({
        titulo: fila ? cfg.textoEditar(fila) : cfg.textoNuevo,
        cuerpo: `<form id="formCrud" novalidate><div id="errorForm"></div>
          <div class="row g-3">${campos.map((c) => htmlCampo(c, fila ? fila[c.nombre] : inicial[c.nombre] ?? c.valorInicial, modo)).join('')}</div></form>`,
        pie: `<button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
              <button type="submit" form="formCrud" class="btn btn-primary" id="guardar">${fila ? 'Guardar cambios' : 'Guardar'}</button>`
      });
      const form = m.el.querySelector('#formCrud');
      m.el.addEventListener('shown.bs.modal', () => form.querySelector('input, select')?.focus());

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        m.el.querySelector('#errorForm').innerHTML = '';
        if (!form.checkValidity()) { form.classList.add('was-validated'); form.reportValidity(); return; }

        // Se arma el cuerpo JSON con los valores del formulario
        const cuerpo = {};
        for (const c of campos) {
          let v = form.elements[c.nombre].value;
          if (typeof v === 'string') v = v.trim();
          if (v === '') continue;                         // campo vacío: no se envía (ej. clave al editar)
          cuerpo[c.nombre] = c.tipo === 'number' ? Number(v) : v;
        }
        const guardar = m.el.querySelector('#guardar');
        guardar.disabled = true;
        try {
          if (fila) await ctx.api('PUT', `${cfg.endpoint}/${fila._id}`, cuerpo);
          else await ctx.api('POST', cfg.endpoint, cuerpo);
          m.cerrar();
          toast(fila ? `${cfg.etiquetaGuardado} actualizado` : `${cfg.etiquetaGuardado} creado`);
          await cargar();
        } catch (err) {
          if (!err.sesionExpirada) m.el.querySelector('#errorForm').innerHTML = htmlError(err);
          guardar.disabled = false;
        }
      });
    }

    // ---------------------------------------------------------- Eventos
    $('buscar').addEventListener('input', pintarTabla);
    cont.querySelectorAll('[data-filtro]').forEach((sel) => sel.addEventListener('change', () => {
      filtros[sel.dataset.filtro] = sel.value;
      cargar().catch(ctx.errorToast);
    }));
    $('botonNuevo')?.addEventListener('click', () => abrirFormulario(null));

    $('filas').addEventListener('click', async (e) => {
      const b = e.target.closest('button[data-accion]');
      if (!b) return;
      const fila = filas.find((f) => String(f._id) === b.dataset.id);
      if (!fila) return;
      if (b.dataset.accion === 'editar') { abrirFormulario(fila); return; }

      const ok = await confirmar({ titulo: `Eliminar ${cfg.singular}`, mensaje: cfg.textoEliminar(fila), textoBoton: 'Eliminar', peligro: true });
      if (!ok) return;
      try {
        await ctx.api('DELETE', `${cfg.endpoint}/${fila._id}`);
        toast(`${cfg.etiquetaGuardado} eliminado`);
        await cargar();
      } catch (err) { ctx.errorToast(err); }   // por ejemplo 409: tiene historial
    });

    await cargar();

    // Viene de otra pantalla pidiendo abrir el formulario con datos (ej. registrar una placa nueva)
    if (params.crear && puede('crear')) ctx.alMontar(() => abrirFormulario(null, params.crear));
  };
}

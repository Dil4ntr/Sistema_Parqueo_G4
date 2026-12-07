// Punto de entrada del frontend. Aquí viven tres cosas:
// api(): la función que consume el API con fetch() (todas las vistas la usan)
// La sesión (login y cierre de sesión)
// El enrutador: muestra la vista que corresponde según la dirección (#/tablero, #/vehiculos...)
import { esc, modal, toast, htmlError, spinner } from './ui.js';
import { vistaLogin } from './vistas/login.js';
import { vistaTablero } from './vistas/tablero.js';
import { vistaOperacion } from './vistas/operacion.js';
import { vistaReportes } from './vistas/reportes.js';
import { vistaVehiculos, vistaEspacios, vistaPagos, vistaTarifas, vistaUsuarios } from './vistas/entidades.js';

// Grupos de roles (los mismos que usa el servidor en src/utils/constantes.js)
const ROLES = {
  TODOS: ['Administrador', 'Supervisor', 'Encargado', 'Cajero'],
  GESTION: ['Administrador', 'Supervisor'],
  ADMIN: ['Administrador']
};

// Cada ruta: título, icono, quién puede entrar y la función que dibuja la vista
const RUTAS = {
  tablero:   { titulo: 'Tablero',          icono: 'bi-grid-3x3-gap',     roles: ROLES.TODOS,   vista: vistaTablero },
  operacion: { titulo: 'Entrada y salida', icono: 'bi-arrow-left-right', roles: ROLES.TODOS,   vista: vistaOperacion },
  vehiculos: { titulo: 'Vehículos',        icono: 'bi-car-front',        roles: ROLES.TODOS,   vista: vistaVehiculos },
  espacios:  { titulo: 'Espacios',         icono: 'bi-p-square',         roles: ROLES.TODOS,   vista: vistaEspacios },
  pagos:     { titulo: 'Pagos',            icono: 'bi-cash-coin',        roles: ROLES.TODOS,   vista: vistaPagos },
  tarifas:   { titulo: 'Tarifas',          icono: 'bi-tags',             roles: ROLES.TODOS,   vista: vistaTarifas },
  reportes:  { titulo: 'Reportes',         icono: 'bi-bar-chart-line',   roles: ROLES.GESTION, vista: vistaReportes },
  usuarios:  { titulo: 'Usuarios',         icono: 'bi-people',           roles: ROLES.ADMIN,   vista: vistaUsuarios }
};

// 1. Consumo del API con fetch()
class ErrorApi extends Error {
  constructor(estado, mensaje, detalles) {
    super(mensaje);
    this.estado = estado;
    this.detalles = detalles;
    this.sesionExpirada = false;
  }
}

// api('GET', '/vehiculos')   api('POST', '/vehiculos', { placa: 'ABC123', ... })
async function api(metodo, ruta, cuerpo) {
  const opciones = { method: metodo, headers: {} };
  if (sesion) opciones.headers.Authorization = `Bearer ${sesion.token}`;
  if (cuerpo !== undefined) {
    opciones.headers['Content-Type'] = 'application/json';
    opciones.body = JSON.stringify(cuerpo);
  }

  let respuesta;
  try {
    respuesta = await fetch('/api' + ruta, opciones);
  } catch {
    throw new ErrorApi(0, 'No se pudo conectar con el servidor. Verifique que esté en ejecución.');
  }

  let datos = null;
  try { datos = await respuesta.json(); } catch { /* la respuesta no trae JSON */ }

  if (!respuesta.ok) {
    const error = new ErrorApi(respuesta.status, (datos && datos.error) || `Error ${respuesta.status}`, datos && datos.detalles);
    // 401 fuera del login = la sesión venció (o el servidor se reinició) hace que vuelva a la pantalla de ingreso
    if (respuesta.status === 401 && ruta !== '/auth/login' && sesion) {
      error.sesionExpirada = true;
      cerrarSesion('Su sesión expiró. Inicie sesión de nuevo.');
    }
    throw error;
  }
  return datos;
}

// Muestra un error como mensaje emergente (si la sesión venció, ya se avisó en el login)
function errorToast(err) {
  if (!err.sesionExpirada) toast(err.message, 'danger');
}

// Sesión (se guarda en sessionStorage: se borra al cerrar la pestaña)

const CLAVE_SESION = 'parqueo.sesion';
let sesion = null;
try { sesion = JSON.parse(sessionStorage.getItem(CLAVE_SESION)); } catch { sesion = null; }

function iniciarSesion(token, usuario) {
  sesion = { token, usuario };
  sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  ir('tablero');
}

function cerrarSesion(aviso) {
  sesion = null;
  sessionStorage.removeItem(CLAVE_SESION);
  avisoLogin = aviso || null;
  ir('login');
}

async function salir() {
  try { await api('POST', '/auth/logout'); } catch { /* aunque falle, se cierra la sesión local */ }
  cerrarSesion();
}

const puede = (roles) => !!sesion && roles.includes(sesion.usuario.rol);

// Enrutador
const raiz = document.getElementById('vista');
let idPintado = 0;           // identifica cada dibujado, para descartar los que llegan tarde
let limpiezas = [];          // temporizadores y gráficos de la vista actual
let paramsPendientes = null; // datos que una vista le pasa a la siguiente (navegar)
let avisoLogin = null;

function ir(ruta) {
  if (location.hash === `#/${ruta}`) pintar();
  else location.hash = `#/${ruta}`;
}

// Cambia de vista pasándole datos, por ejemplo navegar('vehiculos', { crear: { placa: 'ABC123' } })
function navegar(ruta, params) {
  paramsPendientes = params || null;
  ir(ruta);
}

async function pintar() {
  const mio = ++idPintado;
  limpiezas.forEach((f) => f());
  limpiezas = [];
  const misLimpiezas = limpiezas;
  const misMontajes = [];

  let nombre = location.hash.replace(/^#\/?/, '').split('?')[0] || 'tablero';

  // Sin sesión solo se ve el login
  if (!sesion) {
    actualizarBarra(null);
    const cont = document.createElement('div');
    await vistaLogin(cont, { api, iniciarSesion, alMontar: (f) => misMontajes.push(f) }, { aviso: avisoLogin });
    avisoLogin = null;
    if (mio !== idPintado) return;
    raiz.replaceChildren(cont);
    misMontajes.forEach((f) => f());
    return;
  }

  if (nombre === 'login' || !RUTAS[nombre]) nombre = 'tablero';
  const ruta = RUTAS[nombre];
  if (!ruta.roles.includes(sesion.usuario.rol)) {
    toast('Su rol no tiene acceso a esa sección', 'warning');
    nombre = 'tablero';
  }
  if (location.hash !== `#/${nombre}`) { history.replaceState(null, '', `#/${nombre}`); }

  actualizarBarra(nombre);
  document.title = `${RUTAS[nombre].titulo} · Sistema de Parqueo`;
  const params = paramsPendientes || {};
  paramsPendientes = null;

  raiz.innerHTML = spinner();

  // Lo que reciben las vistas: nada de variables globales, todo llega por aquí
  const ctx = {
    api, navegar, errorToast, ROLES, puede,
    sesion: () => sesion,
    alDestruir: (f) => misLimpiezas.push(f), // se ejecuta al salir de la vista
    alMontar: (f) => misMontajes.push(f)  // se ejecuta cuando la vista ya está en pantalla
  };

  const cont = document.createElement('div');
  try {
    await RUTAS[nombre].vista(cont, ctx, params);
  } catch (err) {
    if (mio !== idPintado) { misLimpiezas.forEach((f) => f()); return; }
    if (err.sesionExpirada) return;
    raiz.innerHTML = htmlError(err);
    return;
  }
  if (mio !== idPintado) { misLimpiezas.forEach((f) => f()); return; }
  raiz.replaceChildren(cont);
  misMontajes.forEach((f) => f());
  raiz.querySelector('h1')?.setAttribute('tabindex', '-1');
}

// Barra superior 
function actualizarBarra(rutaActiva) {
  const barra = document.getElementById('barra');
  if (!sesion) { barra.classList.add('d-none'); return; }
  barra.classList.remove('d-none');

  document.getElementById('menu').innerHTML = Object.entries(RUTAS)
    .filter(([, r]) => r.roles.includes(sesion.usuario.rol))
    .map(([clave, r]) => `<li class="nav-item"><a class="nav-link ${clave === rutaActiva ? 'active' : ''}" href="#/${clave}"
        ${clave === rutaActiva ? 'aria-current="page"' : ''}><i class="bi ${r.icono} me-1" aria-hidden="true"></i>${esc(r.titulo)}</a></li>`)
    .join('');

  const u = sesion.usuario;
  document.getElementById('botonUsuario').innerHTML = `<i class="bi bi-person-circle me-1" aria-hidden="true"></i>${esc(u.nombre.split(' ')[0])}`;
  document.getElementById('datosUsuario').textContent = `${u.nombre} · ${u.rol} · turno ${u.turno.toLowerCase()}`;

  // En pantallas pequeñas, cerrar el menú desplegado al cambiar de vista
  const menu = document.getElementById('menuPrincipal');
  if (menu.classList.contains('show')) bootstrap.Collapse.getInstance(menu)?.hide();
}

document.getElementById('botonSalir').addEventListener('click', salir);

document.getElementById('botonClave').addEventListener('click', () => {
  const m = modal({
    titulo: 'Cambiar clave',
    cuerpo: `<form id="formClave" novalidate><div id="errorClave"></div>
      <div class="mb-3"><label class="form-label" for="claveActual">Clave actual</label>
        <input class="form-control" type="password" id="claveActual" autocomplete="current-password" required></div>
      <div class="mb-3"><label class="form-label" for="claveNueva">Clave nueva</label>
        <input class="form-control" type="password" id="claveNueva" autocomplete="new-password" minlength="6" required>
        <div class="form-text">Mínimo 6 caracteres.</div></div>
      <div class="mb-1"><label class="form-label" for="claveRepetida">Repita la clave nueva</label>
        <input class="form-control" type="password" id="claveRepetida" autocomplete="new-password" required></div></form>`,
    pie: `<button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
          <button type="submit" form="formClave" class="btn btn-primary">Guardar clave</button>`
  });
  const $ = (id) => m.el.querySelector('#' + id);
  $('formClave').addEventListener('submit', async (e) => {
    e.preventDefault();
    const mostrar = (texto) => { $('errorClave').innerHTML = `<div class="alert alert-danger" role="alert">${esc(texto)}</div>`; };
    if ($('claveNueva').value.length < 6) return mostrar('La clave nueva debe tener al menos 6 caracteres.');
    if ($('claveNueva').value !== $('claveRepetida').value) return mostrar('Las claves nuevas no coinciden.');
    try {
      await api('PUT', '/auth/clave', { claveActual: $('claveActual').value, claveNueva: $('claveNueva').value });
      m.cerrar();
      toast('Clave actualizada');
    } catch (err) {
      if (!err.sesionExpirada) $('errorClave').innerHTML = htmlError(err);
    }
  });
});

window.addEventListener('hashchange', pintar);
pintar();

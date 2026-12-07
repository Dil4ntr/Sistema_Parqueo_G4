// public/vistas/login.js
import { esc, htmlError } from '../ui.js';

export async function vistaLogin(cont, ctx, params = {}) {
  cont.innerHTML = `
    <div class="login-caja">
      <div class="text-center mb-4">
        <span class="marca-p marca-grande">P</span>
        <h1 class="h3 mt-3 mb-1">Sistema de Parqueo</h1>
        <p class="text-body-secondary mb-0">Inicie sesión para continuar</p>
      </div>
      ${params.aviso ? `<div class="alert alert-warning" role="alert">${esc(params.aviso)}</div>` : ''}
      <form id="formLogin" class="card card-body" novalidate>
        <div id="errorLogin"></div>
        <div class="mb-3">
          <label class="form-label" for="usuario">Usuario</label>
          <input class="form-control" id="usuario" autocomplete="username" autocapitalize="none" spellcheck="false" required>
        </div>
        <div class="mb-3">
          <label class="form-label" for="clave">Clave</label>
          <input class="form-control" id="clave" type="password" autocomplete="current-password" required>
        </div>
        <button class="btn btn-primary w-100" type="submit">Iniciar sesión</button>
      </form>
    </div>`;

  const $ = (id) => cont.querySelector('#' + id);
  ctx.alMontar(() => $('usuario').focus());

  $('formLogin').addEventListener('submit', async (e) => {
    e.preventDefault();
    const boton = e.submitter || cont.querySelector('button[type=submit]');
    const usuario = $('usuario').value.trim();
    const clave = $('clave').value;
    if (!usuario || !clave) {
      $('errorLogin').innerHTML = htmlError({ message: 'Escriba su usuario y su clave.' });
      return;
    }
    boton.disabled = true;
    try {
      const r = await ctx.api('POST', '/auth/login', { usuario, clave });
      ctx.iniciarSesion(r.token, r.usuario);
    } catch (err) {
      $('errorLogin').innerHTML = htmlError(err);
      $('clave').value = '';
      $('clave').focus();
      boton.disabled = false;
    }
  });
}

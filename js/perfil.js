// Menú con el nombre de la persona (esquina superior derecha) y ventana "Mi perfil".
// Lo usan el panel de administración, la vista de expositores y la página principal.
const API = 'https://api.unidosxpaseos.com.mx/api';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export function usuarioActual() {
  try { return JSON.parse(localStorage.getItem('paseos_user')) || {}; } catch { return {}; }
}

export function cerrarSesion() {
  localStorage.removeItem('paseos_token');
  localStorage.removeItem('paseos_user');
  window.location.href = 'index.html';
}

// Petición a la API con el token de la sesión
export async function llamar(ruta, metodo = 'GET', datos) {
  const res = await fetch(API + ruta, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + localStorage.getItem('paseos_token')
    },
    body: datos ? JSON.stringify(datos) : undefined
  });
  if (res.status === 401 && ruta !== '/auth/me/password') {
    alert('Tu sesión terminó. Inicia sesión de nuevo.');
    cerrarSesion();
  }
  const cuerpo = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(cuerpo.error || 'Error del servidor');
  return cuerpo;
}

const ESTILOS = `
.menu-usuario { position: relative; }
.menu-usuario-btn { display: flex; align-items: center; gap: 8px; max-width: 220px; padding: 4px 14px 4px 4px;
  background: var(--white, #fff); border: 1px solid var(--border, #e5e5e5); border-radius: 999px; cursor: pointer;
  font: inherit; font-weight: 600; color: var(--dark, #1a110c); }
.menu-usuario-btn:hover { border-color: var(--primary, #d35400); }
.menu-usuario-avatar { flex: none; width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center;
  background: var(--primary, #d35400); color: #fff; font-weight: 800; }
.menu-usuario-nombre { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-transform: capitalize; }
.menu-usuario-lista { position: absolute; right: 0; top: calc(100% + 8px); z-index: 1500; min-width: 210px; padding: 6px;
  background: var(--white, #fff); border: 1px solid var(--border, #e5e5e5); border-radius: 12px; box-shadow: 0 10px 25px -5px rgba(0,0,0,.15); }
.menu-usuario-lista[hidden] { display: none; }
.menu-usuario-lista a, .menu-usuario-lista button { display: block; width: 100%; padding: 10px 12px; border: 0; border-radius: 8px;
  background: none; text-align: left; font: inherit; color: var(--text-main, #2d2d2d); cursor: pointer; }
.menu-usuario-lista a:hover, .menu-usuario-lista button:hover { background: #FFF3E0; }
.menu-usuario-lista [data-accion="salir"] { color: #D32F2F; }
@media (max-width: 992px) {
  .nav-menu .menu-usuario { width: 100%; }
  .nav-menu .menu-usuario-btn { width: 100%; max-width: none; justify-content: center; }
  .nav-menu .menu-usuario-lista { position: static; margin-top: 8px; box-shadow: none; }
}
@media (max-width: 640px) { .menu-usuario-btn { max-width: 150px; } }

.perfil-dialogo { width: calc(100% - 32px); max-width: 460px; max-height: calc(100vh - 32px); padding: 0; border: 0;
  border-radius: 20px; box-shadow: 0 25px 50px -12px rgba(0,0,0,.5); margin: auto; font-family: inherit; }
.perfil-dialogo::backdrop { background: rgba(26,17,12,.65); backdrop-filter: blur(4px); }
.perfil-cuerpo { padding: 24px; display: grid; gap: 28px; }
.perfil-cab { display: flex; justify-content: space-between; align-items: center; }
.perfil-cab h2 { font-size: 1.4rem; }
.perfil-x { border: 0; background: none; font-size: 1.8rem; line-height: 1; cursor: pointer; color: var(--text-muted, #6b6b6b); }
.perfil-form { display: grid; gap: 12px; }
.perfil-form h3 { font-size: 1.05rem; }
.perfil-form label { display: grid; gap: 4px; font-size: .9rem; font-weight: 600; }
.perfil-form input { width: 100%; padding: 10px 12px; border: 1px solid var(--border, #e5e5e5); border-radius: 8px; font: inherit; font-weight: 400; background: #fff; }
.perfil-form input:disabled { background: #f3f4f6; color: #6b6b6b; }
.perfil-form small { color: var(--text-muted, #6b6b6b); }
.perfil-form button[type="submit"] { justify-self: start; }
.perfil-msg { min-height: 1.2em; font-weight: 600; font-size: .9rem; }
.perfil-msg.ok { color: #15803d; } .perfil-msg.error { color: #D32F2F; }
`;

const FORMULARIOS = `
<div class="perfil-cuerpo">
  <div class="perfil-cab"><h2 id="perfil-titulo">Mi perfil</h2><button type="button" class="perfil-x" aria-label="Cerrar">&times;</button></div>
  <form class="perfil-form" data-form="datos">
    <h3>Mis datos</h3>
    <label>Nombre(s)<input name="first_name" required maxlength="100" autocomplete="given-name"></label>
    <label>Apellidos<input name="last_name" maxlength="100" autocomplete="family-name"></label>
    <label>Teléfono<input name="phone" type="tel" maxlength="20" autocomplete="tel"></label>
    <label>Correo<input name="email" disabled></label>
    <small>Para cambiar tu correo, contacta a la administración.</small>
    <button type="submit" class="btn btn-primary">Guardar datos</button>
    <p class="perfil-msg" role="status"></p>
  </form>
  <form class="perfil-form" data-form="password">
    <h3>Cambiar contraseña</h3>
    <label>Contraseña actual<input name="actual" type="password" required autocomplete="current-password"></label>
    <label>Nueva contraseña (mínimo 8 caracteres)<input name="nueva" type="password" required minlength="8" maxlength="72" autocomplete="new-password"></label>
    <label>Repite la nueva contraseña<input name="repetir" type="password" required minlength="8" maxlength="72" autocomplete="new-password"></label>
    <button type="submit" class="btn btn-primary">Cambiar contraseña</button>
    <p class="perfil-msg" role="status"></p>
  </form>
</div>`;

let dialogo;

function aviso(formulario, texto, tipo) {
  const p = formulario.querySelector('.perfil-msg');
  p.textContent = texto;
  p.className = 'perfil-msg ' + (tipo || '');
}

function crearDialogo(alGuardar) {
  const d = document.createElement('dialog');
  d.className = 'perfil-dialogo';
  d.setAttribute('aria-labelledby', 'perfil-titulo');
  d.innerHTML = FORMULARIOS;
  document.body.appendChild(d);

  d.querySelector('.perfil-x').addEventListener('click', () => d.close());
  d.addEventListener('click', e => { if (e.target === d) d.close(); });

  const datos = d.querySelector('[data-form="datos"]');
  const clave = d.querySelector('[data-form="password"]');

  datos.addEventListener('submit', async e => {
    e.preventDefault();
    aviso(datos, 'Guardando…');
    try {
      const yo = await llamar('/auth/me', 'PUT', {
        first_name: datos.first_name.value, last_name: datos.last_name.value, phone: datos.phone.value
      });
      const guardado = { ...usuarioActual(), name: yo.name, last_name: yo.last_name };
      localStorage.setItem('paseos_user', JSON.stringify(guardado));
      alGuardar(guardado);
      aviso(datos, '✅ Datos actualizados', 'ok');
    } catch (error) {
      aviso(datos, error.message, 'error');
    }
  });

  clave.addEventListener('submit', async e => {
    e.preventDefault();
    if (clave.nueva.value !== clave.repetir.value) {
      return aviso(clave, 'Las contraseñas nuevas no coinciden', 'error');
    }
    aviso(clave, 'Guardando…');
    try {
      await llamar('/auth/me/password', 'PUT', { current_password: clave.actual.value, new_password: clave.nueva.value });
      clave.reset();
      aviso(clave, '✅ Contraseña actualizada', 'ok');
    } catch (error) {
      aviso(clave, error.message, 'error');
    }
  });
  return d;
}

async function abrirPerfil(alGuardar) {
  dialogo = dialogo || crearDialogo(alGuardar);
  const datos = dialogo.querySelector('[data-form="datos"]');
  const clave = dialogo.querySelector('[data-form="password"]');
  aviso(datos, ''); aviso(clave, ''); clave.reset();
  dialogo.showModal();
  try {
    const yo = await llamar('/auth/me');
    datos.first_name.value = yo.first_name || '';
    datos.last_name.value = yo.last_name || '';
    datos.phone.value = yo.phone || '';
    datos.email.value = yo.email || '';
  } catch (error) {
    aviso(datos, error.message, 'error');
  }
}

// enlaces: [{ texto, href }] que se suman al menú (por ejemplo "Mi panel")
export function montarMenuUsuario(contenedor, { enlaces = [], alActualizar = () => {} } = {}) {
  if (!document.getElementById('estilos-perfil')) {
    const estilo = document.createElement('style');
    estilo.id = 'estilos-perfil';
    estilo.textContent = ESTILOS;
    document.head.appendChild(estilo);
  }
  const usuario = usuarioActual();
  const nombre = usuario.name || 'Mi cuenta';
  contenedor.innerHTML = `
    <div class="menu-usuario">
      <button type="button" class="menu-usuario-btn" aria-haspopup="true" aria-expanded="false" title="${esc(nombre + ' ' + (usuario.last_name || ''))}">
        <span class="menu-usuario-avatar">${esc(nombre.trim().charAt(0).toUpperCase())}</span>
        <span class="menu-usuario-nombre">${esc(nombre)}</span>
      </button>
      <div class="menu-usuario-lista" hidden>
        ${enlaces.map(l => `<a href="${esc(l.href)}">${esc(l.texto)}</a>`).join('')}
        <button type="button" data-accion="perfil">Mi perfil</button>
        <button type="button" data-accion="salir">Cerrar sesión</button>
      </div>
    </div>`;

  const boton = contenedor.querySelector('.menu-usuario-btn');
  const lista = contenedor.querySelector('.menu-usuario-lista');
  const cerrar = () => { lista.hidden = true; boton.setAttribute('aria-expanded', 'false'); };

  const actualizar = guardado => {
    contenedor.querySelector('.menu-usuario-nombre').textContent = guardado.name;
    contenedor.querySelector('.menu-usuario-avatar').textContent = guardado.name.trim().charAt(0).toUpperCase();
    alActualizar(guardado);
  };

  boton.addEventListener('click', () => {
    lista.hidden = !lista.hidden;
    boton.setAttribute('aria-expanded', String(!lista.hidden));
  });
  lista.addEventListener('click', e => {
    const accion = e.target.dataset.accion;
    if (accion === 'salir') cerrarSesion();
    if (accion === 'perfil') abrirPerfil(actualizar);
    cerrar();
  });
  document.addEventListener('click', e => { if (!contenedor.contains(e.target)) cerrar(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
}

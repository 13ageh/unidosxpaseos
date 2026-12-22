// Menú con el nombre de la persona y ventana "Mi perfil".
import { initPasswordToggle, resetPasswordToggles } from './modules/passwordToggle.js';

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
    if (window.mostrarToast) window.mostrarToast('Tu sesión terminó. Inicia sesión de nuevo.', 'error');
    cerrarSesion();
  }
  const cuerpo = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(cuerpo.error || 'Error del servidor');
  return cuerpo;
}

const ESTILOS = `
.menu-usuario { position: relative; }
.menu-usuario-btn {
  display: flex;
  align-items: center;
  gap: 9px;
  max-width: 230px;
  padding: 4px 14px 4px 5px;
  background: var(--white, #fff);
  border: 1px solid var(--border, #e7e5e4);
  border-radius: 999px;
  cursor: pointer;
  font: inherit;
  font-weight: 700;
  font-size: 0.9rem;
  color: var(--dark, #1c1917);
  box-shadow: var(--shadow-xs, 0 1px 2px rgba(0,0,0,.05));
  transition: border-color .2s, background .2s, box-shadow .2s;
}
.menu-usuario-btn:hover {
  border-color: var(--primary-border, #fed7aa);
  background: var(--primary-soft, #fff7ed);
  box-shadow: var(--shadow-sm, 0 2px 8px rgba(0,0,0,.06));
}
.menu-usuario-avatar {
  flex: none;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--primary-soft, #fff7ed);
  border: 1px solid var(--primary-border, #fed7aa);
  color: var(--primary-text, #c2410c);
  font-weight: 800;
  font-size: 0.9rem;
}
.menu-usuario-nombre {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-transform: capitalize;
}
.menu-usuario-lista {
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
  z-index: 1500;
  min-width: 215px;
  padding: 6px;
  background: var(--white, #fff);
  border: 1px solid var(--border, #e7e5e4);
  border-radius: 14px;
  box-shadow: var(--shadow-md, 0 12px 28px rgba(0,0,0,.12));
}
.menu-usuario-lista[hidden] { display: none; }
.menu-usuario-lista a,
.menu-usuario-lista button {
  display: block;
  width: 100%;
  padding: 10px 12px;
  border: 0;
  border-radius: 9px;
  background: none;
  text-align: left;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-main, #292524);
  cursor: pointer;
  transition: background .15s, color .15s;
}
.menu-usuario-lista a:hover,
.menu-usuario-lista button:hover {
  background: var(--primary-soft, #fff7ed);
  color: var(--primary-text, #c2410c);
}
.menu-usuario-lista [data-accion="salir"] { color: var(--danger-text, #b91c1c); }
.menu-usuario-lista [data-accion="salir"]:hover {
  background: var(--danger-bg, #fef2f2);
  color: var(--danger-text, #b91c1c);
}
@media (max-width: 992px) {
  .nav-menu .menu-usuario { width: 100%; }
  .nav-menu .menu-usuario-btn { width: 100%; max-width: none; justify-content: center; }
  .nav-menu .menu-usuario-lista { position: static; margin-top: 8px; box-shadow: none; }
}
@media (max-width: 640px) { .menu-usuario-btn { max-width: 155px; } }

.perfil-dialogo {
  width: calc(100% - 32px);
  max-width: 470px;
  max-height: calc(100vh - 32px);
  padding: 0;
  border: 1px solid var(--border, #e7e5e4);
  border-radius: 20px;
  box-shadow: var(--shadow-lg, 0 24px 48px rgba(0,0,0,.22));
  margin: auto;
  font-family: inherit;
  background: var(--white, #fff);
}
.perfil-dialogo::backdrop {
  background: rgba(28, 25, 23, 0.58);
  backdrop-filter: blur(5px);
}
.perfil-cuerpo { padding: 26px; display: grid; gap: 26px; }
.perfil-cab { display: flex; justify-content: space-between; align-items: center; }
.perfil-cab h2 { font-size: 1.35rem; color: var(--dark, #1c1917); letter-spacing: -.02em; }
.perfil-x {
  border: 0;
  background: none;
  font-size: 1.6rem;
  line-height: 1;
  cursor: pointer;
  color: var(--text-light, #78716c);
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: grid;
  place-items: center;
}
.perfil-x:hover { background: var(--primary-soft, #fff7ed); color: var(--primary-text, #c2410c); }
.perfil-form { display: grid; gap: 12px; }
.perfil-form h3 { font-size: 1rem; color: var(--dark, #1c1917); }
.perfil-form label { display: grid; gap: 5px; font-size: .88rem; font-weight: 700; color: var(--text-main, #292524); }
.perfil-form input {
  width: 100%;
  padding: 11px 13px;
  border: 1px solid var(--border, #e7e5e4);
  border-radius: 10px;
  font: inherit;
  font-weight: 400;
  background: var(--surface-muted, #faf9f7);
  color: var(--text-main, #292524);
  transition: border-color .2s, box-shadow .2s, background .2s;
}
.perfil-form input:focus {
  outline: none;
  border-color: var(--primary, #ea580c);
  background: #fff;
  box-shadow: 0 0 0 3px rgba(234, 88, 12, 0.14);
}
.perfil-form input:disabled { background: #f3f1ed; color: #78716c; }
.perfil-form small { color: var(--text-light, #78716c); font-size: .8rem; font-weight: 400; }
.perfil-form button[type="submit"] { justify-self: start; }
.perfil-msg { min-height: 1.2em; font-weight: 700; font-size: .88rem; }
.perfil-msg.ok { color: var(--success-text, #047857); }
.perfil-msg.error { color: var(--danger-text, #b91c1c); }
`;

const FORMULARIOS = `
<div class="perfil-cuerpo">
  <div class="perfil-cab">
    <h2 id="perfil-titulo">Mi perfil</h2>
    <button type="button" class="perfil-x" aria-label="Cerrar">&times;</button>
  </div>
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
    <label>Contraseña actual
      <div class="password-field">
        <input name="actual" type="password" required autocomplete="current-password">
        <button type="button" class="toggle-password" aria-label="Mostrar contraseña" title="Mostrar contraseña" aria-pressed="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>
          </svg>
        </button>
      </div>
    </label>
    <label>Nueva contraseña (mínimo 8 caracteres)
      <div class="password-field">
        <input name="nueva" type="password" required minlength="8" maxlength="72" autocomplete="new-password">
        <button type="button" class="toggle-password" aria-label="Mostrar contraseña" title="Mostrar contraseña" aria-pressed="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>
          </svg>
        </button>
      </div>
    </label>
    <label>Repite la nueva contraseña
      <div class="password-field">
        <input name="repetir" type="password" required minlength="8" maxlength="72" autocomplete="new-password">
        <button type="button" class="toggle-password" aria-label="Mostrar contraseña" title="Mostrar contraseña" aria-pressed="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>
          </svg>
        </button>
      </div>
    </label>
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

  initPasswordToggle();

  d.querySelector('.perfil-x').addEventListener('click', () => d.close());
  d.addEventListener('click', e => { if (e.target === d) d.close(); });

  const datos = d.querySelector('[data-form="datos"]');
  const clave = d.querySelector('[data-form="password"]');

  datos.addEventListener('submit', async e => {
    e.preventDefault();
    aviso(datos, 'Guardando…');
    try {
      const yo = await llamar('/auth/me', 'PUT', {
        first_name: datos.first_name.value,
        last_name: datos.last_name.value,
        phone: datos.phone.value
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
      await llamar('/auth/me/password', 'PUT', {
        current_password: clave.actual.value,
        new_password: clave.nueva.value
      });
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
  aviso(datos, '');
  aviso(clave, '');
  clave.reset();
  resetPasswordToggles(dialogo);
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
  const cerrar = () => {
    lista.hidden = true;
    boton.setAttribute('aria-expanded', 'false');
  };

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
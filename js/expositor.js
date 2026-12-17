import { montarMenuUsuario } from './perfil.js';
import { mostrarToast } from './modules/toast.js';

const API = 'https://api.unidosxpaseos.com.mx/api';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

let usuario = {};
try { usuario = JSON.parse(localStorage.getItem('paseos_user')) || {}; } catch { /* sesión dañada */ }

function salir() {
  localStorage.removeItem('paseos_token');
  localStorage.removeItem('paseos_user');
  window.location.href = 'index.html';
}

async function api(ruta, datos) {
  const res = await fetch(API + ruta, {
    method: datos ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + localStorage.getItem('paseos_token')
    },
    body: datos ? JSON.stringify(datos) : undefined
  });
  if (res.status === 401) salir();
  const cuerpo = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(cuerpo.error || 'Error del servidor');
  return cuerpo;
}

const TEXTOS = {
  iniciado: 'Pago iniciado',
  pendiente: 'En revisión por Mercado Pago',
  aprobado: 'Pagado',
  rechazado: 'Rechazado',
  reembolsado: 'Reembolsado',
  revisar: 'Contacta a administración'
};

function nombreCompletoUsuario(u) {
  const base = (u.first_name || u.name || '').trim();
  const apellido = (u.last_name || '').trim();
  if (base && apellido && !base.toLowerCase().includes(apellido.toLowerCase())) {
    return `${base} ${apellido}`;
  }
  return base || apellido || 'Expositor';
}

function actualizarBienvenida() {
  const nombre = nombreCompletoUsuario(usuario);
  const titulo = $('expositor-welcome-title');
  if (titulo) titulo.textContent = `Bienvenido Expositor, ${nombre}`;
  const avatar = $('expositor-avatar');
  if (avatar) avatar.textContent = nombre.trim().charAt(0).toUpperCase();
}

function formatearFecha(valor) {
  if (!valor) return '—';
  const partes = String(valor).split('-');
  if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
  return esc(valor);
}

function claseEstado(status) {
  const s = String(status || '').toLowerCase();
  if (['aprobado', 'approved'].includes(s)) return 'e-aprobado';
  if (['rechazado', 'reembolsado', 'revisar'].includes(s)) return 'e-rechazado';
  return 'e-pendiente';
}

async function cargar() {
  let datos;
  try {
    datos = await api('/pagos/mis-bazares');
  } catch (error) {
    $('bazares').innerHTML = `<div class="empty-state"><strong>No se pudieron cargar los bazares.</strong><p>${esc(error.message)}</p></div>`;
    return;
  }
  const { bazares, pagos } = datos;

  $('bazares').innerHTML = bazares.length ? bazares.map(b => {
    const pago = pagos.find(p => String(p.event_id) === String(b.id));
    const puedePagar = !pago || ['iniciado', 'rechazado', 'reembolsado'].includes(pago.status);
    const estadoTexto = pago ? (TEXTOS[pago.status] || pago.status) : '';
    return `
      <article class="bazar-card">
        <div class="bazar-card-header">
          <div>
            <span class="bazar-tag">Bazar comunitario</span>
            <h3>${esc(b.title)}</h3>
          </div>
          ${pago
            ? `<span class="pago-status ${claseEstado(pago.status)}">${esc(estadoTexto)}</span>`
            : `<span class="pago-status e-pendiente">Por pagar</span>`}
        </div>
        <div class="bazar-meta">
          <span class="meta-pill">📅 ${esc(b.dateDay)} de ${esc(b.dateMonth)}</span>
          <span class="meta-pill">⏰ ${esc(b.time)}</span>
          <span class="meta-pill">📍 ${esc(b.location)}</span>
        </div>
        <p class="bazar-desc">${esc(b.description)}</p>
        <div class="bazar-pago-box">
          <div class="bazar-pago-info">
            <div>
              <span class="bazar-pago-label">Cuota de expositor</span>
              <strong class="bazar-cuota">$${Number(b.fee).toFixed(2)} <small>MXN</small></strong>
            </div>
            <div>
              <span class="bazar-pago-label">Fecha límite de pago</span>
              <strong class="bazar-limite">${formatearFecha(b.deadline)}</strong>
            </div>
          </div>
          <div class="bazar-pago-accion">
            ${puedePagar
              ? `<button class="btn btn-primary" data-pagar="${esc(b.id)}">Pagar mi lugar</button>`
              : `<span class="pago-status ${claseEstado(pago.status)}">${esc(estadoTexto)}</span>`}
          </div>
        </div>
      </article>`;
  }).join('') : `
    <div class="empty-state">
      <strong>No hay bazares abiertos por ahora.</strong>
      <p>Cuando la administración publique un nuevo bazar, aparecerá aquí.</p>
    </div>`;

  $('pagos').innerHTML = pagos.length ? pagos.map(p => `
    <div class="pago-card">
      <div>
        <strong>${esc(p.event_title)}</strong>
        <p class="pago-meta">$${Number(p.amount).toFixed(2)} MXN${p.mp_payment_id ? ` · Operación ${esc(p.mp_payment_id)}` : ''}</p>
      </div>
      <span class="pago-status ${claseEstado(p.status)}">${esc(TEXTOS[p.status] || p.status)}</span>
    </div>`).join('') : `
    <div class="empty-state">
      <strong>Todavía no tienes pagos.</strong>
      <p>Cuando realices el pago de tu lugar en un bazar, lo verás reflejado aquí.</p>
    </div>`;
}

$('bazares').addEventListener('click', async e => {
  const id = e.target.dataset.pagar;
  if (!id) return;
  e.target.disabled = true;
  e.target.textContent = 'Redirigiendo...';
  try {
    const { url } = await api('/pagos/pagar', { event_id: id });
    window.location.href = url;
  } catch (error) {
    mostrarToast(error.message, 'error');
    await cargar();
  }
});

actualizarBienvenida();

montarMenuUsuario($('menu-usuario'), {
  enlaces: [{ texto: 'Volver al sitio', href: 'index.html' }],
  alActualizar: u => {
    usuario = { ...usuario, ...u };
    actualizarBienvenida();
  }
});

if (!localStorage.getItem('paseos_token') || usuario.role !== 'expositor') {
  window.location.href = 'index.html';
} else {
  cargar();
}
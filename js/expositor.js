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
  iniciado: 'Sin completar',
  pendiente: 'En revisión por Mercado Pago',
  aprobado: '✅ Pagado',
  rechazado: 'Rechazado',
  reembolsado: 'Reembolsado',
  revisar: 'Contacta a la administración'
};

async function cargar() {
  let datos;
  try {
    datos = await api('/pagos/mis-bazares');
  } catch (error) {
    $('bazares').textContent = error.message;
    return;
  }
  const { bazares, pagos } = datos;

  $('bazares').innerHTML = bazares.length ? bazares.map(b => {
    const pago = pagos.find(p => p.event_id === String(b.id));
    const puedePagar = !pago || ['iniciado', 'rechazado', 'reembolsado'].includes(pago.status);
    return `
      <article class="tarjeta">
        <h3>${esc(b.title)}</h3>
        <p>📅 ${esc(b.dateDay)} de ${esc(b.dateMonth)} · ⏰ ${esc(b.time)}</p>
        <p>📍 ${esc(b.location)}</p>
        <p>${esc(b.description)}</p>
        <p class="cuota">$${Number(b.fee).toFixed(2)} MXN</p>
        <p>Paga a más tardar el ${esc(b.deadline.split('-').reverse().join('/'))}</p>
        ${puedePagar
          ? `<button class="btn btn-primary" data-pagar="${esc(b.id)}">Pagar mi lugar</button>`
          : `<strong>${esc(TEXTOS[pago.status] || pago.status)}</strong>`}
      </article>`;
  }).join('') : '<p style="color: var(--text-muted);">No hay bazares abiertos por ahora.</p>';

  $('pagos').innerHTML = pagos.length ? pagos.map(p => `
    <div class="tarjeta">
      <strong>${esc(p.event_title)}</strong><br>
      $${Number(p.amount).toFixed(2)} MXN · ${esc(TEXTOS[p.status] || p.status)}
      ${p.mp_payment_id ? `<br><small style="color: var(--text-light);">Operación ${esc(p.mp_payment_id)}</small>` : ''}
    </div>`).join('') : '<p style="color: var(--text-muted);">Todavía no tienes pagos.</p>';
}

$('bazares').addEventListener('click', async e => {
  const id = e.target.dataset.pagar;
  if (!id) return;
  e.target.disabled = true;
  try {
    const { url } = await api('/pagos/pagar', { event_id: id });
    window.location.href = url;
  } catch (error) {
    mostrarToast(error.message, 'error');
    await cargar();
  }
});

montarMenuUsuario($('menu-usuario'), {
  enlaces: [{ texto: 'Volver al sitio', href: 'index.html' }],
  alActualizar: u => { $('nombre').textContent = u.name; }
});

if (!localStorage.getItem('paseos_token') || usuario.role !== 'expositor') {
  window.location.href = 'index.html';
} else {
  $('nombre').textContent = usuario.name;
  cargar();
}
document.addEventListener('DOMContentLoaded', () => {
  const API = 'https://api.unidosxpaseos.com.mx/api';
  const $ = id => document.getElementById(id);

  // Evita que el texto escrito por un vecino se ejecute como HTML
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

  let usuario = {};
  try { usuario = JSON.parse(localStorage.getItem('paseos_user')) || {}; } catch { /* sesión dañada */ }

  function salir() {
    localStorage.removeItem('paseos_token');
    localStorage.removeItem('paseos_user');
    window.location.href = 'index.html';
  }
  $('btn-logout').addEventListener('click', salir);

  // Todas las peticiones del panel pasan por aquí y llevan el token
  async function api(ruta, metodo = 'GET', datos) {
    const res = await fetch(API + ruta, {
      method: metodo,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + localStorage.getItem('paseos_token')
      },
      body: datos ? JSON.stringify(datos) : undefined
    });
    if (res.status === 401) {
      alert('Tu sesión terminó. Inicia sesión de nuevo.');
      salir();
    }
    const cuerpo = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(cuerpo.error || 'Error del servidor');
    return cuerpo;
  }

  const filaMensaje = (columnas, texto) =>
    `<tr><td colspan="${columnas}" style="text-align:center;">${esc(texto)}</td></tr>`;

  // ========== PESTAÑAS ==========
  function ver(nombre) {
    document.querySelectorAll('[data-seccion]').forEach(s => s.hidden = s.dataset.seccion !== nombre);
    document.querySelectorAll('[data-ver]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ver === nombre));
  }
  document.querySelectorAll('[data-ver]').forEach(b => b.addEventListener('click', () => ver(b.dataset.ver)));
  ver('reportes');

  // ========== REPORTES ==========
  let tickets = [];
  let estadoActivo = '';
  const ESTADOS = ['Abierto', 'En Proceso', 'Resuelto', 'Cancelado'];

  async function cargarTickets() {
    try {
      tickets = await api('/tickets');
    } catch (e) {
      $('tickets-table-body').innerHTML = filaMensaje(6, e.message);
      return;
    }
    const actual = $('filtro-categoria').value;
    const categorias = [...new Set(tickets.map(t => t.category || 'General'))].sort();
    $('filtro-categoria').innerHTML = '<option value="">Todas las categorías</option>' +
      categorias.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
    $('filtro-categoria').value = categorias.includes(actual) ? actual : '';
    pintarTickets();
  }

  function enlaceWhatsApp(telefono) {
    if (!telefono) return 'Sin teléfono';
    let n = String(telefono).replace(/\D/g, '');
    if (n.length === 10) n = '52' + n;
    if (n.length < 11) return esc(telefono);
    return `<a href="https://wa.me/${n}" target="_blank" rel="noopener" style="color:#128C7E; font-weight:600;">${esc(telefono)}</a>`;
  }

  function pintarTickets() {
    const contar = estado => tickets.filter(t => t.status === estado).length;
    $('n-todos').textContent = tickets.length;
    $('n-abierto').textContent = contar('Abierto');
    $('n-proceso').textContent = contar('En Proceso');
    $('n-resuelto').textContent = contar('Resuelto');
    $('n-cancelado').textContent = contar('Cancelado');
    document.querySelectorAll('.contador').forEach(b => b.setAttribute('aria-pressed', b.dataset.estado === estadoActivo));

    const texto = $('filtro-texto').value.trim().toLowerCase();
    const categoria = $('filtro-categoria').value;
    const visibles = tickets.filter(t =>
      (!estadoActivo || t.status === estadoActivo) &&
      (!categoria || (t.category || 'General') === categoria) &&
      (!texto || `${t.title} ${t.description} ${t.telefono || ''}`.toLowerCase().includes(texto)));

    $('tickets-table-body').innerHTML = visibles.length ? visibles.map(t => `
      <tr>
        <td data-t="Folio">${esc(t.id)}</td>
        <td data-t="Fecha">${esc(new Date(t.created_at).toLocaleDateString('es-MX'))}</td>
        <td data-t="Categoría">${esc(t.category || 'General')}</td>
        <td><strong>${esc(t.title)}</strong><br>${esc(t.description)}</td>
        <td data-t="Teléfono">${enlaceWhatsApp(t.telefono)}</td>
        <td data-t="Estado">
          <select class="status-select" data-id="${esc(t.id)}">
            ${ESTADOS.map(e => `<option ${t.status === e ? 'selected' : ''}>${e}</option>`).join('')}
          </select>
        </td>
      </tr>`).join('') : filaMensaje(6, 'No hay reportes con esos filtros.');
  }

  document.querySelectorAll('.contador').forEach(b => b.addEventListener('click', () => {
    estadoActivo = b.dataset.estado;
    pintarTickets();
  }));
  $('filtro-texto').addEventListener('input', pintarTickets);
  $('filtro-categoria').addEventListener('change', pintarTickets);
  $('tickets-table-body').addEventListener('change', async e => {
    if (!e.target.matches('.status-select')) return;
    try {
      await api(`/tickets/${encodeURIComponent(e.target.dataset.id)}`, 'PUT', { estado: e.target.value });
    } catch (error) {
      alert(error.message);
    }
    await cargarTickets();
  });

  // ========== ACTIVIDADES ==========
  let eventos = [];
  const campos = {
    title: 'event-title', tag: 'event-tag', dateDay: 'event-day', dateMonth: 'event-month',
    location: 'event-location', time: 'event-time', desc: 'event-desc', image: 'event-image',
    fee: 'event-fee', paymentDeadline: 'event-deadline'
  };

  async function cargarEventos() {
    try {
      eventos = await api('/events');
    } catch (e) {
      $('events-table-body').innerHTML = filaMensaje(5, e.message);
      return;
    }
    $('events-table-body').innerHTML = eventos.length ? eventos.map(ev => `
      <tr>
        <td>${esc(ev.dateDay)} ${esc(ev.dateMonth)}</td>
        <td><strong>${esc(ev.title)}</strong></td>
        <td>${esc(ev.tag)}</td>
        <td>${ev.is_featured ? '✅ Sí' : '❌ No'}</td>
        <td>
          <button class="action-btn btn-edit" data-editar="${esc(ev.id)}">Editar</button>
          <button class="action-btn btn-delete" data-borrar="${esc(ev.id)}">Borrar</button>
        </td>
      </tr>`).join('') : filaMensaje(5, 'No hay actividades registradas.');
  }

  function limpiarFormulario() {
    $('event-form').reset();
    $('event-id').value = '';
    $('form-title').textContent = 'Crear Nueva Actividad';
    $('btn-cancel').style.display = 'none';
  }
  $('btn-cancel').addEventListener('click', limpiarFormulario);

  $('event-form').addEventListener('submit', async e => {
    e.preventDefault();
    const id = $('event-id').value;
    if (Boolean($('event-fee').value) !== Boolean($('event-deadline').value)) {
      alert('Para un bazar captura la cuota y la fecha límite de pago.');
      return;
    }
    const datos = { id: id || Date.now().toString(), featured: $('event-featured').checked };
    for (const [clave, campo] of Object.entries(campos)) datos[clave] = $(campo).value;
    try {
      await api(id ? `/events/${encodeURIComponent(id)}` : '/events', id ? 'PUT' : 'POST', datos);
      alert(id ? 'Actividad actualizada' : 'Actividad creada con éxito');
      limpiarFormulario();
      await cargarEventos();
    } catch (error) {
      alert(error.message);
    }
  });

  $('events-table-body').addEventListener('click', async e => {
    const { editar, borrar } = e.target.dataset;
    if (editar) {
      const ev = eventos.find(x => String(x.id) === editar);
      if (!ev) return;
      const valores = { ...ev, desc: ev.description, image: ev.image_url || '', paymentDeadline: ev.payment_deadline };
      for (const [clave, campo] of Object.entries(campos)) $(campo).value = valores[clave] ?? '';
      $('event-id').value = ev.id;
      $('event-featured').checked = Boolean(ev.is_featured);
      $('form-title').textContent = 'Editar Actividad';
      $('btn-cancel').style.display = 'inline-block';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (borrar && confirm('¿Borrar esta actividad permanentemente?')) {
      try {
        await api(`/events/${encodeURIComponent(borrar)}`, 'DELETE');
        await cargarEventos();
      } catch (error) {
        alert(error.message);
      }
    }
  });

  // ========== PAGOS ==========
  async function cargarPagos() {
    let pagos;
    try {
      pagos = await api('/pagos');
    } catch (e) {
      $('pagos-table-body').innerHTML = filaMensaje(6, e.message);
      return;
    }
    $('pagos-table-body').innerHTML = pagos.length ? pagos.map(p => `
      <tr>
        <td>${esc(p.event_title)}</td>
        <td>${esc(p.user_name)}</td>
        <td>${esc(p.user_email)}</td>
        <td>$${Number(p.amount).toFixed(2)}</td>
        <td><strong>${esc(p.status)}</strong></td>
        <td>${esc(p.mp_payment_id || '—')}</td>
      </tr>`).join('') : filaMensaje(6, 'Todavía no hay pagos.');
  }
  document.querySelector('[data-ver="pagos"]').addEventListener('click', cargarPagos);

  // ========== USUARIOS ==========
  // El staff agrega usuarios; solo el super_admin suspende o elimina
  const esSuper = usuario.role === 'super_admin';
  const ETIQUETAS = { active: 'Activo', inactive: 'Inactivo', suspended: 'Suspendido', pending: 'Pendiente' };

  async function cargarUsuarios() {
    let usuarios;
    try {
      usuarios = await api('/auth/users');
    } catch (e) {
      $('users-table-body').innerHTML = filaMensaje(6, e.message);
      return;
    }
    $('users-table-body').innerHTML = usuarios.map(u => `
      <tr>
        <td>${esc(u.first_name)} ${esc(u.last_name)}</td>
        <td>${esc(u.email)}</td>
        <td>${esc(u.phone || 'N/A')}</td>
        <td>${esc(u.role)}</td>
        <td style="color:${u.status === 'active' ? 'green' : '#D32F2F'}; font-weight:bold;">${esc(ETIQUETAS[u.status] || u.status)}</td>
        <td>${String(u.id) === String(usuario.id) ? 'Tu cuenta' : !esSuper ? '—' : `
          <button class="action-btn ${u.status === 'active' ? 'btn-delete' : 'btn-edit'}"
            data-id="${esc(u.id)}" data-nuevo="${u.status === 'active' ? 'suspended' : 'active'}">
            ${u.status === 'active' ? 'Suspender' : 'Activar'}
          </button>
          <button class="action-btn btn-delete" data-eliminar="${esc(u.id)}" data-correo="${esc(u.email)}">Eliminar</button>`}</td>
      </tr>`).join('');
  }

  $('users-table-body').addEventListener('click', async e => {
    const { id, nuevo, eliminar, correo } = e.target.dataset;
    if (eliminar && confirm(`¿Eliminar definitivamente la cuenta ${correo}?`)) {
      try {
        await api(`/auth/users/${encodeURIComponent(eliminar)}`, 'DELETE');
        await cargarUsuarios();
      } catch (error) {
        alert(error.message);
      }
    }
    if (!id) return;
    try {
      await api(`/auth/users/${encodeURIComponent(id)}`, 'PUT', { status: nuevo });
      await cargarUsuarios();
    } catch (error) {
      alert(error.message);
    }
  });

  $('user-form').addEventListener('submit', async e => {
    e.preventDefault();
    const mensaje = $('mensaje-usuario');
    try {
      await api('/auth/register', 'POST', {
        first_name: $('user-first-name').value,
        last_name: $('user-last-name').value,
        email: $('user-email').value,
        phone: $('user-phone').value,
        password: $('user-password').value,
        role: $('user-role').value
      });
      mensaje.textContent = '✅ Usuario creado con éxito';
      mensaje.style.color = 'green';
      $('user-form').reset();
      await cargarUsuarios();
    } catch (error) {
      mensaje.textContent = error.message;
      mensaje.style.color = '#D32F2F';
    }
  });

  // ========== INICIO ==========
  cargarTickets();
  cargarEventos();
  if (!esSuper) $('opcion-super').remove();
  cargarUsuarios();
});

import { montarMenuUsuario, llamar as api, usuarioActual } from './perfil.js';
import { mostrarToast } from './modules/toast.js';
import { initPasswordToggle } from './modules/passwordToggle.js';

document.addEventListener('DOMContentLoaded', async () => {
  initPasswordToggle();
  const $ = id => document.getElementById(id);

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const fecha = v => v ? new Date(v).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  const mensaje = texto => `<p class="vacio">${esc(texto)}</p>`;
  const filaMensaje = (columnas, texto) =>
    `<tr><td colspan="${columnas}" style="text-align:center;">${esc(texto)}</td></tr>`;

    let usuario = usuarioActual();

  function nombreCompletoUsuario(u) {
    const base = (u.first_name || u.name || '').trim();
    const apellido = (u.last_name || '').trim();
    if (base && apellido && !base.toLowerCase().includes(apellido.toLowerCase())) {
      return `${base} ${apellido}`;
    }
    return base || apellido || 'Administrador';
  }

  function etiquetaRolBienvenida(role) {
    return {
      super_admin: 'SuperAdmin',
      staff_admin: 'Staff',
      expositor: 'Expositor',
      colono: 'Colono'
    }[role] || 'Usuario';
  }

  function actualizarBienvenida() {
    const nombre = nombreCompletoUsuario(usuario);
    const rol = etiquetaRolBienvenida(usuario.role);
    const titulo = $('admin-welcome-title');
    if (titulo) titulo.textContent = `Bienvenido ${rol}, ${nombre}`;
    const avatar = $('admin-welcome-avatar');
    if (avatar) avatar.textContent = nombre.trim().charAt(0).toUpperCase();
  }

  actualizarBienvenida();

  montarMenuUsuario($('menu-usuario'), {
    enlaces: [{ texto: 'Volver al sitio', href: 'index.html' }],
    alActualizar: u => { usuario = { ...usuario, ...u }; actualizarBienvenida(); }
  });

  // Datos y permisos actuales de la cuenta (vienen de la base, no del navegador)
  let permisos = [];
  try {
    const yo = await api('/auth/me');
    usuario = { ...usuario, ...yo };
    permisos = yo.permisos;
    localStorage.setItem('paseos_user', JSON.stringify({ id: yo.id, name: yo.name, last_name: yo.last_name, role: yo.role }));
    actualizarBienvenida();
  } catch (error) {
    mostrarToast(error.message, 'error');
    return;
  }

  if (usuario.role === 'expositor') { window.location.href = 'expositor.html'; return; }
  if (!['super_admin', 'staff_admin'].includes(usuario.role)) { window.location.href = 'index.html'; return; }

  const esSuper = usuario.role === 'super_admin';
  const tiene = (...claves) => claves.some(c => permisos.includes(c));

  // ========== REPORTES ==========
  let tickets = [];
  let estadoActivo = '';
  const ESTADOS = ['Abierto', 'En Proceso', 'Resuelto', 'Cancelado'];
  const GRUPOS = {
    'Abierto': { titulo: 'Abiertos', clase: 'e-abierto' },
    'En Proceso': { titulo: 'En proceso', clase: 'e-proceso' },
    'Resuelto': { titulo: 'Resueltos', clase: 'e-resuelto' },
    'Cancelado': { titulo: 'Cancelados', clase: 'e-cancelado' },
    'Sin estado': { titulo: 'Sin estado', clase: 'e-sin' }
  };
  const gruposAbiertos = new Set(['Abierto', 'En Proceso']);
  const reportesAbiertos = new Set();
  const estadoDe = t => ESTADOS.includes(t.status) ? t.status : 'Sin estado';

  async function cargarTickets() {
    try {
      tickets = await api('/tickets');
    } catch (e) {
      $('lista-reportes').innerHTML = mensaje(e.message);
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
    return `<a href="https://wa.me/${n}" target="_blank" rel="noopener" style="color:#047857; font-weight:700;">${esc(telefono)} · WhatsApp</a>`;
  }

  function tarjetaReporte(t) {
    const estado = estadoDe(t);
    const opciones = (estado === 'Sin estado' ? '<option value="" selected disabled>Sin estado</option>' : '') +
      ESTADOS.map(e => `<option ${t.status === e ? 'selected' : ''}>${e}</option>`).join('');
    return `
      <details class="reporte" data-id="${esc(t.id)}" ${reportesAbiertos.has(String(t.id)) ? 'open' : ''}>
        <summary>
          <span class="folio">#${esc(t.id)}</span>
          <span class="reporte-titulo">${esc(t.title)}</span>
          <span class="reporte-meta"><span class="etiqueta">${esc(t.category || 'General')}</span>${esc(fecha(t.created_at))}</span>
        </summary>
        <div class="reporte-cuerpo">
          <p class="reporte-desc">${esc(t.description) || 'Sin descripción'}</p>
          <ul class="datos">
            <li><span>Teléfono</span><b>${enlaceWhatsApp(t.telefono)}</b></li>
            <li><span>Recibido</span>${esc(fecha(t.created_at))}</li>
            ${t.resolved_at ? `<li><span>Resuelto</span>${esc(fecha(t.resolved_at))}</li>` : ''}
          </ul>
          <label class="cambiar-estado">Estado del reporte
            <select class="status-select" data-id="${esc(t.id)}">${opciones}</select>
          </label>
        </div>
      </details>`;
  }

  function pintarTickets() {
    const contar = estado => tickets.filter(t => t.status === estado).length;
    $('n-todos').textContent = tickets.length;
    $('n-abierto').textContent = contar('Abierto');
    $('n-proceso').textContent = contar('En Proceso');
    $('n-resuelto').textContent = contar('Resuelto');
    $('n-cancelado').textContent = contar('Cancelado');

    document.querySelectorAll('.contador').forEach(b =>
      b.setAttribute('aria-pressed', b.dataset.estado === estadoActivo)
    );

    const texto = $('filtro-texto').value.trim().toLowerCase();
    const categoria = $('filtro-categoria').value;
    const visibles = tickets.filter(t =>
      (!estadoActivo || estadoDe(t) === estadoActivo) &&
      (!categoria || (t.category || 'General') === categoria) &&
      (!texto || `${t.title} ${t.description} ${t.telefono || ''}`.toLowerCase().includes(texto))
    );

    const filtrando = Boolean(texto || categoria || estadoActivo);
    const html = Object.keys(GRUPOS).map(estado => {
      const items = visibles.filter(t => estadoDe(t) === estado);
      if (!items.length) return '';
      const g = GRUPOS[estado];
      return `
        <details class="grupo" data-grupo="${esc(estado)}" ${filtrando || gruposAbiertos.has(estado) ? 'open' : ''}>
          <summary><span class="punto ${g.clase}"></span>${g.titulo}<span class="grupo-n">${items.length}</span></summary>
          ${items.map(tarjetaReporte).join('')}
        </details>`;
    }).join('');

    $('lista-reportes').innerHTML = html || mensaje(tickets.length ? 'No hay reportes con esos filtros.' : 'Todavía no hay reportes.');
  }

  $('lista-reportes').addEventListener('click', e => {
    const resumen = e.target.closest('summary');
    if (!resumen) return;
    const d = resumen.parentElement;
    const abrira = !d.open;
    if (d.matches('.grupo')) abrira ? gruposAbiertos.add(d.dataset.grupo) : gruposAbiertos.delete(d.dataset.grupo);
    if (d.matches('.reporte')) abrira ? reportesAbiertos.add(d.dataset.id) : reportesAbiertos.delete(d.dataset.id);
  });

  document.querySelectorAll('.contador').forEach(b => b.addEventListener('click', () => {
    estadoActivo = b.dataset.estado;
    pintarTickets();
  }));

  $('filtro-texto').addEventListener('input', pintarTickets);
  $('filtro-categoria').addEventListener('change', pintarTickets);

  $('lista-reportes').addEventListener('change', async e => {
    if (!e.target.matches('.status-select')) return;
    try {
      await api(`/tickets/${encodeURIComponent(e.target.dataset.id)}`, 'PUT', { estado: e.target.value });
      reportesAbiertos.add(String(e.target.dataset.id));
      gruposAbiertos.add(e.target.value);
      mostrarToast('Estado actualizado', 'ok');
    } catch (error) {
      mostrarToast(error.message, 'error');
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
      mostrarToast('Para un bazar captura la cuota y la fecha límite de pago.', 'error');
      return;
    }
    const datos = { id: id || Date.now().toString(), featured: $('event-featured').checked };
    for (const [clave, campo] of Object.entries(campos)) datos[clave] = $(campo).value;
    try {
      await api(id ? `/events/${encodeURIComponent(id)}` : '/events', id ? 'PUT' : 'POST', datos);
      mostrarToast(id ? 'Actividad actualizada' : 'Actividad creada con éxito', 'ok');
      limpiarFormulario();
      await cargarEventos();
    } catch (error) {
      mostrarToast(error.message, 'error');
    }
  });

  $('events-table-body').addEventListener('click', async e => {
    const { editar, borrar } = e.target.dataset;
    if (editar) {
      const ev = eventos.find(x => String(x.id) === editar);
      if (!ev) return;
      const valores = {
        ...ev,
        desc: ev.description,
        image: ev.image_url || '',
        paymentDeadline: ev.payment_deadline
      };
      for (const [clave, campo] of Object.entries(campos)) $(campo).value = valores[clave] ?? '';
      $('event-id').value = ev.id;
      $('event-featured').checked = Boolean(ev.is_featured);
      $('form-title').textContent = 'Editar Actividad';
      $('btn-cancel').style.display = 'inline-flex';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (borrar && confirm('¿Borrar esta actividad permanentemente?')) {
      try {
        await api(`/events/${encodeURIComponent(borrar)}`, 'DELETE');
        mostrarToast('Actividad eliminada', 'ok');
        await cargarEventos();
      } catch (error) {
        mostrarToast(error.message, 'error');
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

  // ========== USUARIOS ==========
  const ROLES = { super_admin: 'Super admin', staff_admin: 'Staff', expositor: 'Expositor', colono: 'Colono' };
  const ETIQUETAS = { active: 'Activo', inactive: 'Inactivo', suspended: 'Suspendido', pending: 'Pendiente' };
  const usuariosAbiertos = new Set();
  let catalogo = [];

  function controlesUsuario(u) {
    const esStaff = u.role === 'staff_admin';
    const marcados = esStaff ? u.permisos : catalogo.map(p => p.clave);
    return `
      <div class="campo-rol">
        <label class="campo">Rol
          <select data-rol>
            ${Object.entries(ROLES).map(([v, n]) => `<option value="${v}" ${u.role === v ? 'selected' : ''}>${n}</option>`).join('')}
          </select>
        </label>
      </div>
      <fieldset class="permisos" data-permisos ${esStaff ? '' : 'hidden'}>
        <legend>Permisos de esta persona del staff</legend>
        ${catalogo.map(p => `
          <label class="permiso">
            <input type="checkbox" value="${esc(p.clave)}" ${marcados.includes(p.clave) ? 'checked' : ''}>
            <span><strong>${esc(p.nombre)}</strong><small>${esc(p.descripcion)}</small></span>
          </label>`).join('')}
      </fieldset>
      <div class="acciones">
        <button class="btn btn-primary btn-sm" data-guardar="${esc(u.id)}" data-rol-actual="${esc(u.role)}">Guardar cambios</button>
        <button class="action-btn ${u.status === 'active' ? 'btn-delete' : 'btn-edit'}"
          data-id="${esc(u.id)}" data-nuevo="${u.status === 'active' ? 'suspended' : 'active'}">
          ${u.status === 'active' ? 'Suspender' : 'Activar'}
        </button>
        <button class="action-btn btn-delete" data-eliminar="${esc(u.id)}" data-correo="${esc(u.email)}">Eliminar</button>
      </div>`;
  }

  function tarjetaUsuario(u) {
    const yo = String(u.id) === String(usuario.id);
    const nombre = `${u.first_name} ${u.last_name || ''}`.trim();
    return `
      <details class="usuario" data-id="${esc(u.id)}" ${usuariosAbiertos.has(String(u.id)) ? 'open' : ''}>
        <summary>
          <span class="avatar">${esc((u.first_name || '?').trim().charAt(0).toUpperCase())}</span>
          <span class="usuario-info"><strong>${esc(nombre)}${yo ? ' (tú)' : ''}</strong><small>${esc(u.email)}</small></span>
          <span class="usuario-etiquetas">
            <span class="etiqueta">${esc(ROLES[u.role] || u.role)}</span>
            <span class="etiqueta ${u.status === 'active' ? 'e-activo' : 'e-inactivo'}">${esc(ETIQUETAS[u.status] || u.status || 'Sin estado')}</span>
          </span>
        </summary>
        <div class="usuario-cuerpo">
          <ul class="datos">
            <li><span>Teléfono</span>${esc(u.phone || 'N/A')}</li>
            <li><span>Rol</span>${esc(ROLES[u.role] || u.role)}</li>
            <li><span>Estado</span>${esc(ETIQUETAS[u.status] || u.status || 'Sin estado')}</li>
            <li><span>Registro</span>${esc(fecha(u.created_at))}</li>
            ${u.role === 'staff_admin' && !esSuper ? `<li><span>Permisos</span>${esc(u.permisos.length)} de ${esc(catalogo.length || 5)}</li>` : ''}
            ${u.role === 'super_admin' ? '<li><span>Permisos</span>Acceso total</li>' : ''}
          </ul>
          ${esSuper && !yo ? controlesUsuario(u) : ''}
        </div>
      </details>`;
  }

  async function cargarUsuarios() {
    if (!tiene('users_view')) return;
    let usuarios;
    try {
      if (esSuper && !catalogo.length) catalogo = await api('/auth/permisos');
      usuarios = await api('/auth/users');
    } catch (e) {
      $('lista-usuarios').innerHTML = mensaje(e.message);
      return;
    }
    $('lista-usuarios').innerHTML = usuarios.map(tarjetaUsuario).join('') || mensaje('No hay usuarios.');
  }

  $('lista-usuarios').addEventListener('click', async e => {
    const resumen = e.target.closest('summary');
    if (resumen) {
      const d = resumen.parentElement;
      d.open ? usuariosAbiertos.delete(d.dataset.id) : usuariosAbiertos.add(d.dataset.id);
      return;
    }
    const { id, nuevo, eliminar, correo, guardar, rolActual } = e.target.dataset;
    try {
      if (guardar) {
        const tarjeta = e.target.closest('.usuario');
        const rol = tarjeta.querySelector('[data-rol]').value;
        if (rol !== rolActual) await api(`/auth/users/${encodeURIComponent(guardar)}`, 'PUT', { role: rol });
        if (rol === 'staff_admin') {
          const marcados = [...tarjeta.querySelectorAll('[data-permisos] input:checked')].map(i => i.value);
          await api(`/auth/users/${encodeURIComponent(guardar)}/permisos`, 'PUT', { permisos: marcados });
        }
        await cargarUsuarios();
        mostrarToast('Cambios guardados', 'ok');
      } else if (eliminar && confirm(`¿Eliminar definitivamente la cuenta ${correo}?`)) {
        await api(`/auth/users/${encodeURIComponent(eliminar)}`, 'DELETE');
        mostrarToast('Usuario eliminado', 'ok');
        await cargarUsuarios();
      } else if (id) {
        await api(`/auth/users/${encodeURIComponent(id)}`, 'PUT', { status: nuevo });
        mostrarToast(nuevo === 'active' ? 'Usuario activado' : 'Usuario suspendido', 'ok');
        await cargarUsuarios();
      }
    } catch (error) {
      mostrarToast(error.message, 'error');
    }
  });

  $('lista-usuarios').addEventListener('change', e => {
    if (!e.target.matches('[data-rol]')) return;
    e.target.closest('.usuario').querySelector('[data-permisos]').hidden = e.target.value !== 'staff_admin';
  });

  $('user-form').addEventListener('submit', async e => {
    e.preventDefault();
    const aviso = $('mensaje-usuario');
    const rol = $('user-role').value;
    let permisosNuevo;
    if (rol === 'staff_admin') {
      permisosNuevo = [...document.querySelectorAll('#permisos-nuevo-lista input:checked')].map(i => i.value);
      if (!permisosNuevo.length && !confirm('Esta persona no tendrá acceso a ninguna sección del panel. ¿Continuar?')) return;
    }
    try {
      await api('/auth/register', 'POST', {
        first_name: $('user-first-name').value,
        last_name: $('user-last-name').value,
        email: $('user-email').value,
        phone: $('user-phone').value,
        password: $('user-password').value,
        role: rol,
        permisos: permisosNuevo
      });
      aviso.textContent = '✅ Usuario creado con éxito';
      aviso.style.color = 'var(--success-text)';
      $('user-form').reset();
      actualizarRolNuevo();
      mostrarToast('Usuario creado con éxito', 'ok');
      await cargarUsuarios();
    } catch (error) {
      aviso.textContent = error.message;
      aviso.style.color = 'var(--danger-text)';
    }
  });

  const DESCRIPCION_ROL = {
    colono: '<b>Colono:</b> envía reportes y consulta las actividades. No entra al panel.',
    expositor: '<b>Expositor:</b> ve los bazares abiertos y paga su lugar en línea. No entra al panel.',
    staff_admin: '<b>Staff:</b> entra al panel, pero solo a lo que marques en los permisos.',
    super_admin: '<b>Super admin:</b> acceso total, incluidos usuarios y permisos.'
  };

  function actualizarRolNuevo() {
    const rol = $('user-role').value;
    $('descripcion-rol').innerHTML = DESCRIPCION_ROL[rol] || '';
    $('permisos-nuevo').hidden = !(rol === 'staff_admin' && esSuper);
  }
  $('user-role').addEventListener('change', actualizarRolNuevo);

  // ========== PESTAÑAS ==========
  const PESTANAS = {
    reportes: { permisos: ['tickets'], cargar: cargarTickets },
    actividades: { permisos: ['events'], cargar: cargarEventos },
    pagos: { permisos: ['payments'], cargar: cargarPagos },
    usuarios: { permisos: ['users_view', 'users_create'], cargar: cargarUsuarios }
  };
  const disponibles = Object.keys(PESTANAS).filter(n => tiene(...PESTANAS[n].permisos));

  function ver(nombre) {
    document.querySelectorAll('[data-seccion]').forEach(s => { s.hidden = s.dataset.seccion !== nombre; });
    document.querySelectorAll('[data-ver]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ver === nombre));
    PESTANAS[nombre].cargar();
  }

  document.querySelectorAll('[data-ver]').forEach(b => {
    b.hidden = !disponibles.includes(b.dataset.ver);
    b.addEventListener('click', () => ver(b.dataset.ver));
  });

  if (!esSuper) { $('opcion-staff').remove(); $('opcion-super').remove(); }
  if (esSuper) {
    try {
      catalogo = await api('/auth/permisos');
      $('permisos-nuevo-lista').innerHTML = catalogo.map(p => `
        <label class="permiso">
          <input type="checkbox" value="${esc(p.clave)}" checked>
          <span><strong>${esc(p.nombre)}</strong><small>${esc(p.descripcion)}</small></span>
        </label>`).join('');
    } catch (error) {
      $('permisos-nuevo-lista').textContent = error.message;
    }
  }
  actualizarRolNuevo();
  $('card-crear-usuario').hidden = !tiene('users_create');
  $('card-lista-usuarios').hidden = !tiene('users_view');

  if (disponibles.length) {
    ver(disponibles[0]);
  } else {
    $('sin-permisos').hidden = false;
  }
});
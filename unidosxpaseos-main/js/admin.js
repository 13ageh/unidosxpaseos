document.addEventListener("DOMContentLoaded", async () => {
  
  // ==========================================
  // 1. LÓGICA DE CERRAR SESIÓN
  // ==========================================
  const btnLogout = document.getElementById('btn-logout');
  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      localStorage.removeItem('paseos_token');
      localStorage.removeItem('paseos_user');
      window.location.href = 'index.html';
    });
  }

  // ==========================================
  // 2. CONFIGURACIÓN DE LA API
  // ==========================================
  // Apuntamos al backend en la nube de Hostinger
  const BASE_API_URL = 'https://api.unidosxpaseos.com.mx/api'; // <--- AQUÍ EL CAMBIO CUANDO SUBAS A HOSTINGER, PON LA URL DE TU BACKEND
  const EVENTS_API_URL = `${BASE_API_URL}/events`;
  const TICKETS_API_URL = `${BASE_API_URL}/tickets`;

  // Elementos del DOM para Eventos
  const form = document.getElementById('event-form');
  const tableBody = document.getElementById('events-table-body');
  const formTitle = document.getElementById('form-title');
  const btnCancel = document.getElementById('btn-cancel');

  // Elementos del DOM para Tickets
  const ticketsTableBody = document.getElementById('tickets-table-body');

  // Cargar ambas tablas al iniciar
  if (tableBody) await renderEventsTable();
  if (ticketsTableBody) await renderTicketsTable();

  // ==========================================
  // 3. MANEJAR EL ENVÍO (Crear o Editar Evento)
  // ==========================================
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const id = document.getElementById('event-id').value;
      const eventData = {
        id: id || Date.now().toString(),
        title: document.getElementById('event-title').value,
        tag: document.getElementById('event-tag').value,
        dateDay: document.getElementById('event-day').value,
        dateMonth: document.getElementById('event-month').value,
        location: document.getElementById('event-location').value,
        time: document.getElementById('event-time').value,
        desc: document.getElementById('event-desc').value,
        image: document.getElementById('event-image').value,
        featured: document.getElementById('event-featured').checked
      };

      try {
        let response;
        if (id) {
          response = await fetch(`${EVENTS_API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(eventData)
          });
        } else {
          response = await fetch(EVENTS_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(eventData)
          });
        }

        if (response.ok) {
          alert(id ? 'Actividad actualizada' : 'Actividad creada con éxito');
          resetForm();
          await renderEventsTable();
        } else {
          alert('Error al guardar en la base de datos');
        }
      } catch (error) {
        console.error("Error de conexión:", error);
        alert('No se pudo conectar con el servidor de Hostinger.');
      }
    });
  }

  if (btnCancel) btnCancel.addEventListener('click', resetForm);

  // ==========================================
  // 4. PINTAR LA TABLA DE EVENTOS (Leer de la API)
  // ==========================================
  async function renderEventsTable() {
    try {
      const response = await fetch(EVENTS_API_URL);
      const events = await response.json();
      
      tableBody.innerHTML = '';

      if(events.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;">No hay actividades registradas en la base de datos.</td></tr>';
        return;
      }

      events.forEach(event => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${event.dateDay} ${event.dateMonth}</td>
          <td><strong>${event.title}</strong></td>
          <td>${event.tag}</td>
          <td>${event.is_featured ? '✅ Sí' : '❌ No'}</td>
          <td>
            <button class="action-btn btn-edit" onclick="editEvent('${event.id}')">Editar</button>
            <button class="action-btn btn-delete" onclick="removeEvent('${event.id}')">Borrar</button>
          </td>
        `;
        tableBody.appendChild(tr);
      });
    } catch (error) {
      console.error(error);
      tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:red;">Error de conexión con el servidor.</td></tr>';
    }
  }

  // ==========================================
  // 5. CARGAR DATOS EN EL FORMULARIO (Editar Evento)
  // ==========================================
  window.editEvent = async function(id) {
    try {
      const response = await fetch(EVENTS_API_URL);
      const events = await response.json();
      const event = events.find(e => e.id === id);
      if (!event) return;

      document.getElementById('event-id').value = event.id;
      document.getElementById('event-title').value = event.title;
      document.getElementById('event-tag').value = event.tag;
      document.getElementById('event-day').value = event.dateDay;
      document.getElementById('event-month').value = event.dateMonth;
      document.getElementById('event-location').value = event.location;
      document.getElementById('event-time').value = event.time;
      document.getElementById('event-desc').value = event.description;
      document.getElementById('event-image').value = event.image_url || '';
      document.getElementById('event-featured').checked = event.is_featured === 1 || event.is_featured === true;

      formTitle.textContent = 'Editar Actividad';
      btnCancel.style.display = 'inline-block';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      console.error(error);
    }
  }

  // ==========================================
  // 6. BORRAR EVENTO (Delete a la API)
  // ==========================================
  window.removeEvent = async function(id) {
    if (confirm('¿Estás seguro de que quieres borrar esta actividad permanentemente?')) {
      try {
        const response = await fetch(`${EVENTS_API_URL}/${id}`, { method: 'DELETE' });
        if (response.ok) {
          alert('Actividad borrada');
          await renderEventsTable();
        }
      } catch (error) {
        console.error("Error al borrar:", error);
      }
    }
  }

  // ==========================================
  // 7. LIMPIAR FORMULARIO DE EVENTOS
  // ==========================================
  function resetForm() {
    form.reset();
    document.getElementById('event-id').value = '';
    formTitle.textContent = 'Crear Nueva Actividad';
    btnCancel.style.display = 'none';
  }

   // ==========================================
  // 8. PINTAR LA TABLA DE TICKETS (CRM)
  // ==========================================
  async function renderTicketsTable() {
    if (!ticketsTableBody) return;

    try {
      const response = await fetch(TICKETS_API_URL);
      const tickets = await response.json();
      
      ticketsTableBody.innerHTML = '';

      if(tickets.length === 0) {
        ticketsTableBody.innerHTML = '<tr><td colspan="8" style="text-align:center;">No hay tickets registrados en la base de datos.</td></tr>';
        return;
      }

      tickets.forEach(ticket => {
        const tr = document.createElement('tr');
        
        // Formatear fecha (usando created_at de tu tabla)
        const fecha = ticket.created_at ? new Date(ticket.created_at).toLocaleString() : 'N/A';
        
        // Colores según el estado (Ajustado a los valores de tu tabla)
        let colorEstado = 'black';
        if (ticket.status === 'Abierto') colorEstado = '#D32F2F'; // Rojo
        if (ticket.status === 'En Proceso') colorEstado = '#F57C00'; // Naranja
        if (ticket.status === 'Cerrado') colorEstado = '#388E3C'; // Verde

        // Si no hay teléfono, mostramos 'N/A'
        const telefono = ticket.telefono ? ticket.telefono : 'N/A';
        
        // Si no hay origen en la BD, asumimos 'WEB'
        const origen = ticket.origen ? ticket.origen.toUpperCase() : 'WEB';

        tr.innerHTML = `
          <td>${ticket.id}</td>
          <td>${fecha}</td>
          <td><strong>${origen}</strong></td>
          <td>${telefono}</td>
          <td><strong>${ticket.title}</strong></td>
          <td>${ticket.description}</td>
          <td style="color: ${colorEstado}; font-weight: bold;">${ticket.status.toUpperCase()}</td>
          <td>
            <select class="status-select" onchange="cambiarEstadoTicket(${ticket.id}, this.value)">
              <option value="Abierto" ${ticket.status === 'Abierto' ? 'selected' : ''}>Abierto</option>
              <option value="En Proceso" ${ticket.status === 'En Proceso' ? 'selected' : ''}>En Proceso</option>
              <option value="Cerrado" ${ticket.status === 'Cerrado' ? 'selected' : ''}>Cerrado</option>
            </select>
          </td>
        `;
        ticketsTableBody.appendChild(tr);
      });
    } catch (error) {
      console.error(error);
      ticketsTableBody.innerHTML = '<tr><td colspan="8" style="text-align:center; color:red;">Error de conexión con el servidor.</td></tr>';
    }
  }

  // ==========================================
  // 9. CAMBIAR ESTADO DEL TICKET (Update a la API)
  // ==========================================
  window.cambiarEstadoTicket = async function(id, nuevoEstado) {
    try {
      const response = await fetch(`${TICKETS_API_URL}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: nuevoEstado })
      });

      if (response.ok) {
        // Recargamos la tabla para que el color del estado se actualice visualmente
        await renderTicketsTable(); 
      } else {
        alert('Error al actualizar el estado en la base de datos');
      }
    } catch (error) {
      console.error("Error de conexión:", error);
      alert('No se pudo conectar con el servidor.');
    }
  }
  // ==========================================
  // 10. ACTUALIZACIÓN AUTOMÁTICA (Opcional)
  // ==========================================
  // Refresca la tabla de tickets cada 30 segundos para ver los de WhatsApp en vivo
  if (ticketsTableBody) {
    setInterval(renderTicketsTable, 30000);
  }

   // ==========================================
  // 11. CREAR NUEVOS USUARIOS (Solo Admin)
  // ==========================================
  const userForm = document.getElementById('user-form');
  const mensajeUsuario = document.getElementById('mensaje-usuario');

  if (userForm) {
    userForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const datosUsuario = {
        first_name: document.getElementById('user-first-name').value.trim(),
        last_name: document.getElementById('user-last-name').value.trim(),
        email: document.getElementById('user-email').value.trim(),
        phone: document.getElementById('user-phone').value.trim(),
        password: document.getElementById('user-password').value,
        role: document.getElementById('user-role').value
      };

      try {
        const response = await fetch(`${BASE_API_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(datosUsuario)
        });

        const data = await response.json();

        if (response.ok) {
          mensajeUsuario.style.color = '#388E3C'; 
          mensajeUsuario.textContent = `✅ ${data.message}`;
          userForm.reset(); 
        } else {
          mensajeUsuario.style.color = '#D32F2F'; 
          mensajeUsuario.textContent = `❌ Error: ${data.error}`;
        }
      } catch (error) {
        console.error("Error de conexión:", error);
        mensajeUsuario.style.color = '#D32F2F';
        mensajeUsuario.textContent = '❌ No se pudo conectar con el servidor.';
      }
    });
  }
    // ==========================================
  // 12. GESTIÓN DE USUARIOS REGISTRADOS
  // ==========================================
  const usersTableBody = document.getElementById('users-table-body');

  // Cargar usuarios al iniciar
  if (usersTableBody) await renderUsersTable();

  async function renderUsersTable() {
    try {
      // Usamos la nueva ruta que creamos en el backend
      const response = await fetch(`${BASE_API_URL}/auth/users`);
      const users = await response.json();
      
      usersTableBody.innerHTML = '';

      if(users.length === 0) {
        usersTableBody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No hay usuarios registrados.</td></tr>';
        return;
      }

      users.forEach(user => {
        const tr = document.createElement('tr');
        
        // Colores para el estado
        let colorStatus = 'black';
        if (user.status === 'active') colorStatus = '#388E3C'; // Verde
        if (user.status === 'suspended') colorStatus = '#D32F2F'; // Rojo
        if (user.status === 'inactive') colorStatus = '#F57C00'; // Naranja

        // Nombre completo
        const fullName = `${user.first_name} ${user.last_name || ''}`.trim();

        tr.innerHTML = `
          <td><strong>${fullName}</strong></td>
          <td>${user.email}</td>
          <td>${user.phone || 'N/A'}</td>
          <td>
            <select class="status-select" onchange="cambiarRolUsuario('${user.id}', this.value)">
              <option value="vecino" ${user.role === 'vecino' ? 'selected' : ''}>Vecino</option>
              <option value="staff_admin" ${user.role === 'staff_admin' ? 'selected' : ''}>Staff Admin</option>
              <option value="super_admin" ${user.role === 'super_admin' ? 'selected' : ''}>Super Admin</option>
            </select>
          </td>
          <td style="color: ${colorStatus}; font-weight: bold;">${user.status.toUpperCase()}</td>
          <td>
            ${user.status === 'active' 
              ? `<button class="action-btn btn-delete" onclick="cambiarEstadoUsuario('${user.id}', 'suspended')">Suspender</button>`
              : `<button class="action-btn btn-edit" onclick="cambiarEstadoUsuario('${user.id}', 'active')">Activar</button>`
            }
          </td>
        `;
        usersTableBody.appendChild(tr);
      });
    } catch (error) {
      console.error(error);
      usersTableBody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:red;">Error de conexión con el servidor.</td></tr>';
    }
  }

  // Cambiar el Rol del usuario
  window.cambiarRolUsuario = async function(id, nuevoRol) {
    try {
      const response = await fetch(`${BASE_API_URL}/auth/users/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: nuevoRol })
      });

      if (response.ok) {
        // No recargamos toda la tabla para no perder el foco, pero mostramos un aviso
        console.log('Rol actualizado');
      } else {
        alert('Error al actualizar el rol');
        await renderUsersTable(); // Revertir visualmente si falla
      }
    } catch (error) {
      console.error(error);
    }
  }

  // Suspender o Activar usuario
  window.cambiarEstadoUsuario = async function(id, nuevoEstado) {
    const accion = nuevoEstado === 'active' ? 'activar' : 'suspender';
    if (!confirm(`¿Estás seguro de que quieres ${accion} a este usuario?`)) return;

    try {
      const response = await fetch(`${BASE_API_URL}/auth/users/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nuevoEstado })
      });

      if (response.ok) {
        await renderUsersTable(); // Recargar tabla para ver el cambio de botón
      } else {
        alert('Error al actualizar el estado');
      }
    } catch (error) {
      console.error(error);
    }
  }
});
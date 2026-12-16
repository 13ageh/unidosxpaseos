import { initModals } from './modules/modals.js';
import { montarMenuUsuario, usuarioActual } from './perfil.js';
import { initMobileMenu } from './modules/mobileMenu.js';
import { initScrollAnimations } from './modules/animations.js';
import { renderEvents } from './modules/render.js';

document.addEventListener("DOMContentLoaded", async () => {
  
  // ==========================================
  // 1. INICIALIZAR MÓDULOS (Menús, modales, etc.)
  // ==========================================
  initModals();

  // Si la persona ya inició sesión, en lugar de "Iniciar sesión" ve su nombre
  const acciones = document.querySelector('.nav-actions');
  const sesion = usuarioActual();
  if (acciones && localStorage.getItem('paseos_token') && sesion.name) {
    acciones.innerHTML = '<div id="menu-usuario"></div>';
    const panel = { super_admin: 'admin.html', staff_admin: 'admin.html', expositor: 'expositor.html' }[sesion.role];
    montarMenuUsuario(document.getElementById('menu-usuario'), {
      enlaces: panel ? [{ texto: 'Mi panel', href: panel }] : []
    });
  }
  initMobileMenu();
  initScrollAnimations();
  renderEvents(); 

  // ==========================================
  // 2. LÓGICA PARA ENVIAR TICKETS DESDE LA WEB
  // ==========================================
  const formTicket = document.getElementById('form-ticket');
  const mensajeTicket = document.getElementById('mensaje-ticket');

  if (formTicket) {
      formTicket.addEventListener('submit', async (e) => {
          e.preventDefault();

          const datos = {
              telefono: document.getElementById('telefono').value.trim(),
              categoria: document.getElementById('categoria').value,
              asunto: document.getElementById('asunto').value.trim(),
              descripcion: document.getElementById('descripcion').value.trim()
          };

          const btnSubmit = formTicket.querySelector('button[type="submit"]');
          const textoOriginal = btnSubmit.textContent;
          btnSubmit.textContent = 'Enviando...';
          btnSubmit.disabled = true;

          try {
              const respuesta = await fetch('https://api.unidosxpaseos.com.mx/api/tickets', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(datos)
              });

              if (respuesta.ok) {
                  mensajeTicket.style.color = '#388E3C';
                  mensajeTicket.textContent = '✅ ¡Reporte enviado con éxito! Ticket creado.';
                  formTicket.reset();
              } else {
                  throw new Error('Error en el servidor');
              }
          } catch (error) {
              console.error(error);
              mensajeTicket.style.color = '#D32F2F';
              mensajeTicket.textContent = '❌ Hubo un error al enviar el reporte. Intenta de nuevo más tarde.';
          } finally {
              btnSubmit.textContent = textoOriginal;
              btnSubmit.disabled = false;
          }
      });
  }

  // ==========================================
  // 3. CARGAR EL EVENTO DESTACADO EN LA TARJETA HERO
  // ==========================================
  try {
      const response = await fetch('https://api.unidosxpaseos.com.mx/api/events');
      const events = await response.json();

      // Buscar el evento que esté marcado como destacado
      const featuredEvent = events.find(event => event.is_featured === 1 || event.is_featured === true);

      if (featuredEvent) {
          document.getElementById('hero-event-title').textContent = featuredEvent.title;
          document.getElementById('hero-event-date').textContent = `📅 ${featuredEvent.dateDay} de ${featuredEvent.dateMonth}`;
          // Asegurarse de leer la propiedad correcta (desc o description)
          document.getElementById('hero-event-desc').textContent = featuredEvent.description || featuredEvent.desc;
      } else {
          console.log("No se encontró ningún evento destacado en la base de datos.");
      }
  } catch (error) {
      console.error("Error al cargar el evento destacado:", error);
  }

});
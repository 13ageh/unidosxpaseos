import { initModals } from './modules/modals.js';
import { montarMenuUsuario, usuarioActual } from './perfil.js';
import { initMobileMenu } from './modules/mobileMenu.js';
import { initScrollAnimations } from './modules/animations.js';
import { renderEvents } from './modules/render.js';
import { mostrarToast } from './modules/toast.js';

document.addEventListener('DOMContentLoaded', async () => {
  initModals();

  // Sesión iniciada: mostrar menú de usuario en lugar de botones
  const acciones = document.querySelector('.nav-actions');
  const sesion = usuarioActual();
  if (acciones && localStorage.getItem('paseos_token') && sesion.name) {
    acciones.innerHTML = '<div id="menu-usuario"></div>';
    const panel = {
      super_admin: 'admin.html',
      staff_admin: 'admin.html',
      expositor: 'expositor.html'
    }[sesion.role];
    montarMenuUsuario(document.getElementById('menu-usuario'), {
      enlaces: panel ? [{ texto: 'Mi panel', href: panel }] : []
    });
  }

  initMobileMenu();
  initScrollAnimations();
  renderEvents();

  // Resaltar enlace activo del navbar según sección visible
  const enlacesNav = [...document.querySelectorAll('.nav-links a[href^="#"]')];
  if ('IntersectionObserver' in window && enlacesNav.length) {
    const mapa = new Map(enlacesNav.map(a => [a.getAttribute('href').slice(1), a]));
    const observador = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        enlacesNav.forEach(a => a.classList.remove('active'));
        const activo = mapa.get(entry.target.id);
        if (activo) activo.classList.add('active');
      });
    }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });

    [...mapa.keys()].forEach(id => {
      const seccion = document.getElementById(id);
      if (seccion) observador.observe(seccion);
    });
  }

  // Formulario de reportes (tickets)
  const formTicket = document.getElementById('form-ticket');
  const mensajeTicket = document.getElementById('mensaje-ticket');

  if (formTicket) {
    formTicket.addEventListener('submit', async e => {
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

      if (mensajeTicket) mensajeTicket.textContent = '';

      try {
        const respuesta = await fetch('https://api.unidosxpaseos.com.mx/api/tickets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(datos)
        });

        if (respuesta.ok) {
          if (mensajeTicket) {
            mensajeTicket.style.color = 'var(--success-text)';
            mensajeTicket.textContent = '✅ ¡Reporte enviado con éxito! Ticket creado.';
          }
          mostrarToast('Reporte enviado con éxito', 'ok');
          formTicket.reset();
        } else {
          throw new Error('Error en el servidor');
        }
      } catch (error) {
        console.error(error);
        if (mensajeTicket) {
          mensajeTicket.style.color = 'var(--danger-text)';
          mensajeTicket.textContent = '❌ Hubo un error al enviar el reporte. Intenta de nuevo más tarde.';
        }
        mostrarToast('No se pudo enviar el reporte', 'error');
      } finally {
        btnSubmit.textContent = textoOriginal;
        btnSubmit.disabled = false;
      }
    });
  }

  // Modal de registro demo
  const formRegistro = document.getElementById('registro-form');
  if (formRegistro) {
    formRegistro.addEventListener('submit', e => {
      e.preventDefault();
      mostrarToast('Demo: Usuario registrado con éxito.', 'ok');
      formRegistro.reset();
      window.cerrarModal && window.cerrarModal('modal-registro');
    });
  }

  // Evento destacado en la tarjeta Hero
  try {
    const response = await fetch('https://api.unidosxpaseos.com.mx/api/events');
    const events = await response.json();

    const featuredEvent = events.find(event => event.is_featured === 1 || event.is_featured === true);

    if (featuredEvent) {
      document.getElementById('hero-event-title').textContent = featuredEvent.title;
      document.getElementById('hero-event-date').textContent = `📅 ${featuredEvent.dateDay} de ${featuredEvent.dateMonth}`;
      document.getElementById('hero-event-desc').textContent = featuredEvent.description || featuredEvent.desc;
    }
  } catch (error) {
    console.error('Error al cargar el evento destacado:', error);
  }
});
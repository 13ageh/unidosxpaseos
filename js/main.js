import { initModals } from './modules/modals.js';
import { initMobileMenu } from './modules/mobileMenu.js';
import { initScrollAnimations } from './modules/animations.js';
import { renderEvents } from './modules/render.js';

document.addEventListener("DOMContentLoaded", () => {
  // Ejecutamos todas las funciones modulares
  initModals();
  initMobileMenu();
  initScrollAnimations();
  renderEvents();
});
// Lógica para enviar tickets
document.addEventListener('DOMContentLoaded', () => {
    const formTicket = document.getElementById('form-ticket');
    const mensajeTicket = document.getElementById('mensaje-ticket');

    if (formTicket) {
        formTicket.addEventListener('submit', async (e) => {
            e.preventDefault();
            const datos = {
                telefono: document.getElementById('telefono').value.trim(),
                asunto: document.getElementById('asunto').value.trim(),
                descripcion: document.getElementById('descripcion').value.trim()
            };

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
                    throw new Error('Error');
                }
            } catch (error) {
                mensajeTicket.style.color = '#D32F2F';
                mensajeTicket.textContent = '❌ Hubo un error al enviar el reporte.';
            }
        });
    }
});

// ==========================================
// LÓGICA PARA ENVIAR TICKETS DESDE LA WEB
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    const formTicket = document.getElementById('form-ticket');
    const mensajeTicket = document.getElementById('mensaje-ticket');

    if (formTicket) {
        formTicket.addEventListener('submit', async (e) => {
            e.preventDefault(); // Evita que la página se recargue

            // 1. Recopilar los datos del formulario
            const datos = {
                telefono: document.getElementById('telefono').value.trim(),
                asunto: document.getElementById('asunto').value.trim(),
                descripcion: document.getElementById('descripcion').value.trim()
            };

            // Cambiar el botón para que el usuario sepa que está cargando
            const btnSubmit = formTicket.querySelector('button[type="submit"]');
            const textoOriginal = btnSubmit.textContent;
            btnSubmit.textContent = 'Enviando...';
            btnSubmit.disabled = true;

            try {
                // 2. Hacer la petición POST a tu API en Hostinger
                const respuesta = await fetch('https://api.unidosxpaseos.com.mx/api/tickets', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(datos)
                });

                if (respuesta.ok) {
                    // Éxito
                    mensajeTicket.style.color = '#388E3C'; // Verde
                    mensajeTicket.textContent = '✅ ¡Reporte enviado con éxito! Ticket creado.';
                    formTicket.reset(); // Limpiar el formulario
                } else {
                    // Error del servidor
                    throw new Error('Error en el servidor');
                }
            } catch (error) {
                // Error de red o código
                console.error(error);
                mensajeTicket.style.color = '#D32F2F'; // Rojo
                mensajeTicket.textContent = '❌ Hubo un error al enviar el reporte. Intenta de nuevo más tarde.';
            } finally {
                // Restaurar el botón
                btnSubmit.textContent = textoOriginal;
                btnSubmit.disabled = false;
            }
        });
    }
});
document.addEventListener('DOMContentLoaded', () => {
    const formTicket = document.getElementById('form-ticket');
    const mensajeTicket = document.getElementById('mensaje-ticket');

    if (formTicket) {
        formTicket.addEventListener('submit', async (e) => {
            e.preventDefault(); // Evita que la página se recargue

            // Recopilar datos del formulario
            const datos = {
                telefono: document.getElementById('telefono').value.trim(),
                asunto: document.getElementById('asunto').value.trim(),
                descripcion: document.getElementById('descripcion').value.trim()
            };

            try {
                // Hacer la petición POST a tu backend
                const respuesta = await fetch('http://localhost:3000/api/tickets', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(datos)
                });

                if (respuesta.ok) {
                    mensajeTicket.style.color = 'green';
                    mensajeTicket.textContent = '✅ ¡Reporte enviado con éxito! Ticket creado.';
                    formTicket.reset(); // Limpiar formulario
                } else {
                    throw new Error('Error al enviar el ticket');
                }
            } catch (error) {
                console.error(error);
                mensajeTicket.style.color = 'red';
                mensajeTicket.textContent = '❌ Hubo un error al enviar el reporte. Intenta de nuevo.';
            }
        });
    }
});
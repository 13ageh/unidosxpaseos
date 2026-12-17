function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}

function getRealDate(day, monthStr) {
  const months = { ENE: 0, FEB: 1, MAR: 2, ABR: 3, MAY: 4, JUN: 5, JUL: 6, AGO: 7, SEP: 8, OCT: 9, NOV: 10, DIC: 11 };

  if (!monthStr || months[monthStr.toUpperCase()] === undefined) {
    return new Date(8640000000000000);
  }

  const match = String(day).match(/\d+/);
  if (!match) {
    return new Date(8640000000000000);
  }

  const dayNum = parseInt(match[0], 10);
  const month = months[monthStr.toUpperCase()];
  const year = new Date().getFullYear();

  let eventDate = new Date(year, month, dayNum);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (eventDate < today) {
    eventDate.setFullYear(year + 1);
  }

  return eventDate;
}

export async function renderEvents() {
  const container = document.getElementById('activities-container');
  if (!container) return;

  try {
    const response = await fetch('https://api.unidosxpaseos.com.mx/api/events');
    const events = await response.json();

    const sortedEvents = events.map(e => ({
      ...e,
      realDate: getRealDate(e.dateDay, e.dateMonth)
    })).sort((a, b) => a.realDate - b.realDate);

    const heroTitle = document.getElementById('hero-event-title');
    const heroDate = document.getElementById('hero-event-date');
    const heroDesc = document.getElementById('hero-event-desc');

    const nextEvent = sortedEvents.length > 0 ? sortedEvents[0] : null;

    if (nextEvent && nextEvent.realDate.getTime() !== 8640000000000000) {
      if (heroTitle) {
        heroTitle.textContent = nextEvent.title;
        heroDate.textContent = `${nextEvent.dateDay} de ${nextEvent.dateMonth} · ${nextEvent.time}`;
        heroDesc.textContent = nextEvent.description;
      }
    } else {
      if (heroTitle) {
        heroTitle.textContent = 'No hay eventos próximos';
        heroDate.textContent = 'Mantente al pendiente';
        heroDesc.textContent = 'Pronto publicaremos nuevas actividades para la comunidad.';
      }
    }

    container.innerHTML = '';

    if (sortedEvents.length === 0) {
      container.innerHTML = '<p style="text-align:center; width:100%; color: var(--text-muted);">Próximamente habrá nuevas actividades.</p>';
      return;
    }

    container.innerHTML = sortedEvents.map(event => {
      const imgUrl = event.image_url || '';

      if (event.is_featured) {
        return `
          <article class="event-card event-featured">
            ${imgUrl ? `<div class="event-image">
              <img src="${esc(imgUrl)}" alt="${esc(event.title)}" loading="lazy" />
              <span class="event-date-badge"><strong>${esc(event.dateDay)}</strong> ${esc(event.dateMonth)}</span>
            </div>` : ''}
            <div class="event-content">
              <span class="event-tag">${esc(event.tag)}</span>
              <h3>${esc(event.title)}</h3>
              <div class="event-details">
                <p>📍 <strong>Ubicación:</strong> ${esc(event.location)}</p>
                <p>⏰ <strong>Horario:</strong> ${esc(event.time)}</p>
              </div>
              <p class="event-desc">${esc(event.description)}</p>
              <a href="#" class="btn btn-primary btn-sm" style="align-self: flex-start;">Ver detalles del evento</a>
            </div>
          </article>`;
      }

      return `
        <article class="event-card">
          <div class="event-content">
            <span class="event-tag">${esc(event.tag)}</span>
            <div class="event-header-row">
              <div class="event-date-small">
                <strong>${esc(event.dateDay)}</strong><span>${esc(event.dateMonth)}</span>
              </div>
              <h3>${esc(event.title)}</h3>
            </div>
            <p class="event-desc">${esc(event.description)}</p>
            <div class="event-details">
              <p>📍 <strong>Ubicación:</strong> ${esc(event.location)}</p>
              <p>⏰ <strong>Horario:</strong> ${esc(event.time)}</p>
            </div>
          </div>
        </article>`;
    }).join('');
  } catch (error) {
    console.error('Error cargando eventos:', error);
    if (container) {
      container.innerHTML = '<p style="text-align:center; width:100%; color: var(--danger-text);">Error al conectar con el servidor.</p>';
    }
  }
}
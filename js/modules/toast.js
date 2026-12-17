let contenedor;

export function mostrarToast(texto, tipo = 'info', duracion = 3600) {
  if (!contenedor) {
    contenedor = document.createElement('div');
    contenedor.className = 'toast-container';
    contenedor.setAttribute('aria-live', 'polite');
    document.body.appendChild(contenedor);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${tipo}`;

  const icono = document.createElement('span');
  icono.className = 'toast-icon';
  icono.textContent = tipo === 'ok' ? '✓' : tipo === 'error' ? '!' : 'i';

  const msg = document.createElement('span');
  msg.textContent = String(texto ?? '');

  toast.append(icono, msg);
  contenedor.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('saliendo');
    setTimeout(() => toast.remove(), 220);
  }, duracion);
}

window.mostrarToast = mostrarToast;
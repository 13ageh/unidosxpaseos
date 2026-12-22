const OJO_ABIERTO = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/>
  <circle cx="12" cy="12" r="3"/>
</svg>`;

const OJO_TACHADO = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/>
  <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/>
  <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/>
  <line x1="2" y1="2" x2="22" y2="22"/>
</svg>`;

export function initPasswordToggle() {
  if (document.documentElement.dataset.passwordToggleBound) return;
  document.documentElement.dataset.passwordToggleBound = '1';

  document.addEventListener('click', e => {
    const btn = e.target.closest('.toggle-password');
    if (!btn) return;
    e.preventDefault();

    const wrap = btn.closest('.password-field');
    const input = wrap?.querySelector('input');
    if (!input) return;

    const mostrar = input.type === 'password';
    input.type = mostrar ? 'text' : 'password';
    btn.innerHTML = mostrar ? OJO_TACHADO : OJO_ABIERTO;
    btn.setAttribute('aria-label', mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña');
    btn.setAttribute('title', mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña');
    btn.setAttribute('aria-pressed', String(mostrar));
  });
}

export function resetPasswordToggles(root = document) {
  root.querySelectorAll('.password-field input').forEach(input => {
    input.type = 'password';
  });
  root.querySelectorAll('.toggle-password').forEach(btn => {
    btn.innerHTML = OJO_ABIERTO;
    btn.setAttribute('aria-label', 'Mostrar contraseña');
    btn.setAttribute('title', 'Mostrar contraseña');
    btn.setAttribute('aria-pressed', 'false');
  });
}
/**
 * auth.js
 * ─────────────────────────────────────────────
 * Lógica de autenticación del Dashboard OCA
 * Maneja login, validación de rol y sesión
 * ─────────────────────────────────────────────
 */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('login-form');
  const btnLogin = document.getElementById('btn-login');
  const errorBox = document.getElementById('login-error');

  // Si ya está logueado como admin → ir al dashboard
  if (getToken()) {
    const user = getUser();
    if (user && (user.rol === 'admin' || user.rol === 'soporte')) {
      window.location.href = 'dashboard.html';
      return;
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email    = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) {
      showLoginError('Por favor completa todos los campos.');
      return;
    }

    btnLogin.disabled = true;
    btnLogin.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Ingresando...';
    hideLoginError();

    try {
      const data = await fetch(`${OCA_CONFIG.API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const res = await data.json();

      if (!data.ok) {
        throw new Error(res.detail || 'Credenciales incorrectas');
      }

      // Validar que sea admin o soporte
      if (!res.access_token) {
        throw new Error('Respuesta inválida del servidor');
      }

      // Guardar token
      localStorage.setItem('oca_token', res.access_token);

      // Obtener perfil para verificar rol
      //const perfil = await fetch(`${OCA_CONFIG.API_BASE}/auth/perfil?usuario_id=${res.usuario.id}`, {
        //headers: { 'Authorization': `Bearer ${res.access_token}` }
      //});
      const perfil = await fetch(`${OCA_CONFIG.API_BASE}/auth/perfil?usuario_id=${res.usuario.id}`);
      const perfilData = await perfil.json();

      if (!perfil.ok || !['admin', 'soporte'].includes(perfilData.rol)) {
        localStorage.removeItem('oca_token');
        throw new Error('Acceso denegado. Solo administradores y soporte pueden ingresar al dashboard.');
      }

      // Guardar datos del usuario
      localStorage.setItem('oca_user', JSON.stringify({
        id: res.usuario.id,
        email: res.usuario.email,
        nombre: perfilData.nombre_completo,
        rol: perfilData.rol,
        avatar: perfilData.avatar_url || null,
      }));

      // Redirigir al dashboard
      window.location.href = 'dashboard.html';

    } catch (err) {
      showLoginError(err.message);
      btnLogin.disabled = false;
      btnLogin.innerHTML = '<i class="fas fa-sign-in-alt"></i> Ingresar';
    }
  });

  function showLoginError(msg) {
    errorBox.textContent = msg;
    errorBox.style.display = 'block';
    errorBox.style.animation = 'shake .3s ease';
    setTimeout(() => errorBox.style.animation = '', 300);
  }

  function hideLoginError() {
    errorBox.style.display = 'none';
  }
});

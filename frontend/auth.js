const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const loginError = document.getElementById('loginError');
const registerError = document.getElementById('registerError');
const authTabs = document.querySelectorAll('.auth-tab-btn');

authTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const tabName = tab.dataset.tab;

    authTabs.forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');

    loginForm.classList.toggle('active', tabName === 'login');
    registerForm.classList.toggle('active', tabName === 'register');

    loginError.classList.add('hidden');
    registerError.classList.add('hidden');
  });
});

async function handleLogin(event) {
  event.preventDefault();

  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  loginError.classList.add('hidden');

  if (!email || !password) {
    loginError.textContent = 'Email y contraseña son requeridos';
    loginError.classList.remove('hidden');
    return;
  }

  try {
    const response = await fetch('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      loginError.textContent = data.error || 'Error al iniciar sesión';
      loginError.classList.remove('hidden');
      return;
    }

    // Guardar usuario en localStorage
    localStorage.setItem('user', JSON.stringify(data.user));

    // Redirigir al chat
    window.location.href = '/';
  } catch (error) {
    console.error('Error:', error);
    loginError.textContent = 'Error de conexión. Intenta de nuevo.';
    loginError.classList.remove('hidden');
  }
}

async function handleRegister(event) {
  event.preventDefault();

  const name = document.getElementById('registerName').value.trim();
  const email = document.getElementById('registerEmail').value.trim();
  const password = document.getElementById('registerPassword').value;
  const password2 = document.getElementById('registerPassword2').value;

  registerError.classList.add('hidden');

  if (!name || !email || !password || !password2) {
    registerError.textContent = 'Todos los campos son requeridos';
    registerError.classList.remove('hidden');
    return;
  }

  if (password !== password2) {
    registerError.textContent = 'Las contraseñas no coinciden';
    registerError.classList.remove('hidden');
    return;
  }

  if (password.length < 6) {
    registerError.textContent = 'La contraseña debe tener mínimo 6 caracteres';
    registerError.classList.remove('hidden');
    return;
  }

  try {
    const response = await fetch('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      registerError.textContent = data.error || 'Error al crear cuenta';
      registerError.classList.remove('hidden');
      return;
    }

    // Guardar usuario en localStorage
    localStorage.setItem('user', JSON.stringify(data.user));

    // Redirigir al chat
    window.location.href = '/';
  } catch (error) {
    console.error('Error:', error);
    registerError.textContent = 'Error de conexión. Intenta de nuevo.';
    registerError.classList.remove('hidden');
  }
}

loginForm.addEventListener('submit', handleLogin);
registerForm.addEventListener('submit', handleRegister);

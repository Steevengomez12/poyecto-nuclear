const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const USERS_FILE = path.join(__dirname, '..', '..', 'users.json');

function loadUsers() {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const data = fs.readFileSync(USERS_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error cargando usuarios:', err);
  }

  return { users: [] };
}

function saveUsers(data) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error guardando usuarios:', err);
    throw err;
  }
}

function hashPassword(password, salt) {
  return crypto
    .pbkdf2Sync(password, salt, 100000, 64, 'sha512')
    .toString('hex');
}

function generateSalt() {
  return crypto.randomBytes(16).toString('hex');
}

function validateEmail(email) {
  const studentRegex = /^[a-zA-Z0-9._-]+@gmail\.com$/i;
  const adminRegex = /^[a-zA-Z0-9._-]+@admin\.com$/i;

  if (studentRegex.test(email)) {
    return { valid: true, role: 'student' };
  }

  if (adminRegex.test(email)) {
    return { valid: true, role: 'teacher' };
  }

  return { valid: false, role: null };
}

function validatePassword(password) {
  if (!password || password.length < 6) {
    return { valid: false, error: 'Contraseña debe tener al menos 6 caracteres' };
  }

  return { valid: true };
}

function register(email, password, name) {
  const emailValidation = validateEmail(email);
  if (!emailValidation.valid) {
    return {
      success: false,
      error: 'El email debe ser @gmail.com para estudiantes o @admin.com para profesores'
    };
  }

  const passwordValidation = validatePassword(password);
  if (!passwordValidation.valid) {
    return { success: false, error: passwordValidation.error };
  }

  const data = loadUsers();

  // Verificar email duplicado
  if (data.users.some((user) => user.email.toLowerCase() === email.toLowerCase())) {
    return { success: false, error: 'El email ya está registrado' };
  }

  // Verificar contraseña duplicada
  const salt = generateSalt();
  const passwordHash = hashPassword(password, salt);

  if (
    data.users.some((user) => {
      const userHash = hashPassword(password, user.salt);
      return userHash === user.passwordHash;
    })
  ) {
    return { success: false, error: 'Esta contraseña ya está en uso. Elige una diferente' };
  }

  const userId = crypto.randomUUID();
  const newUser = {
    id: userId,
    name,
    email,
    role: emailValidation.role,
    salt,
    passwordHash,
    createdAt: new Date().toISOString()
  };

  data.users.push(newUser);
  saveUsers(data);

  return {
    success: true,
    user: {
      id: userId,
      name,
      email,
      role: emailValidation.role
    }
  };
}

function login(email, password) {
  const data = loadUsers();

  const user = data.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    return { success: false, error: 'Email o contraseña incorrectos' };
  }

  const passwordHash = hashPassword(password, user.salt);
  if (passwordHash !== user.passwordHash) {
    return { success: false, error: 'Email o contraseña incorrectos' };
  }

  return {
    success: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
}

function getUserById(userId) {
  const data = loadUsers();
  const user = data.users.find((u) => u.id === userId);

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

module.exports = {
  register,
  login,
  getUserById,
  validateEmail,
  validatePassword,
  loadUsers,
  saveUsers
};

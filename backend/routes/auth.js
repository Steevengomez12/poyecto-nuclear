const express = require('express');
const { register, login, getUserById, loadUsers } = require('../services/authService');
const { getEvaluationsByUser, getAllEvaluations } = require('../services/evaluationService');

const router = express.Router();

router.post('/register', (req, res) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password || !name) {
      res.status(400).json({ error: 'Email, contraseña y nombre son requeridos' });
      return;
    }

    const result = register(email, password, name);

    if (!result.success) {
      res.status(400).json({ error: result.error });
      return;
    }

    res.json(result);
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ error: 'Error al registrar usuario' });
  }
});

router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email y contraseña son requeridos' });
      return;
    }

    const result = login(email, password);

    if (!result.success) {
      res.status(401).json({ error: result.error });
      return;
    }

    res.json(result);
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
});

router.get('/profile/:userId', (req, res) => {
  try {
    const user = getUserById(req.params.userId);

    if (!user) {
      res.status(404).json({ error: 'Usuario no encontrado' });
      return;
    }

    res.json({ user });
  } catch (error) {
    console.error('Error obteniendo perfil:', error);
    res.status(500).json({ error: 'Error al obtener perfil' });
  }
});

router.get('/evaluations/my/:userId', (req, res) => {
  try {
    const evaluations = getEvaluationsByUser(req.params.userId);
    res.json({ evaluations });
  } catch (error) {
    console.error('Error obteniendo evaluaciones:', error);
    res.status(500).json({ error: 'Error al obtener evaluaciones' });
  }
});

router.get('/evaluations/all/:userId', (req, res) => {
  try {
    const user = getUserById(req.params.userId);

    if (!user || user.role !== 'teacher') {
      res.status(403).json({ error: 'Solo los profesores pueden ver todas las evaluaciones' });
      return;
    }

    const allEvaluations = getAllEvaluations();
    const usersData = loadUsers();
    const usersMap = {};

    usersData.users.forEach((u) => {
      usersMap[u.id] = u;
    });

    const enrichedEvaluations = allEvaluations.map((eval) => ({
      ...eval,
      studentName: usersMap[eval.userId]?.name || 'Usuario desconocido',
      studentEmail: usersMap[eval.userId]?.email || 'No disponible'
    }));

    res.json({ evaluations: enrichedEvaluations });
  } catch (error) {
    console.error('Error obteniendo evaluaciones:', error);
    res.status(500).json({ error: 'Error al obtener evaluaciones' });
  }
});

module.exports = router;

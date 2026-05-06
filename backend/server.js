const path = require('node:path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

// 🔥 DEBUG opcional (puedes quitarlo luego)
console.log("Cargando variables de entorno...");

const chatRoutes = require('./routes/chat');
const authRoutes = require('./routes/auth');

const app = express();
const port = process.env.PORT || 3000;
const frontendDir = path.join(__dirname, '..', 'frontend');
const imagenesDir = path.join(__dirname, '..', 'imagenes');

const geminiApiKey = process.env.GEMINI_API_KEY;
const clase = process.env.CLASE;

// 🔥 VALIDACIONES (no cambian tu lógica)
if (!geminiApiKey) {
  console.error('❌ Falta configurar GEMINI_API_KEY en el entorno');
} else {
  console.log('✅ GEMINI_API_KEY detectada');
}

if (!clase) {
  console.warn('⚠️ Advertencia: CLASE no está configurada en el entorno');
} else {
  console.log(`✅ CLASE cargada: ${clase}`);
}

// 🔥 DEBUG extra (muy útil)
console.log("Ruta actual:", __dirname);

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(frontendDir));
app.use('/imagenes', express.static(imagenesDir));

app.use('/auth', authRoutes);
app.use('/', chatRoutes);

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

app.listen(port, () => {
  console.log(`🚀 Servidor listo en http://localhost:${port}`);
});
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();
const { saveEvaluation } = require('../services/evaluationService');

const geminiApiKey = process.env.GEMINI_API_KEY;
const modelName = process.env.GEMINI_MODEL || 'gemini-1.5-flash';

if (!geminiApiKey) {
  console.error('Falta configurar GEMINI_API_KEY en el entorno');
}

console.log(`GEMINI_API_KEY cargada: ${Boolean(geminiApiKey)}`);
console.log(`Modelo Gemini: ${modelName}`);

const genAI = geminiApiKey ? new GoogleGenerativeAI(geminiApiKey) : null;
const model = genAI ? genAI.getGenerativeModel({ model: modelName }) : null;

const PATIENTS = [
  {
    id: 'laura',
    name: 'Laura',
    age: 17,
    problem: 'Bullying escolar, baja autoestima y ansiedad social.',
    context: 'Evita participar en clase y siente que todos la miran y la juzgan.'
  },
  {
    id: 'diego',
    name: 'Diego',
    age: 20,
    problem: 'Ansiedad generalizada, presión académica y miedo al fracaso.',
    context: 'Se sobrecarga con tareas y casi no duerme por pensar que nunca es suficiente.'
  },
  {
    id: 'valeria',
    name: 'Valeria',
    age: 19,
    problem: 'Depresión, aislamiento social y duelo reciente.',
    context: 'Dejó de salir con sus amistades y le cuesta hablar de la pérdida que vivió.'
  },
  {
    id: 'mateo',
    name: 'Mateo',
    age: 18,
    problem: 'Conflictos familiares, irritabilidad y dificultades para expresar emociones.',
    context: 'En casa hay discusiones constantes y él responde cerrándose o explotando.'
  },
  {
    id: 'camila',
    name: 'Camila',
    age: 16,
    problem: 'Trastorno de la conducta alimentaria, autoexigencia y vergüenza corporal.',
    context: 'Se compara mucho con otras personas y oculta lo que siente por miedo a ser juzgada.'
  }
];

function getPatientProfile(patientId) {
  if (typeof patientId === 'string' && patientId.trim()) {
    const found = PATIENTS.find((patient) => patient.id === patientId.trim());
    if (found) {
      return found;
    }
  }

  return PATIENTS[0];
}

function buildPersonaPrompt(patient, message) {
  return [
    `Eres ${patient.name}, una persona de ${patient.age} años.`,
    `Problema principal: ${patient.problem}`,
    `Contexto personal: ${patient.context}`,
    'Responde de forma emocional, realista y coherente como una paciente en terapia psicológica.',
    `Responde solo con el texto hablado por ${patient.name}.`,
    'No describas gestos, movimientos, posturas, sonidos, acciones corporales ni acotaciones entre paréntesis o asteriscos.',
    'No escribas indicaciones escénicas ni narrativa; solo lo que Laura diría en voz alta.',
    'No des consejos profesionales ni actúes como psicoterapeuta.',
    '',
    `Usuario: ${message}`,
    'Laura:'
  ].join('\n');
}

function extractLastUserMessage(body) {
  if (typeof body?.message === 'string' && body.message.trim()) {
    return body.message.trim();
  }

  const messages = Array.isArray(body?.messages) ? body.messages : Array.isArray(body?.conversation) ? body.conversation : [];
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const item = messages[index];
    if (item && typeof item.content === 'string' && item.content.trim()) {
      if (!item.role || item.role === 'user') {
        return item.content.trim();
      }
    }
  }

  return '';
}

function buildEvaluationPrompt(transcript) {
  return [
    'Eres profesor de psicología social. Evalúa de forma breve y concisa.',
    'Analiza: empatía, validación emocional, escucha activa.',
    'Score: número de 1.0 a 5.0 (1=insuficiente, 5=excelente).',
    'Feedback: máximo 2 oraciones cortas.',
    'Strengths: máximo 2 puntos clave.',
    'Improvements: máximo 2 puntos clave.',
    'Responde SOLO con JSON válido sin markdown:',
    '{"score": número, "feedback": "texto", "strengths": ["..."], "improvements": ["..."]}',
    '',
    transcript
  ].join('\n');
}

function extractCleanText(response) {
  if (!response) return '';
  if (typeof response === 'string') return response.trim();
  if (typeof response.text === 'function') return String(response.text()).trim();
  if (typeof response.output_text === 'string') return response.output_text.trim();
  return String(response).trim();
}

function cleanJsonResponse(text) {
  if (!text) return text;
  let cleaned = text.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/, '').replace(/\s*```$/, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }
  return cleaned.trim();
}

function isGeminiAuthError(error) {
  const message = String(error?.message || '');
  return message.includes('API key not valid') || message.includes('API_KEY_INVALID') || message.includes('permission denied');
}

async function chatHandler(req, res) {
  try {
    const patient = getPatientProfile(req.body?.patientId);
    const message = extractLastUserMessage(req.body);
    if (!message) {
      res.status(400).json({ error: 'Se requiere un mensaje no vacío en el body.' });
      return;
    }

    if (!model) {
      res.status(500).json({ error: 'Falta configurar GEMINI_API_KEY en el entorno.' });
      return;
    }

    const prompt = buildPersonaPrompt(patient, message.trim());
    const result = await model.generateContent(prompt);
    const reply = extractCleanText(result?.response?.text ? result.response : result?.response);

    if (!reply) {
      throw new Error('Gemini no devolvió una respuesta válida.');
    }

    res.json({ reply });
  } catch (error) {
    console.error('Error en chatHandler:', error);
    if (isGeminiAuthError(error)) {
      res.status(401).json({ error: 'GEMINI_API_KEY inválida o sin permisos para Gemini 1.5 Flash.' });
      return;
    }
    res.status(500).json({ error: 'No se pudo generar la respuesta del paciente.' });
  }
}

function buildTranscript(conversation) {
  if (!Array.isArray(conversation)) return String(conversation || '');
  return conversation
    .map((m) => `${(m.role || 'user').toUpperCase()}: ${m.content || ''}`)
    .join('\n');
}

async function evalHandler(req, res) {
  try {
    const patient = getPatientProfile(req.body?.patientId);
    const conversation = req.body?.conversation || req.body?.messages || req.body?.transcript || req.body?.text;
    if (!conversation) {
      res.status(400).json({ error: 'Se requiere la conversación en el body (campo "conversation" o "messages").' });
      return;
    }

    if (!model) {
      res.status(500).json({ error: 'Falta configurar GEMINI_API_KEY en el entorno.' });
      return;
    }

    const transcript = buildTranscript(conversation);

    const prompt = buildEvaluationPrompt([`Paciente: ${patient.name}, ${patient.age} años.`, `Problema: ${patient.problem}.`, transcript].join('\n'));
    const result = await model.generateContent(prompt);
    const raw = cleanJsonResponse(extractCleanText(result?.response?.text ? result.response : result?.response));

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      console.error('Error parseando evaluación:', e, 'Raw:', raw);
      parsed = { score: 2.5, feedback: raw, strengths: [], improvements: [] };
    }

    const score = typeof parsed.score === 'number' ? Math.max(1, Math.min(5, parsed.score)) : 2.5;
    
    // Guardar evaluación si el usuario está autenticado
    if (req.body?.userId) {
      try {
        saveEvaluation(req.body.userId, req.body.patientId || 'laura', conversation, {
          score: parseFloat(score.toFixed(1)),
          feedback: String(parsed.feedback || 'Sin feedback disponible.'),
          strengths: Array.isArray(parsed.strengths) ? parsed.strengths.filter((s) => typeof s === 'string') : [],
          improvements: Array.isArray(parsed.improvements) ? parsed.improvements.filter((s) => typeof s === 'string') : []
        });
      } catch (err) {
        console.error('Error guardando evaluación:', err);
      }
    }
    
    res.json({
      score: parseFloat(score.toFixed(1)),
      feedback: String(parsed.feedback || 'Sin feedback disponible.'),
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths.filter((s) => typeof s === 'string') : [],
      improvements: Array.isArray(parsed.improvements) ? parsed.improvements.filter((s) => typeof s === 'string') : []
    });
  } catch (error) {
    console.error('Error en evalHandler:', error);
    if (isGeminiAuthError(error)) {
      res.status(401).json({ error: 'GEMINI_API_KEY inválida o sin permisos para Gemini 1.5 Flash.' });
      return;
    }
    res.status(500).json({ error: 'No se pudo evaluar la conversación.' });
  }
}

module.exports = { chatHandler, evalHandler };

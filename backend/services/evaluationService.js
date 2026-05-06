const fs = require('node:fs');
const path = require('node:path');

const EVALUATIONS_FILE = path.join(__dirname, '..', '..', 'evaluations.json');

function loadEvaluations() {
  try {
    if (fs.existsSync(EVALUATIONS_FILE)) {
      const data = fs.readFileSync(EVALUATIONS_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error cargando evaluaciones:', err);
  }

  return { evaluations: [] };
}

function saveEvaluations(data) {
  try {
    fs.writeFileSync(EVALUATIONS_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error guardando evaluaciones:', err);
    throw err;
  }
}

function saveEvaluation(userId, patientId, conversation, result) {
  const data = loadEvaluations();

  const evaluation = {
    id: require('node:crypto').randomUUID(),
    userId,
    patientId,
    score: result.score,
    feedback: result.feedback,
    strengths: result.strengths,
    improvements: result.improvements,
    conversationLength: conversation.length,
    createdAt: new Date().toISOString()
  };

  data.evaluations.push(evaluation);
  saveEvaluations(data);

  return evaluation;
}

function getEvaluationsByUser(userId) {
  const data = loadEvaluations();
  return data.evaluations.filter((e) => e.userId === userId);
}

function getAllEvaluations() {
  const data = loadEvaluations();
  return data.evaluations;
}

module.exports = {
  saveEvaluation,
  getEvaluationsByUser,
  getAllEvaluations,
  loadEvaluations,
  saveEvaluations
};

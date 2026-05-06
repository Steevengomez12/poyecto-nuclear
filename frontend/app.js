const chatForm = document.getElementById('chatForm');
const messageInput = document.getElementById('messageInput');
const chatMessages = document.getElementById('chatMessages');
const evaluateBtn = document.getElementById('evaluateBtn');
const clearBtn = document.getElementById('clearBtn');
const patientSelect = document.getElementById('patientSelect');
const patientName = document.getElementById('patientName');
const patientAge = document.getElementById('patientAge');
const patientProblem = document.getElementById('patientProblem');
const patientContext = document.getElementById('patientContext');
const chatTitle = document.getElementById('chatTitle');
const statusText = document.getElementById('statusText');
const evaluationPanel = document.getElementById('evaluationPanel');
const evaluationFeedback = document.getElementById('evaluationFeedback');
const scoreBadge = document.getElementById('scoreBadge');
const strengthsList = document.getElementById('strengthsList');
const improvementsList = document.getElementById('improvementsList');
const userInfo = document.getElementById('userInfo');
const logoutBtn = document.getElementById('logoutBtn');

// Verificar autenticación
let currentUser = null;

function checkAuth() {
  const userJson = localStorage.getItem('user');

  if (!userJson) {
    window.location.href = '/login.html';
    return;
  }

  currentUser = JSON.parse(userJson);
  initializeApp();
}

function initializeApp() {
  displayUserInfo();
  setupLogout();
}

function displayUserInfo() {
  const roleLabel = currentUser.role === 'teacher' ? 'Profesor' : 'Estudiante';
  userInfo.innerHTML = `<span>${currentUser.name}</span><span class="user-role">${roleLabel}</span>`;
}

function setupLogout() {
  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('user');
    window.location.href = '/login.html';
  });
}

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

let conversation = [];
let currentPatient = PATIENTS[0];
const conversationsByPatient = {};

function getPatientById(patientId) {
  return PATIENTS.find((patient) => patient.id === patientId) || PATIENTS[0];
}

function renderPatientDetails() {
  patientName.textContent = currentPatient.name;
  patientAge.textContent = `${currentPatient.age} años`;
  patientProblem.textContent = currentPatient.problem;
  patientContext.textContent = currentPatient.context;
  chatTitle.textContent = `Chat con ${currentPatient.name}`;
}

function populatePatientSelect() {
  patientSelect.innerHTML = PATIENTS.map((patient) => {
    const label = `${patient.name} - ${patient.age} años`;
    return `<option value="${patient.id}">${label}</option>`;
  }).join('');

  patientSelect.value = currentPatient.id;
}

function saveConversation() {
  conversationsByPatient[currentPatient.id] = [...conversation];
}

function loadConversation(patientId) {
  if (patientId in conversationsByPatient) {
    conversation = [...conversationsByPatient[patientId]];
  } else {
    conversation = [];
  }
}

function renderConversation() {
  chatMessages.innerHTML = '';
  for (const msg of conversation) {
    renderMessage(msg.role, msg.content);
  }
}

function setCurrentPatient(patientId) {
  saveConversation();
  currentPatient = getPatientById(patientId);
  populatePatientSelect();
  renderPatientDetails();
  loadConversation(currentPatient.id);
  renderConversation();
  clearEvaluation();
  setStatus(`Chat con ${currentPatient.name}. ${conversation.length === 0 ? 'Escribe el primer mensaje.' : 'Continúa la conversación.'}`);
  messageInput.focus();
}

function setStatus(message) {
  statusText.textContent = message;
}

function scrollToBottom() {
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function createMessageElement(role, content) {
  const article = document.createElement('article');
  article.className = `message ${role}`;

  const meta = document.createElement('span');
  meta.className = 'meta';
  meta.textContent = role === 'user' ? 'Estudiante' : currentPatient.name;

  const paragraph = document.createElement('p');
  paragraph.textContent = content;

  article.append(meta, paragraph);
  return article;
}

function renderMessage(role, content) {
  chatMessages.appendChild(createMessageElement(role, content));
  scrollToBottom();
}

function clearEvaluation() {
  evaluationPanel.classList.add('hidden');
  evaluationFeedback.textContent = '';
  scoreBadge.textContent = '--';
  strengthsList.innerHTML = '';
  improvementsList.innerHTML = '';
}

function renderEvaluation(result) {
  evaluationPanel.classList.remove('hidden');
  evaluationFeedback.textContent = result.feedback || 'Sin feedback disponible.';
  scoreBadge.textContent = typeof result.score === 'number' ? `${result.score}/5` : '--';

  strengthsList.innerHTML = '';
  improvementsList.innerHTML = '';

  for (const item of result.strengths || []) {
    const li = document.createElement('li');
    li.textContent = item;
    strengthsList.appendChild(li);
  }

  for (const item of result.improvements || []) {
    const li = document.createElement('li');
    li.textContent = item;
    improvementsList.appendChild(li);
  }
}

async function callApi(path, body) {
  const response = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || 'Error de comunicación con el servidor.');
  }

  return data;
}

async function handleSubmit(event) {
  event.preventDefault();

  const text = messageInput.value.trim();
  if (!text) return;

  clearEvaluation();
  conversation.push({ role: 'user', content: text });
  renderMessage('user', text);
  messageInput.value = '';
  setStatus(`${currentPatient.name} está respondiendo...`);

  const typingBubble = createMessageElement('assistant', `${currentPatient.name} está escribiendo...`);
  typingBubble.dataset.typing = 'true';
  chatMessages.appendChild(typingBubble);
  scrollToBottom();

  try {
    const data = await callApi('/chat', { messages: conversation, patientId: currentPatient.id });
    chatMessages.removeChild(typingBubble);

    conversation.push({ role: 'assistant', content: data.reply });
    renderMessage('assistant', data.reply);
    saveConversation();
    setStatus('Respuesta recibida.');
  } catch (error) {
    chatMessages.removeChild(typingBubble);
    renderMessage('assistant', 'Hubo un problema al generar la respuesta.');
    setStatus(error.message);
  }
}

async function evaluateConversation() {
  if (conversation.length < 2) {
    setStatus('Necesitas al menos una pequeña conversación para evaluar.');
    return;
  }

  evaluateBtn.disabled = true;
  setStatus('Evaluando la conversación...');

  try {
    const data = await callApi('/evaluar', { messages: conversation, patientId: currentPatient.id, userId: currentUser.id });
    renderEvaluation(data);
    setStatus('Evaluación completada.');
  } catch (error) {
    setStatus(error.message);
  } finally {
    evaluateBtn.disabled = false;
  }
}

function resetConversation() {
  conversation.length = 0;
  conversationsByPatient[currentPatient.id] = [];
  chatMessages.innerHTML = '';
  clearEvaluation();
  setStatus(`Conversación reiniciada con ${currentPatient.name}. Escribe el primer mensaje.`);
  messageInput.focus();
}

chatForm.addEventListener('submit', handleSubmit);
evaluateBtn.addEventListener('click', evaluateConversation);
clearBtn.addEventListener('click', resetConversation);
patientSelect.addEventListener('change', (event) => {
  setCurrentPatient(event.target.value);
});

populatePatientSelect();
renderPatientDetails();
loadConversation(currentPatient.id);
renderConversation();
setStatus(`Escribe el primer mensaje para iniciar la conversación con ${currentPatient.name}.`);
messageInput.focus();

// Verificar autenticación al cargar
checkAuth();

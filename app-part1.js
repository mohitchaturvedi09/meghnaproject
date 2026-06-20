/* ============================================================
   FITGENIUS — APP JS PART 1
   Navigation | Particles | Profile | BMI | Quiz Engine
   ============================================================ */

// ---- GLOBAL STATE ----
const State = {
  profile: {},
  quizScore: 0,
  quizIndex: 0,
  quizAnswers: [],
  timerInterval: null,
  timerSec: 15,
};

// ============================================================
// PARTICLES BACKGROUND
// ============================================================
(function spawnParticles() {
  const container = document.getElementById('particles');
  const colors = ['#00ff88','#00cfff','#ff3c6f','#ffcc00'];
  for (let i = 0; i < 40; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 6 + 2;
    p.style.cssText = `
      width:${size}px; height:${size}px;
      left:${Math.random()*100}%;
      background:${colors[Math.floor(Math.random()*colors.length)]};
      animation-duration:${Math.random()*12+8}s;
      animation-delay:${Math.random()*8}s;
    `;
    container.appendChild(p);
  }
})();

// ============================================================
// SCREEN NAVIGATION
// ============================================================
function goTo(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(screenId);
  if (target) {
    target.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

// ============================================================
// TOAST NOTIFICATION
// ============================================================
function showToast(msg, duration = 3000) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), duration);
}

// ============================================================
// LOADER
// ============================================================
function showLoader(show) {
  const el = document.getElementById('loader');
  if (show) el.classList.add('show');
  else el.classList.remove('show');
}

// ============================================================
// PROFILE FORM — GOAL & DIET SELECT
// ============================================================
function selectGoal(el) {
  document.querySelectorAll('.goal-card').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  State.profile.goal = el.dataset.goal;
}

function selectDiet(el, diet) {
  document.querySelectorAll('.diet-btn').forEach(b => b.classList.remove('selected'));
  el.classList.add('selected');
  State.profile.diet = diet;
}

// ============================================================
// BMI LIVE CALCULATOR
// ============================================================
function updateBMI() {
  const w = parseFloat(document.getElementById('inp-weight').value);
  const h = parseFloat(document.getElementById('inp-height').value) / 100;
  const bmiVal = document.getElementById('bmi-val');
  const bmiCat = document.getElementById('bmi-cat');
  const bmiFill = document.getElementById('bmi-fill');

  if (!w || !h || h === 0) {
    bmiVal.textContent = '--';
    bmiCat.textContent = 'Enter weight & height';
    bmiFill.style.width = '0%';
    return;
  }

  const bmi = (w / (h * h)).toFixed(1);
  bmiVal.textContent = bmi;
  State.profile.bmi = parseFloat(bmi);

  let cat, pct, color;
  if (bmi < 18.5)      { cat = '⚠️ Underweight'; pct = 15; color = '#00cfff'; }
  else if (bmi < 25)   { cat = '✅ Normal Weight'; pct = 40; color = '#00ff88'; }
  else if (bmi < 30)   { cat = '⚠️ Overweight'; pct = 65; color = '#ffcc00'; }
  else                  { cat = '🔴 Obese'; pct = 90; color = '#ff3c6f'; }

  bmiCat.textContent = cat;
  bmiFill.style.width = pct + '%';
  bmiFill.style.background = color;
}

// Sync sliders with inputs
document.addEventListener('DOMContentLoaded', () => {
  const wInp = document.getElementById('inp-weight');
  const hInp = document.getElementById('inp-height');
  const wSl  = document.getElementById('sl-weight');
  const hSl  = document.getElementById('sl-height');

  if (wInp) wInp.addEventListener('input', () => { wSl.value = wInp.value; updateBMI(); });
  if (hInp) hInp.addEventListener('input', () => { hSl.value = hInp.value; updateBMI(); });
  if (wSl)  wSl.addEventListener('input', () => { wInp.value = wSl.value; updateBMI(); });
  if (hSl)  hSl.addEventListener('input', () => { hInp.value = hSl.value; updateBMI(); });
});

// ============================================================
// PROFILE SUBMIT & VALIDATION
// ============================================================
function submitProfile() {
  const name     = document.getElementById('inp-name').value.trim();
  const age      = parseInt(document.getElementById('inp-age').value);
  const weight   = parseFloat(document.getElementById('inp-weight').value);
  const height   = parseFloat(document.getElementById('inp-height').value);
  const activity = document.getElementById('inp-activity').value;
  const sleep    = parseFloat(document.getElementById('inp-sleep').value);
  const water    = parseFloat(document.getElementById('inp-water').value);
  const gender   = document.querySelector('input[name="gender"]:checked');
  const issues   = [...document.querySelectorAll('.health-checks input:checked')].map(c => c.value);

  // Validate
  if (!name)             return showToast('❌ Please enter your name');
  if (!age || age < 10)  return showToast('❌ Enter a valid age');
  if (!gender)           return showToast('❌ Please select your gender');
  if (!weight)           return showToast('❌ Enter your weight');
  if (!height)           return showToast('❌ Enter your height');
  if (!State.profile.goal) return showToast('❌ Select your fitness goal');
  if (!State.profile.diet) return showToast('❌ Choose your diet preference');
  if (!activity)         return showToast('❌ Select your activity level');

  // Save to state
  Object.assign(State.profile, {
    name, age, weight, height, gender: gender.value,
    activity, sleep: sleep || 7, water: water || 8,
    healthIssues: issues,
    bmi: State.profile.bmi || parseFloat((weight / ((height/100)**2)).toFixed(1))
  });

  // Update steps
  document.getElementById('step1').classList.add('done');
  document.getElementById('step2').classList.add('active');

  showToast(`Welcome, ${name}! Let's test your fitness knowledge 🔥`);
  setTimeout(() => { goTo('screen-quiz'); initQuiz(); }, 600);
}

// ============================================================
// QUIZ DATA — 10 QUESTIONS
// ============================================================
const QUIZ_QUESTIONS = [
  {
    q: "How many glasses of water should an average adult drink daily?",
    opts: ["4–5 glasses","6–7 glasses","8–10 glasses","12+ glasses"],
    ans: 2,
    exp: "8–10 glasses (2–2.5L) is the recommended daily water intake for adults."
  },
  {
    q: "What is the ideal resting heart rate for a healthy adult?",
    opts: ["40–50 bpm","60–100 bpm","100–120 bpm","120–140 bpm"],
    ans: 1,
    exp: "A healthy resting heart rate is 60–100 bpm. Athletes may have lower rates."
  },
  {
    q: "Which macronutrient is the primary energy source for the body?",
    opts: ["Protein","Fat","Carbohydrates","Fiber"],
    ans: 2,
    exp: "Carbohydrates are the body's preferred and primary fuel source."
  },
  {
    q: "How many hours of sleep do adults typically need per night?",
    opts: ["4–5 hours","5–6 hours","7–9 hours","10–12 hours"],
    ans: 2,
    exp: "Most adults need 7–9 hours of quality sleep for optimal health."
  },
  {
    q: "Which exercise is best for improving cardiovascular health?",
    opts: ["Deadlifts","HIIT Cardio","Static Stretching","Bench Press"],
    ans: 1,
    exp: "HIIT (High-Intensity Interval Training) is highly effective for cardiovascular health."
  },
  {
    q: "What does BMI stand for?",
    opts: ["Body Mass Index","Basic Muscle Index","Body Metabolism Index","Body Movement Indicator"],
    ans: 0,
    exp: "BMI = Body Mass Index. It's a measure of body fat based on height and weight."
  },
  {
    q: "Which vitamin is produced when skin is exposed to sunlight?",
    opts: ["Vitamin A","Vitamin B12","Vitamin C","Vitamin D"],
    ans: 3,
    exp: "Vitamin D is synthesized in the skin when exposed to UVB radiation from sunlight."
  },
  {
    q: "What is the minimum recommended weekly exercise for adults?",
    opts: ["75 min light activity","150 min moderate activity","60 min intense activity","30 min walking"],
    ans: 1,
    exp: "WHO recommends at least 150 minutes of moderate-intensity exercise per week."
  },
  {
    q: "Which of these is a compound exercise (works multiple muscle groups)?",
    opts: ["Bicep Curl","Leg Extension","Squat","Calf Raise"],
    ans: 2,
    exp: "Squats engage quads, hamstrings, glutes, core, and back — a true compound movement."
  },
  {
    q: "What percentage of daily calories should come from protein for muscle gain?",
    opts: ["5–10%","10–15%","25–35%","50–60%"],
    ans: 2,
    exp: "For muscle gain, 25–35% of daily calories from protein is recommended, roughly 1.6–2.2g/kg body weight."
  }
];

// ============================================================
// QUIZ ENGINE
// ============================================================
function initQuiz() {
  State.quizScore  = 0;
  State.quizIndex  = 0;
  State.quizAnswers = [];
  document.getElementById('live-score').textContent = '0';
  renderQuestion();
}

function renderQuestion() {
  const idx = State.quizIndex;
  if (idx >= QUIZ_QUESTIONS.length) { endQuiz(); return; }

  const q = QUIZ_QUESTIONS[idx];
  const total = QUIZ_QUESTIONS.length;

  // Progress
  document.getElementById('quiz-fill').style.width = ((idx / total) * 100) + '%';
  document.getElementById('quiz-counter').textContent = `${idx + 1} / ${total}`;
  document.getElementById('q-num').textContent = `Q${idx + 1}`;

  // Animate card
  const card = document.getElementById('quiz-card');
  card.style.opacity = '0';
  card.style.transform = 'translateX(30px)';

  document.getElementById('q-text').textContent = q.q;

  const optsEl = document.getElementById('q-options');
  optsEl.innerHTML = '';
  const letters = ['A','B','C','D'];
  q.opts.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'q-opt';
    btn.innerHTML = `<span class="q-opt-letter">${letters[i]}</span>${opt}`;
    btn.onclick = () => handleAnswer(i, q.ans, q.exp);
    optsEl.appendChild(btn);
  });

  // Animate in
  setTimeout(() => {
    card.style.transition = 'all 0.4s ease';
    card.style.opacity = '1';
    card.style.transform = 'translateX(0)';
  }, 50);

  startTimer();
}

function handleAnswer(chosen, correct, exp) {
  clearInterval(State.timerInterval);
  const opts = document.querySelectorAll('.q-opt');
  const isCorrect = chosen === correct;

  opts.forEach((btn, i) => {
    btn.onclick = null;
    if (i === correct) btn.classList.add('correct');
    else if (i === chosen) btn.classList.add('wrong');
  });

  State.quizAnswers.push({ chosen, correct, isCorrect });

  if (isCorrect) {
    const pts = Math.max(5, State.timerSec * 1); // bonus for speed
    State.quizScore += pts;
    document.getElementById('live-score').textContent = State.quizScore;
    showToast(`✅ Correct! +${pts} pts`);
  } else {
    showToast(`❌ ${exp}`);
  }

  setTimeout(() => {
    State.quizIndex++;
    renderQuestion();
  }, 1800);
}

function startTimer() {
  clearInterval(State.timerInterval);
  State.timerSec = 15;
  const fill = document.getElementById('timer-fill');
  const num  = document.getElementById('timer-num');
  fill.style.width = '100%';
  fill.classList.remove('warning');
  num.textContent = State.timerSec;

  State.timerInterval = setInterval(() => {
    State.timerSec--;
    num.textContent = State.timerSec;
    fill.style.width = (State.timerSec / 15 * 100) + '%';
    if (State.timerSec <= 5) fill.classList.add('warning');
    if (State.timerSec <= 0) {
      clearInterval(State.timerInterval);
      const correct = QUIZ_QUESTIONS[State.quizIndex].ans;
      showToast(`⏱️ Time up! Correct: ${QUIZ_QUESTIONS[State.quizIndex].opts[correct]}`);
      State.quizAnswers.push({ chosen: -1, correct, isCorrect: false });
      setTimeout(() => { State.quizIndex++; renderQuestion(); }, 1800);
    }
  }, 1000);
}

function endQuiz() {
  clearInterval(State.timerInterval);
  document.getElementById('quiz-fill').style.width = '100%';
  document.getElementById('step2').classList.add('done');
  document.getElementById('step3').classList.add('active');
  showLoader(true);
  setTimeout(() => {
    showLoader(false);
    buildResults();
    goTo('screen-results');
  }, 2200);
}
/* ============================================================
   FITGENIUS — API CONNECTOR (add this to your existing JS)
   Replaces local calculations with Flask API calls
   ============================================================ */

// ---- API CONFIG ----
const API_BASE = "http://localhost:5000/api";

// ============================================================
// CHECK IF FLASK IS RUNNING
// ============================================================
async function checkBackend() {
  try {
    const res = await fetch(`${API_BASE}/health`);
    const data = await res.json();
    if (data.status === "running") {
      showToast("🟢 Flask backend connected!");
      return true;
    }
  } catch (e) {
    showToast("🟡 Running in offline mode (Flask not detected)");
    return false;
  }
}

// Run on page load
let FLASK_AVAILABLE = false;
window.addEventListener("load", async () => {
  FLASK_AVAILABLE = await checkBackend();
});


// ============================================================
// OVERRIDE: buildResults() — uses Flask /api/analyze
// ============================================================
async function buildResults() {
  const p = State.profile;

  if (!FLASK_AVAILABLE) {
    // Fallback to local JS logic (already in app-part2.js)
    buildResultsLocal();
    return;
  }

  showLoader(true);

  try {
    // ---- Call Flask /api/analyze ----
    const analyzeRes = await fetch(`${API_BASE}/analyze`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ profile: p })
    });
    const analysis = await analyzeRes.json();

    // ---- Call Flask /api/quiz-result ----
    const quizRes = await fetch(`${API_BASE}/quiz-result`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({
        score:   State.quizScore,
        total:   QUIZ_QUESTIONS.length * 15,
        answers: State.quizAnswers
      })
    });
    const quizData = await quizRes.json();

    showLoader(false);

    // ---- Render with Flask data ----
    renderResultsFromAPI(analysis, quizData);

    // ---- Optionally save to Flask ----
    saveToFlask(p, analysis);

  } catch (err) {
    console.error("Flask API error:", err);
    showLoader(false);
    showToast("⚠️ API error — using local mode");
    buildResultsLocal();
  }
}


// ============================================================
// RENDER RESULTS FROM FLASK RESPONSE
// ============================================================
function renderResultsFromAPI(analysis, quizData) {
  // -- Score Card --
  const maxScore = QUIZ_QUESTIONS.length * 15;
  document.getElementById("final-score-display").textContent =
    `${State.quizScore} / ${maxScore}`;
  document.getElementById("score-label").textContent = quizData.label;
  document.getElementById("ring-pct").textContent    = quizData.percentage + "%";

  setTimeout(() => {
    const circumference = 339;
    const offset = circumference - (quizData.percentage / 100) * circumference;
    const ring   = document.getElementById("ring-circle");
    ring.style.strokeDashoffset = offset;
    ring.style.stroke           = quizData.color;
  }, 300);

  // -- BMI Card --
  const bmi = analysis.bmi;
  document.getElementById("res-bmi").textContent     = bmi.value;
  document.getElementById("res-bmi").style.color     = bmi.color;
  document.getElementById("res-bmi-cat").textContent = bmi.category;
  document.getElementById("res-bmi-advice").textContent =
    `Ideal weight for your height: ${bmi.ideal_weight_kg} kg. ${getBMIAdvice(bmi.value)}`;

  // -- Calories & Macros (from Python) --
  const nut = analysis.nutrition;
  document.getElementById("res-calories").textContent = `${nut.daily_calories} kcal/day`;
  document.getElementById("m-protein").textContent    = nut.macros.protein + "g";
  document.getElementById("m-carbs").textContent      = nut.macros.carbs + "g";
  document.getElementById("m-fat").textContent        = nut.macros.fat + "g";

  // -- Workout Plan (from Python) --
  const wTable = document.getElementById("workout-table");
  wTable.innerHTML = analysis.workout_plan.map(day => `
    <div class="workout-day">
      <div class="wd-day">${day.day}</div>
      <div class="wd-title">${day.title}</div>
      <div class="wd-exercises">${day.exercises.join("<br>")}</div>
    </div>
  `).join("");

  // -- Diet Plan (from Python) --
  const mGrid = document.getElementById("meals-grid");
  mGrid.innerHTML = analysis.diet_plan.map(meal => `
    <div class="meal-card">
      <div class="meal-time">${meal.time}</div>
      <div class="meal-name">${meal.name}</div>
      <div class="meal-items">${meal.items.join("<br>")}</div>
      <div class="meal-cal">${meal.cal}</div>
    </div>
  `).join("");

  // -- Tips (from Python) --
  const tipsList = document.getElementById("tips-list");
  const icons    = ["fas fa-tint","fas fa-moon","fas fa-leaf","fas fa-walking",
                    "fas fa-brain","fas fa-sun","fas fa-fire","fas fa-dumbbell",
                    "fas fa-egg","fas fa-apple-alt","fas fa-heartbeat"];
  tipsList.innerHTML = analysis.tips.map((tip, i) => `
    <div class="tip-item">
      <i class="${icons[i % icons.length]} tip-icon"></i>
      <span class="tip-text">${tip}</span>
    </div>
  `).join("");

  // -- Water & Sleep --
  document.getElementById("res-water").textContent =
    `${nut.water_glasses} (${nut.water_litres}L)`;
  document.getElementById("res-sleep").textContent = "7–9";

  // Animate cards
  document.querySelectorAll(".res-card").forEach((card, i) => {
    card.style.animationDelay = (i * 0.1) + "s";
  });
}


// ============================================================
// BMI ADVICE TEXT
// ============================================================
function getBMIAdvice(bmi) {
  if (bmi < 18.5) return "Focus on calorie surplus with nutrient-dense foods.";
  if (bmi < 25)   return "Maintain with balanced diet and regular exercise.";
  if (bmi < 30)   return "Aim for 0.5 kg/week deficit through diet + cardio.";
  return "Start with low-impact cardio and consult a doctor for a structured plan.";
}


// ============================================================
// SAVE PROFILE TO FLASK (background, non-blocking)
// ============================================================
async function saveToFlask(profile, analysis) {
  try {
    await fetch(`${API_BASE}/save-profile`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ profile, analysis })
    });
    console.log("✅ Profile saved to Flask backend");
  } catch (e) {
    console.warn("Could not save profile to Flask:", e);
  }
}


// ============================================================
// LOCAL FALLBACK (when Flask is not running)
// ============================================================
function buildResultsLocal() {
  // This calls the original function from app-part2.js
  // which uses local JS calculations — no changes needed
  const p      = State.profile;
  const score  = State.quizScore;
  const maxScore = QUIZ_QUESTIONS.length * 15;
  const pct    = Math.round((score / maxScore) * 100);

  document.getElementById("final-score-display").textContent = `${score} / ${maxScore}`;
  const labels = pct >= 80 ? "Expert 🏆" : pct >= 60 ? "Intermediate 💪" : pct >= 40 ? "Beginner 🌱" : "Novice — Keep Learning!";
  document.getElementById("score-label").textContent = labels;
  document.getElementById("ring-pct").textContent    = pct + "%";

  setTimeout(() => {
    const offset = 339 - (pct / 100) * 339;
    document.getElementById("ring-circle").style.strokeDashoffset = offset;
  }, 300);

  const bmi      = p.bmi || parseFloat((p.weight / ((p.height/100)**2)).toFixed(1));
  const bmiCats  = bmi < 18.5 ? ["Underweight","#00cfff"] : bmi < 25 ? ["Normal ✅","#00ff88"] : bmi < 30 ? ["Overweight","#ffcc00"] : ["Obese","#ff3c6f"];
  document.getElementById("res-bmi").textContent     = bmi;
  document.getElementById("res-bmi").style.color     = bmiCats[1];
  document.getElementById("res-bmi-cat").textContent = bmiCats[0];
  document.getElementById("res-bmi-advice").textContent = getBMIAdvice(bmi);

  const calories = calcCalories(p);
  const macros   = calcMacros(calories, p.goal);
  document.getElementById("res-calories").textContent = `${calories} kcal/day`;
  document.getElementById("m-protein").textContent    = macros.protein + "g";
  document.getElementById("m-carbs").textContent      = macros.carbs + "g";
  document.getElementById("m-fat").textContent        = macros.fat + "g";

  const workoutKey = WORKOUT_PLANS[p.goal] ? p.goal : "Stay Fit";
  const wTable     = document.getElementById("workout-table");
  wTable.innerHTML = WORKOUT_PLANS[workoutKey].map(day => `
    <div class="workout-day">
      <div class="wd-day">${day.day}</div>
      <div class="wd-title">${day.title}</div>
      <div class="wd-exercises">${day.exercises.split("\n").join("<br>")}</div>
    </div>
  `).join("");

  const dietKey = DIET_PLANS[p.diet] ? p.diet : "Vegetarian";
  const mGrid   = document.getElementById("meals-grid");
  mGrid.innerHTML = DIET_PLANS[dietKey].map(meal => `
    <div class="meal-card">
      <div class="meal-time">${meal.time}</div>
      <div class="meal-name">${meal.name}</div>
      <div class="meal-items">${meal.items.split("\n").join("<br>")}</div>
      <div class="meal-cal">${meal.cal}</div>
    </div>
  `).join("");

  const tips     = getHealthTips(p);
  const tipsList = document.getElementById("tips-list");
  tipsList.innerHTML = tips.map(tip => `
    <div class="tip-item">
      <i class="${tip.icon} tip-icon"></i>
      <span class="tip-text">${tip.text}</span>
    </div>
  `).join("");

  document.getElementById("res-water").textContent = p.water || 8;
  document.getElementById("res-sleep").textContent = "7–9";

  document.querySelectorAll(".res-card").forEach((card, i) => {
    card.style.animationDelay = (i * 0.1) + "s";
  });
}
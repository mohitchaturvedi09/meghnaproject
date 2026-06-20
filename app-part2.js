/* ============================================================
   FITGENIUS — APP JS PART 2
   Results Builder | Workout Plans | Diet Plans | Tips | PDF Report
   ============================================================ */

// ============================================================
// CALORIE CALCULATOR (Mifflin-St Jeor)
// ============================================================
function calcCalories(p) {
  let bmr;
  if (p.gender === 'Male') {
    bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + 5;
  } else {
    bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age - 161;
  }
  const actMult = { Sedentary: 1.2, Light: 1.375, Moderate: 1.55, Active: 1.725, Athlete: 1.9 };
  const tdee = bmr * (actMult[p.activity] || 1.55);

  let target = tdee;
  if (p.goal === 'Weight Loss')   target = tdee - 400;
  if (p.goal === 'Muscle Gain')   target = tdee + 300;

  return Math.round(target);
}

function calcMacros(calories, goal) {
  let protein, carbs, fat;
  if (goal === 'Muscle Gain') {
    protein = Math.round((calories * 0.30) / 4);
    carbs   = Math.round((calories * 0.45) / 4);
    fat     = Math.round((calories * 0.25) / 9);
  } else if (goal === 'Weight Loss' || goal === 'Keto') {
    protein = Math.round((calories * 0.35) / 4);
    carbs   = Math.round((calories * 0.30) / 4);
    fat     = Math.round((calories * 0.35) / 9);
  } else {
    protein = Math.round((calories * 0.25) / 4);
    carbs   = Math.round((calories * 0.50) / 4);
    fat     = Math.round((calories * 0.25) / 9);
  }
  return { protein, carbs, fat };
}

// ============================================================
// WORKOUT PLANS (by goal)
// ============================================================
const WORKOUT_PLANS = {
  'Weight Loss': [
    { day:'Mon', title:'HIIT Cardio', exercises:'Jumping Jacks × 30\nBurpees × 15\nMountain Climbers × 20\nJump Rope × 3 min' },
    { day:'Tue', title:'Full Body Circuit', exercises:'Push-ups × 20\nSquats × 25\nLunges × 15 each\nPlank 1 min' },
    { day:'Wed', title:'Active Recovery', exercises:'Brisk Walk 45 min\nLight Yoga 20 min\nFoam Rolling' },
    { day:'Thu', title:'Cardio + Core', exercises:'Treadmill 30 min\nBicycle Crunches × 20\nLeg Raises × 15\nRussian Twist × 20' },
    { day:'Fri', title:'Strength Circuit', exercises:'Dumbbell Rows × 15\nDeadlifts × 12\nOverhead Press × 12\nStep-Ups × 20' },
    { day:'Sat', title:'Cardio Blast', exercises:'Cycling 45 min or\nSwimming 30 min\nStair Climbing 20 min' },
    { day:'Sun', title:'REST & Recover', exercises:'Stretching 30 min\nMeditation 15 min\nLight Walk' },
  ],
  'Muscle Gain': [
    { day:'Mon', title:'Chest & Triceps', exercises:'Bench Press 4×8\nIncline DB Press 3×10\nCable Flyes 3×12\nTricep Dips 3×12' },
    { day:'Tue', title:'Back & Biceps', exercises:'Pull-ups 4×8\nBarbell Row 4×8\nLat Pulldown 3×10\nBicep Curls 3×12' },
    { day:'Wed', title:'Legs', exercises:'Squats 4×8\nRomanian DL 3×10\nLeg Press 3×12\nCalf Raises 4×15' },
    { day:'Thu', title:'Shoulders', exercises:'Overhead Press 4×8\nLateral Raises 3×12\nFront Raises 3×12\nFace Pulls 3×15' },
    { day:'Fri', title:'Full Body Power', exercises:'Deadlift 4×5\nPull-ups 3×8\nDips 3×10\nFarmer Carries' },
    { day:'Sat', title:'Arms + Core', exercises:'Hammer Curls 3×12\nSkull Crushers 3×12\nPlanks 3×1 min\nAb Wheel 3×10' },
    { day:'Sun', title:'REST', exercises:'Active Recovery\nProtein-rich Meal\nSleep 8+ hrs' },
  ],
  'Stay Fit': [
    { day:'Mon', title:'Full Body', exercises:'Squats × 20\nPush-ups × 15\nPull-ups × 10\nPlank 1 min' },
    { day:'Tue', title:'Cardio', exercises:'Jogging 30 min\nJump Rope 10 min\nCool Down Stretch' },
    { day:'Wed', title:'Yoga & Flex', exercises:'Sun Salutation × 5\nWarrior Poses\nHip Flexor Stretch\nSavasana' },
    { day:'Thu', title:'Functional', exercises:'Kettlebell Swings × 20\nBox Jumps × 10\nBear Crawl 20m\nTurkish Get-ups' },
    { day:'Fri', title:'Cardio Mix', exercises:'Cycling 30 min\nHIIT 10 min\nCore Routine 15 min' },
    { day:'Sat', title:'Outdoor', exercises:'Hiking or Run 45 min\nBodyweight Circuit\nNature Walk' },
    { day:'Sun', title:'REST', exercises:'Light Stretching\nDeep Breathing\nRelax & Recharge' },
  ],
  'Endurance': [
    { day:'Mon', title:'Long Run', exercises:'Easy Run 45–60 min\nHR < 140 bpm\nPost-run stretch 15 min' },
    { day:'Tue', title:'Strength', exercises:'Squats 3×15\nLunges 3×12\nCore Work 20 min\nFoam Rolling' },
    { day:'Wed', title:'Interval Run', exercises:'Warm up 10 min\n8× 400m at race pace\nCool down 10 min' },
    { day:'Thu', title:'Cross Train', exercises:'Cycling 45 min\nSwimming 30 min\nYoga 20 min' },
    { day:'Fri', title:'Tempo Run', exercises:'Warm up 10 min\nTempo Run 20 min\nCool down 10 min' },
    { day:'Sat', title:'Long Ride/Run', exercises:'60–90 min easy effort\nFocus on breathing\nProper hydration' },
    { day:'Sun', title:'Active Rest', exercises:'Walk 30 min\nStretching\nNutrition planning' },
  ],
  'Flexibility': [
    { day:'Mon', title:'Morning Yoga', exercises:'Cat-Cow Flow\nDownward Dog\nWarrior I & II\nChild\'s Pose' },
    { day:'Tue', title:'Hip Opening', exercises:'Pigeon Pose 2 min\nLizard Pose\nBound Angle\nHappy Baby' },
    { day:'Wed', title:'Spine & Core', exercises:'Supine Twist\nBridge Pose\nLocust Pose\nSeated Forward Fold' },
    { day:'Thu', title:'Upper Body', exercises:'Chest Opener\nShoulder Circles\nThread the Needle\nEagle Arms' },
    { day:'Fri', title:'Full Body Stretch', exercises:'Full Sun Salutation\nLunge Flow\nHamstring Stretch\nSavasana 10 min' },
    { day:'Sat', title:'Yin Yoga', exercises:'Dragon Pose 3 min\nButterfly 3 min\nReclined Twist\nLegs-up-wall' },
    { day:'Sun', title:'REST & Breathe', exercises:'Pranayama\nBody Scan Meditation\nLight Walk' },
  ],
  'Stress Relief': [
    { day:'Mon', title:'Meditation + Walk', exercises:'10 min meditation\nBreath work 10 min\nWalk 30 min in nature' },
    { day:'Tue', title:'Yoga Flow', exercises:'Slow Vinyasa 45 min\nFocus on breath\nSavasana 15 min' },
    { day:'Wed', title:'Light Strength', exercises:'Bodyweight Circuit\nNo intense effort\nHold each move 30s' },
    { day:'Thu', title:'Dance / Swim', exercises:'Free dance 30 min\nOR Swimming 30 min\nPlay, not exercise!' },
    { day:'Fri', title:'Yoga Nidra', exercises:'20 min Yoga Nidra\nJournaling 15 min\nGratitude practice' },
    { day:'Sat', title:'Outdoor Activity', exercises:'Hiking / Cycling\nSocial exercise\nFun movement' },
    { day:'Sun', title:'Digital Detox', exercises:'No screen after 7pm\nBath + Aromatherapy\nSleep by 10pm' },
  ],
};

// ============================================================
// DIET PLANS (by diet preference)
// ============================================================
const DIET_PLANS = {
  Vegetarian: [
    { time:'7:00 AM', name:'Breakfast', items:'Oats + Banana + Nuts\nGreen Tea / Milk', cal:'~380 kcal' },
    { time:'10:00 AM', name:'Mid-Morning', items:'Apple + Peanut Butter\nOR Mixed Nuts', cal:'~180 kcal' },
    { time:'1:00 PM', name:'Lunch', items:'Dal + Brown Rice\n2 Rotis + Sabzi\nCurd / Raita', cal:'~550 kcal' },
    { time:'4:00 PM', name:'Snack', items:'Sprouts Chaat\nOR Makhana + Green Tea', cal:'~180 kcal' },
    { time:'7:30 PM', name:'Dinner', items:'Paneer Bhurji + Roti\nVeg Soup + Salad', cal:'~450 kcal' },
  ],
  'Non-Vegetarian': [
    { time:'7:00 AM', name:'Breakfast', items:'3 Egg Whites + 1 Yolk\nWhole Wheat Toast\nOrange / Banana', cal:'~400 kcal' },
    { time:'10:00 AM', name:'Mid-Morning', items:'Greek Yogurt + Berries\nOR Chicken Sandwich', cal:'~220 kcal' },
    { time:'1:00 PM', name:'Lunch', items:'Grilled Chicken 150g\nBrown Rice + Salad\nDal / Lentil Soup', cal:'~600 kcal' },
    { time:'4:00 PM', name:'Snack', items:'Boiled Eggs × 2\nOR Tuna Crackers', cal:'~200 kcal' },
    { time:'7:30 PM', name:'Dinner', items:'Fish Curry / Chicken\nVeggies Stir-Fry\nMixed Salad', cal:'~500 kcal' },
  ],
  Vegan: [
    { time:'7:00 AM', name:'Breakfast', items:'Smoothie Bowl\nChia + Flaxseed\nPlant Milk + Berries', cal:'~380 kcal' },
    { time:'10:00 AM', name:'Mid-Morning', items:'Almonds + Dates\nOR Vegan Protein Bar', cal:'~200 kcal' },
    { time:'1:00 PM', name:'Lunch', items:'Tofu Stir-Fry + Quinoa\nKidney Beans Curry\nVeg Salad', cal:'~550 kcal' },
    { time:'4:00 PM', name:'Snack', items:'Hummus + Veggie Sticks\nOR Edamame', cal:'~170 kcal' },
    { time:'7:30 PM', name:'Dinner', items:'Lentil Dal + Roti\nRoasted Veggies\nTempeh / Chickpeas', cal:'~480 kcal' },
  ],
  Keto: [
    { time:'8:00 AM', name:'Breakfast', items:'3 Eggs Scrambled in Butter\nAvocado Slices\nCoffee with MCT oil', cal:'~450 kcal' },
    { time:'12:00 PM', name:'Lunch', items:'Grilled Salmon 200g\nCauliflower Rice\nLeafy Greens + Olive Oil', cal:'~550 kcal' },
    { time:'4:00 PM', name:'Snack', items:'Cheese Cubes\nOR Peanut Butter + Celery', cal:'~200 kcal' },
    { time:'8:00 PM', name:'Dinner', items:'Chicken Thighs (skin-on)\nBroccoli + Butter\nGreek Salad (no croutons)', cal:'~550 kcal' },
  ],
  'Intermittent Fasting': [
    { time:'12:00 PM', name:'Break Fast (Meal 1)', items:'Large Protein-rich Meal\nChicken/Paneer/Eggs\nVeggies + Brown Rice', cal:'~600 kcal' },
    { time:'3:00 PM', name:'Snack (Meal 2)', items:'Greek Yogurt + Nuts\nOR Fruits + Protein Shake', cal:'~300 kcal' },
    { time:'7:00 PM', name:'Last Meal (Meal 3)', items:'Grilled Protein\nHigh-Fiber Veggies\nSalad + Healthy Fat', cal:'~600 kcal' },
    { time:'After 8 PM', name:'Fasting Window', items:'Water, Black Coffee\nHerbal Tea only\nNo calories', cal:'0 kcal' },
  ],
};

// ============================================================
// HEALTH TIPS ENGINE
// ============================================================
function getHealthTips(profile) {
  const baseTips = [
    { icon:'fas fa-tint', text:`Drink at least ${Math.max(profile.water || 8, 8)} glasses of water daily. Add lemon or cucumber for extra minerals.` },
    { icon:'fas fa-moon', text:`Aim for ${profile.sleep >= 7 ? '7–9' : '7–9 (you need more!)'} hours of quality sleep. Sleep before 11 PM for best recovery.` },
    { icon:'fas fa-leaf', text:'Eat whole, unprocessed foods 80% of the time. The 80/20 rule keeps you consistent without burnout.' },
    { icon:'fas fa-walking', text:'Walk at least 8,000–10,000 steps daily. Even 30-min walks reduce all-cause mortality by 35%.' },
    { icon:'fas fa-brain', text:'Practice mindfulness or meditation for 10 minutes daily to lower cortisol and reduce stress-related fat gain.' },
    { icon:'fas fa-sun', text:'Get 15–20 minutes of morning sunlight daily. It boosts serotonin, regulates circadian rhythm, and improves sleep quality.' },
  ];

  const goalTips = {
    'Weight Loss': [
      { icon:'fas fa-fire', text:'Eat in a calorie deficit of 300–500 kcal. Don\'t go below 1200 kcal (women) or 1500 kcal (men).' },
      { icon:'fas fa-clock', text:'Try intermittent fasting (16:8 window) to naturally reduce intake without counting every calorie.' },
    ],
    'Muscle Gain': [
      { icon:'fas fa-dumbbell', text:'Progressive overload is key: increase weight, reps, or sets every 1–2 weeks to keep stimulating muscle growth.' },
      { icon:'fas fa-egg', text:'Eat 1.6–2.2g of protein per kg of body weight daily. Distribute across 4–5 meals for optimal synthesis.' },
    ],
    'Stay Fit': [
      { icon:'fas fa-heartbeat', text:'Mix cardio and strength training at 3:2 ratio for optimal overall fitness and body composition.' },
      { icon:'fas fa-utensils', text:'Follow 5 balanced meals with all macros. Avoid extreme dieting — consistency beats perfection.' },
    ],
    'Endurance': [
      { icon:'fas fa-running', text:'Build base mileage slowly — no more than 10% weekly increase to prevent injury.' },
      { icon:'fas fa-apple-alt', text:'Carb-load 48 hours before long runs. Post-workout, consume carbs + protein within 30 minutes.' },
    ],
    'Flexibility': [
      { icon:'fas fa-spa', text:'Hold stretches for 30–60 seconds. Breathe deeply — exhale to deepen the stretch, never force it.' },
      { icon:'fas fa-couch', text:'Do mobility work daily, even 10 minutes in the morning significantly improves long-term flexibility.' },
    ],
    'Stress Relief': [
      { icon:'fas fa-heart', text:'Limit caffeine after 2 PM. Swap coffee for chamomile or ashwagandha tea to naturally lower cortisol.' },
      { icon:'fas fa-book-open', text:'Journal before bed — write 3 things you\'re grateful for. This practice rewires your brain for positivity.' },
    ],
  };

  const healthIssueTips = {
    'Diabetes': { icon:'fas fa-syringe', text:'Avoid refined sugar and high-GI foods. Choose complex carbs, increase fiber intake, and walk after every meal.' },
    'Hypertension': { icon:'fas fa-heartbeat', text:'Reduce sodium intake to <2g/day. Practice deep breathing, avoid processed foods, and do low-impact cardio.' },
    'Back Pain': { icon:'fas fa-spine', text:'Strengthen your core. Avoid heavy spinal loading; prefer swimming, yoga, and gentle stretching over heavy lifting.' },
    'Knee Pain': { icon:'fas fa-running', text:'Avoid high-impact activities. Do quad strengthening, low-impact cardio (cycling, swimming), and proper warm-up.' },
    'Heart Issue': { icon:'fas fa-heart', text:'Always consult your doctor before starting exercise. Prefer walking, light yoga, and heart-healthy Mediterranean diet.' },
  };

  let tips = [...baseTips, ...(goalTips[profile.goal] || goalTips['Stay Fit'])];

  if (profile.healthIssues && profile.healthIssues.length) {
    profile.healthIssues.forEach(issue => {
      if (healthIssueTips[issue]) tips.push(healthIssueTips[issue]);
    });
  }
  if (profile.water < 6) tips.push({ icon:'fas fa-tint', text:'You drink too little water! Start with one glass every 2 hours. Dehydration slows metabolism by up to 3%.' });
  if (profile.sleep < 6) tips.push({ icon:'fas fa-moon', text:'You need more sleep! Chronic sleep deprivation increases fat retention hormones and reduces muscle recovery.' });
  if (profile.bmi > 30)  tips.push({ icon:'fas fa-chart-line', text:'Focus on sustainable 0.5kg/week weight loss. Avoid crash diets — they cause muscle loss and metabolic slowdown.' });
  if (profile.bmi < 18.5) tips.push({ icon:'fas fa-apple-alt', text:'You\'re underweight. Focus on calorie surplus with nutrient-dense foods. Add healthy fats and complex carbs.' });

  return tips.slice(0, 8);
}

// ============================================================
// BMI RESULT CARD DATA
// ============================================================
function getBMIInfo(bmi) {
  if (bmi < 18.5) return { cat:'Underweight', advice:'Your BMI indicates underweight. Focus on calorie surplus, strength training, and nutrient-dense foods like nuts, dairy, and lean meats.', color:'#00cfff' };
  if (bmi < 25)   return { cat:'Normal Weight ✅', advice:'Great BMI! Maintain with balanced diet and regular exercise. Focus on body composition (muscle vs fat) for optimal health.', color:'#00ff88' };
  if (bmi < 30)   return { cat:'Overweight', advice:'Slightly above ideal. Aim for 0.5kg/week deficit through 300–400 kcal daily reduction + 3–4 cardio sessions weekly.', color:'#ffcc00' };
  return { cat:'Obese', advice:'High BMI carries health risks. Start with low-impact cardio and a 500 kcal deficit. Consult a doctor for a structured plan.', color:'#ff3c6f' };
}

// ============================================================
// BUILD RESULTS PAGE
// ============================================================
function buildResults() {
  const p = State.profile;
  const score = State.quizScore;
  const maxScore = QUIZ_QUESTIONS.length * 15;
  const pct = Math.round((score / maxScore) * 100);

  // Score display
  document.getElementById('final-score-display').textContent = `${score} / ${maxScore}`;
  const labels = pct >= 80 ? 'Expert 🏆' : pct >= 60 ? 'Intermediate 💪' : pct >= 40 ? 'Beginner 🌱' : 'Novice — Keep Learning!';
  document.getElementById('score-label').textContent = labels;
  document.getElementById('ring-pct').textContent = pct + '%';

  // Animate score ring
  setTimeout(() => {
    const circumference = 339;
    const offset = circumference - (pct / 100) * circumference;
    document.getElementById('ring-circle').style.strokeDashoffset = offset;
    const scoreColors = pct >= 80 ? '#00ff88' : pct >= 60 ? '#00cfff' : pct >= 40 ? '#ffcc00' : '#ff3c6f';
    document.getElementById('ring-circle').style.stroke = scoreColors;
  }, 300);

  // BMI Card
  const bmiInfo = getBMIInfo(p.bmi);
  document.getElementById('res-bmi').textContent = p.bmi;
  document.getElementById('res-bmi').style.color = bmiInfo.color;
  document.getElementById('res-bmi-cat').textContent = bmiInfo.cat;
  document.getElementById('res-bmi-advice').textContent = bmiInfo.advice;

  // Calories & Macros
  const calories = calcCalories(p);
  const macros   = calcMacros(calories, p.goal);
  document.getElementById('res-calories').textContent = `${calories} kcal/day`;
  document.getElementById('m-protein').textContent = macros.protein + 'g';
  document.getElementById('m-carbs').textContent   = macros.carbs + 'g';
  document.getElementById('m-fat').textContent     = macros.fat + 'g';

  // Workout Plan
  const workoutKey = WORKOUT_PLANS[p.goal] ? p.goal : 'Stay Fit';
  const workout    = WORKOUT_PLANS[workoutKey];
  const wTable     = document.getElementById('workout-table');
  wTable.innerHTML = workout.map(day => `
    <div class="workout-day">
      <div class="wd-day">${day.day}</div>
      <div class="wd-title">${day.title}</div>
      <div class="wd-exercises">${day.exercises.split('\n').join('<br>')}</div>
    </div>
  `).join('');

  // Diet Plan
  const dietKey  = DIET_PLANS[p.diet] ? p.diet : 'Vegetarian';
  const dietPlan = DIET_PLANS[dietKey];
  const mGrid    = document.getElementById('meals-grid');
  mGrid.innerHTML = dietPlan.map(meal => `
    <div class="meal-card">
      <div class="meal-time">${meal.time}</div>
      <div class="meal-name">${meal.name}</div>
      <div class="meal-items">${meal.items.split('\n').join('<br>')}</div>
      <div class="meal-cal">${meal.cal}</div>
    </div>
  `).join('');

  // Tips
  const tips     = getHealthTips(p);
  const tipsList = document.getElementById('tips-list');
  tipsList.innerHTML = tips.map(tip => `
    <div class="tip-item">
      <i class="${tip.icon} tip-icon"></i>
      <span class="tip-text">${tip.text}</span>
    </div>
  `).join('');

  // Hydration & Sleep
  const waterTarget = Math.max(p.water || 8, 8);
  document.getElementById('res-water').textContent = waterTarget;
  document.getElementById('res-sleep').textContent = '7–9';

  // Animate cards in sequence
  document.querySelectorAll('.res-card').forEach((card, i) => {
    card.style.animationDelay = (i * 0.1) + 's';
  });
}

// ============================================================
// DOWNLOAD PDF REPORT
// ============================================================
function downloadReport() {
  const p = State.profile;
  if (!p.name) {
    showToast('⚠️ Please complete your profile first!');
    goTo('screen-profile');
    return;
  }

  const score = State.quizScore;
  const maxScore = QUIZ_QUESTIONS.length * 15;
  const pct = Math.round((score / maxScore) * 100);
  const calories = calcCalories(p);
  const macros = calcMacros(calories, p.goal);
  const bmiInfo = getBMIInfo(p.bmi);
  const workoutKey = WORKOUT_PLANS[p.goal] ? p.goal : 'Stay Fit';
  const workout = WORKOUT_PLANS[workoutKey];
  const dietKey = DIET_PLANS[p.diet] ? p.diet : 'Vegetarian';
  const dietPlan = DIET_PLANS[dietKey];
  const tips = getHealthTips(p);
  const date = new Date().toLocaleDateString('en-IN', { day:'numeric', month:'long', year:'numeric' });

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<title>FitGenius Report - ${p.name}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', Arial, sans-serif; background: #fff; color: #1a1a2e; }
  .cover { background: linear-gradient(135deg, #0d1520, #1a2a4a); color: #fff; padding: 60px 50px; text-align: center; }
  .cover-logo { font-size: 3rem; font-weight: 900; letter-spacing: 6px; color: #00ff88; margin-bottom: 10px; }
  .cover-sub { font-size: 0.9rem; letter-spacing: 3px; color: #00cfff; margin-bottom: 40px; }
  .cover-name { font-size: 2rem; font-weight: 700; margin-bottom: 10px; }
  .cover-date { font-size: 0.85rem; color: rgba(255,255,255,0.6); }
  .section { padding: 40px 50px; border-bottom: 1px solid #eee; }
  .section:nth-child(even) { background: #f9fbff; }
  h2 { font-size: 1.4rem; color: #0d1520; margin-bottom: 20px; padding-bottom: 10px; border-bottom: 3px solid #00ff88; display: inline-block; }
  .stat-row { display: flex; flex-wrap: wrap; gap: 20px; margin-bottom: 20px; }
  .stat-box { background: #0d1520; color: #fff; border-radius: 12px; padding: 20px 24px; flex: 1; min-width: 120px; text-align: center; }
  .stat-box .val { font-size: 2rem; font-weight: 900; color: #00ff88; }
  .stat-box .lab { font-size: 0.7rem; letter-spacing: 2px; color: rgba(255,255,255,0.5); text-transform: uppercase; margin-top: 6px; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 0.85rem; }
  th { background: #0d1520; color: #00ff88; padding: 12px 16px; text-align: left; letter-spacing: 1px; }
  td { padding: 12px 16px; border-bottom: 1px solid #eee; vertical-align: top; line-height: 1.6; }
  tr:hover td { background: #f0fff8; }
  .tip-box { background: #f0fff8; border-left: 4px solid #00ff88; border-radius: 8px; padding: 14px 18px; margin-bottom: 12px; font-size: 0.88rem; line-height: 1.6; }
  .score-banner { background: linear-gradient(135deg, #0d1520, #1a2a4a); color: #fff; border-radius: 16px; padding: 30px; text-align: center; margin-bottom: 20px; }
  .score-big { font-size: 4rem; font-weight: 900; color: #00ff88; }
  .score-lbl { color: rgba(255,255,255,0.6); font-size: 0.85rem; margin-top: 8px; }
  .bmi-badge { display: inline-block; background: #00ff88; color: #0d1520; padding: 6px 20px; border-radius: 50px; font-weight: 700; font-size: 0.9rem; }
  .footer { background: #0d1520; color: rgba(255,255,255,0.4); text-align: center; padding: 24px; font-size: 0.75rem; letter-spacing: 2px; }
</style>
</head>
<body>

<div class="cover">
  <div class="cover-logo">FITGENIUS</div>
  <div class="cover-sub">AI-POWERED FITNESS REPORT</div>
  <div class="cover-name">${p.name}</div>
  <div class="cover-date">Generated on ${date}</div>
</div>

<div class="section">
  <h2>👤 Personal Profile</h2>
  <div class="stat-row">
    <div class="stat-box"><div class="val">${p.age}</div><div class="lab">Age</div></div>
    <div class="stat-box"><div class="val">${p.weight}kg</div><div class="lab">Weight</div></div>
    <div class="stat-box"><div class="val">${p.height}cm</div><div class="lab">Height</div></div>
    <div class="stat-box"><div class="val">${p.bmi}</div><div class="lab">BMI</div></div>
  </div>
  <p><strong>Gender:</strong> ${p.gender} &nbsp;|&nbsp; <strong>Goal:</strong> ${p.goal} &nbsp;|&nbsp; <strong>Diet:</strong> ${p.diet}</p>
  <p style="margin-top:10px"><strong>Activity Level:</strong> ${p.activity} &nbsp;|&nbsp; <strong>Sleep:</strong> ${p.sleep} hrs/night &nbsp;|&nbsp; <strong>Water:</strong> ${p.water} glasses/day</p>
  ${p.healthIssues.length && p.healthIssues[0] !== 'None' ? `<p style="margin-top:10px"><strong>Health Issues:</strong> ${p.healthIssues.join(', ')}</p>` : ''}
</div>

<div class="section">
  <h2>🏆 Quiz Score</h2>
  <div class="score-banner">
    <div class="score-big">${score} / ${maxScore}</div>
    <div class="score-lbl">${pct}% — ${pct >= 80 ? 'Expert 🏆' : pct >= 60 ? 'Intermediate 💪' : 'Beginner 🌱'}</div>
  </div>
</div>

<div class="section">
  <h2>⚖️ BMI Analysis</h2>
  <p style="margin-bottom:12px">Your BMI of <strong>${p.bmi}</strong> is classified as: <span class="bmi-badge">${bmiInfo.cat}</span></p>
  <p style="line-height:1.7">${bmiInfo.advice}</p>
</div>

<div class="section">
  <h2>🔥 Daily Nutrition Targets</h2>
  <div class="stat-row">
    <div class="stat-box"><div class="val">${calories}</div><div class="lab">Calories/day</div></div>
    <div class="stat-box"><div class="val">${macros.protein}g</div><div class="lab">Protein</div></div>
    <div class="stat-box"><div class="val">${macros.carbs}g</div><div class="lab">Carbs</div></div>
    <div class="stat-box"><div class="val">${macros.fat}g</div><div class="lab">Fat</div></div>
  </div>
</div>

<div class="section">
  <h2>💪 7-Day Workout Plan (${p.goal})</h2>
  <table>
    <tr><th>Day</th><th>Focus</th><th>Exercises</th></tr>
    ${workout.map(d => `<tr><td><strong>${d.day}</strong></td><td>${d.title}</td><td>${d.exercises.replace(/\n/g,'<br>')}</td></tr>`).join('')}
  </table>
</div>

<div class="section">
  <h2>🥗 Diet Plan (${p.diet})</h2>
  <table>
    <tr><th>Time</th><th>Meal</th><th>Foods</th><th>Calories</th></tr>
    ${dietPlan.map(m => `<tr><td>${m.time}</td><td><strong>${m.name}</strong></td><td>${m.items.replace(/\n/g,'<br>')}</td><td>${m.cal}</td></tr>`).join('')}
  </table>
</div>

<div class="section">
  <h2>💡 Personalized Health Tips</h2>
  ${tips.map(t => `<div class="tip-box">${t.text}</div>`).join('')}
</div>

<div class="footer">FITGENIUS AI FITNESS COACH &nbsp;·&nbsp; REPORT FOR ${p.name.toUpperCase()} &nbsp;·&nbsp; ${date}</div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `FitGenius_Report_${p.name.replace(/\s+/g,'_')}.html`;
  a.click();
  URL.revokeObjectURL(url);

  showToast('📄 Report downloaded! Open in browser to print as PDF.');
}

// ============================================================
// RESTART APP
// ============================================================
function restartApp() {
  // Reset state
  State.profile     = {};
  State.quizScore   = 0;
  State.quizIndex   = 0;
  State.quizAnswers = [];
  clearInterval(State.timerInterval);

  // Reset form fields
  document.getElementById('inp-name').value    = '';
  document.getElementById('inp-age').value     = '';
  document.getElementById('inp-weight').value  = '';
  document.getElementById('inp-height').value  = '';
  document.getElementById('inp-sleep').value   = '';
  document.getElementById('inp-water').value   = '';
  document.getElementById('inp-activity').value = '';
  document.querySelectorAll('.goal-card').forEach(c => c.classList.remove('selected'));
  document.querySelectorAll('.diet-btn').forEach(b => b.classList.remove('selected'));
  document.querySelectorAll('input[type="checkbox"]').forEach(c => c.checked = false);
  document.querySelectorAll('input[type="radio"]').forEach(r => r.checked = false);

  // Reset steps
  document.querySelectorAll('.step').forEach(s => { s.classList.remove('active','done'); });
  document.getElementById('step1').classList.add('active');

  // Reset BMI
  document.getElementById('bmi-val').textContent = '--';
  document.getElementById('bmi-cat').textContent = 'Enter weight & height';
  document.getElementById('bmi-fill').style.width = '0%';

  goTo('screen-home');
  showToast('🔄 App reset! Start fresh.');
}
"""
============================================================
  FITGENIUS — FLASK BACKEND API
  Routes: /api/analyze | /api/quiz-result | /api/report
  Run: python app.py  →  http://localhost:5000
============================================================
"""

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import math, os, json
from datetime import datetime

app = Flask(__name__, static_folder=".")
CORS(app)   # Allow JS frontend to call this API

# ============================================================
# SERVE FRONTEND (index.html)
# ============================================================
@app.route("/")
def index():
    return send_from_directory(".", "index.html")

@app.route("/<path:filename>")
def static_files(filename):
    return send_from_directory(".", filename)


# ============================================================
# HELPER — BMI CALCULATOR
# ============================================================
def calc_bmi(weight_kg, height_cm):
    h = height_cm / 100
    if h == 0:
        return 0
    return round(weight_kg / (h * h), 1)


def bmi_category(bmi):
    if bmi < 18.5:
        return "Underweight", "#00cfff"
    elif bmi < 25:
        return "Normal Weight", "#00ff88"
    elif bmi < 30:
        return "Overweight", "#ffcc00"
    else:
        return "Obese", "#ff3c6f"


# ============================================================
# HELPER — CALORIE CALCULATOR (Mifflin-St Jeor)
# ============================================================
def calc_calories(profile):
    w = profile["weight"]
    h = profile["height"]
    a = profile["age"]
    g = profile["gender"]
    activity = profile["activity"]
    goal = profile["goal"]

    if g == "Male":
        bmr = 10 * w + 6.25 * h - 5 * a + 5
    else:
        bmr = 10 * w + 6.25 * h - 5 * a - 161

    act_mult = {
        "Sedentary": 1.2,
        "Light":     1.375,
        "Moderate":  1.55,
        "Active":    1.725,
        "Athlete":   1.9
    }
    tdee = bmr * act_mult.get(activity, 1.55)

    if goal == "Weight Loss":
        tdee -= 400
    elif goal == "Muscle Gain":
        tdee += 300

    return round(tdee)


# ============================================================
# HELPER — MACRO CALCULATOR
# ============================================================
def calc_macros(calories, goal):
    if goal == "Muscle Gain":
        protein = round((calories * 0.30) / 4)
        carbs   = round((calories * 0.45) / 4)
        fat     = round((calories * 0.25) / 9)
    elif goal in ["Weight Loss", "Keto"]:
        protein = round((calories * 0.35) / 4)
        carbs   = round((calories * 0.30) / 4)
        fat     = round((calories * 0.35) / 9)
    else:
        protein = round((calories * 0.25) / 4)
        carbs   = round((calories * 0.50) / 4)
        fat     = round((calories * 0.25) / 9)
    return {"protein": protein, "carbs": carbs, "fat": fat}


# ============================================================
# HELPER — IDEAL WEIGHT (Devine Formula)
# ============================================================
def ideal_weight(height_cm, gender):
    h_in = (height_cm - 152.4) / 2.54
    if gender == "Male":
        return round(50 + 2.3 * h_in, 1)
    else:
        return round(45.5 + 2.3 * h_in, 1)


# ============================================================
# HELPER — WATER INTAKE RECOMMENDATION
# ============================================================
def water_recommendation(weight_kg, activity):
    base = weight_kg * 0.033          # 33ml per kg
    if activity in ["Active", "Athlete"]:
        base += 0.5                   # +500ml for heavy activity
    return round(base, 1)             # in litres


# ============================================================
# HELPER — HEALTH TIPS ENGINE
# ============================================================
def get_tips(profile):
    goal   = profile.get("goal", "Stay Fit")
    bmi    = profile.get("bmi", 22)
    sleep  = profile.get("sleep", 7)
    water  = profile.get("water", 8)
    issues = profile.get("healthIssues", [])

    tips = [
        "Drink at least 8–10 glasses of water daily. Add lemon for extra minerals.",
        f"Aim for 7–9 hours of sleep. {'You reported only ' + str(sleep) + ' hrs — please improve this!' if sleep < 7 else 'Great sleep habit!'}",
        "Eat whole, unprocessed foods 80% of the time (the 80/20 rule).",
        "Walk at least 8,000–10,000 steps daily for metabolic health.",
        "Practice mindfulness or meditation for 10 minutes daily.",
        "Get 15–20 min of morning sunlight for serotonin and vitamin D.",
    ]

    goal_tips = {
        "Weight Loss": [
            "Eat in a 300–500 kcal deficit. Never go below 1200 kcal (women) / 1500 kcal (men).",
            "Try 16:8 Intermittent Fasting to naturally reduce intake.",
        ],
        "Muscle Gain": [
            "Progressive overload: increase weight or reps every 1–2 weeks.",
            f"Eat {round(profile.get('weight',70) * 1.8)}g–{round(profile.get('weight',70) * 2.2)}g of protein daily for your weight.",
        ],
        "Stay Fit": [
            "Mix cardio and strength training 3:2 for optimal fitness.",
            "Follow 5 balanced meals — consistency beats perfection.",
        ],
        "Endurance": [
            "Increase weekly mileage by max 10% to avoid injury.",
            "Carb-load 48 hours before long runs. Refuel within 30 min post-workout.",
        ],
        "Flexibility": [
            "Hold stretches 30–60 sec. Exhale to deepen the stretch.",
            "Daily 10-min morning mobility work pays huge dividends.",
        ],
        "Stress Relief": [
            "Limit caffeine after 2 PM. Try ashwagandha tea instead.",
            "Journal 3 gratitude points before bed to rewire your mindset.",
        ],
    }
    tips += goal_tips.get(goal, goal_tips["Stay Fit"])

    issue_tips = {
        "Diabetes":     "Avoid refined sugar and high-GI foods. Walk after every meal.",
        "Hypertension": "Reduce sodium to <2g/day. Practice deep breathing daily.",
        "Back Pain":    "Strengthen your core. Prefer swimming and yoga over heavy lifting.",
        "Knee Pain":    "Avoid high-impact moves. Do cycling/swimming and quad strengthening.",
        "Heart Issue":  "Consult your doctor first. Prefer walking and Mediterranean diet.",
    }
    for issue in issues:
        if issue in issue_tips:
            tips.append(issue_tips[issue])

    if bmi > 30:
        tips.append("Focus on sustainable 0.5 kg/week loss. Avoid crash diets.")
    if bmi < 18.5:
        tips.append("Add calorie-dense healthy foods: nuts, avocado, dairy, whole grains.")

    return tips[:8]


# ============================================================
# WORKOUT PLANS DATA
# ============================================================
WORKOUT_PLANS = {
    "Weight Loss": [
        {"day": "Mon", "title": "HIIT Cardio",       "exercises": ["Jumping Jacks ×30", "Burpees ×15", "Mountain Climbers ×20", "Jump Rope 3 min"]},
        {"day": "Tue", "title": "Full Body Circuit",  "exercises": ["Push-ups ×20", "Squats ×25", "Lunges ×15 each", "Plank 1 min"]},
        {"day": "Wed", "title": "Active Recovery",    "exercises": ["Brisk Walk 45 min", "Light Yoga 20 min", "Foam Rolling"]},
        {"day": "Thu", "title": "Cardio + Core",      "exercises": ["Treadmill 30 min", "Bicycle Crunches ×20", "Leg Raises ×15", "Russian Twist ×20"]},
        {"day": "Fri", "title": "Strength Circuit",   "exercises": ["DB Rows ×15", "Deadlifts ×12", "Overhead Press ×12", "Step-Ups ×20"]},
        {"day": "Sat", "title": "Cardio Blast",       "exercises": ["Cycling 45 min", "Swimming 30 min", "Stair Climbing 20 min"]},
        {"day": "Sun", "title": "REST & Recover",     "exercises": ["Stretching 30 min", "Meditation 15 min", "Light Walk"]},
    ],
    "Muscle Gain": [
        {"day": "Mon", "title": "Chest & Triceps",    "exercises": ["Bench Press 4×8", "Incline DB Press 3×10", "Cable Flyes 3×12", "Tricep Dips 3×12"]},
        {"day": "Tue", "title": "Back & Biceps",      "exercises": ["Pull-ups 4×8", "Barbell Row 4×8", "Lat Pulldown 3×10", "Bicep Curls 3×12"]},
        {"day": "Wed", "title": "Legs",               "exercises": ["Squats 4×8", "Romanian DL 3×10", "Leg Press 3×12", "Calf Raises 4×15"]},
        {"day": "Thu", "title": "Shoulders",          "exercises": ["Overhead Press 4×8", "Lateral Raises 3×12", "Front Raises 3×12", "Face Pulls 3×15"]},
        {"day": "Fri", "title": "Full Body Power",    "exercises": ["Deadlift 4×5", "Pull-ups 3×8", "Dips 3×10", "Farmer Carries"]},
        {"day": "Sat", "title": "Arms + Core",        "exercises": ["Hammer Curls 3×12", "Skull Crushers 3×12", "Plank 3×1 min", "Ab Wheel 3×10"]},
        {"day": "Sun", "title": "REST",               "exercises": ["Active Recovery", "Protein-rich Meal", "Sleep 8+ hrs"]},
    ],
    "Stay Fit": [
        {"day": "Mon", "title": "Full Body",          "exercises": ["Squats ×20", "Push-ups ×15", "Pull-ups ×10", "Plank 1 min"]},
        {"day": "Tue", "title": "Cardio",             "exercises": ["Jogging 30 min", "Jump Rope 10 min", "Cool Down Stretch"]},
        {"day": "Wed", "title": "Yoga & Flex",        "exercises": ["Sun Salutation ×5", "Warrior Poses", "Hip Flexor Stretch", "Savasana"]},
        {"day": "Thu", "title": "Functional",         "exercises": ["KB Swings ×20", "Box Jumps ×10", "Bear Crawl 20m", "Turkish Get-ups"]},
        {"day": "Fri", "title": "Cardio Mix",         "exercises": ["Cycling 30 min", "HIIT 10 min", "Core Routine 15 min"]},
        {"day": "Sat", "title": "Outdoor",            "exercises": ["Hiking / Run 45 min", "Bodyweight Circuit", "Nature Walk"]},
        {"day": "Sun", "title": "REST",               "exercises": ["Light Stretching", "Deep Breathing", "Relax & Recharge"]},
    ],
}
for goal in ["Endurance", "Flexibility", "Stress Relief"]:
    WORKOUT_PLANS[goal] = WORKOUT_PLANS["Stay Fit"]   # fallback


# ============================================================
# DIET PLANS DATA
# ============================================================
DIET_PLANS = {
    "Vegetarian": [
        {"time": "7:00 AM",  "name": "Breakfast",    "items": ["Oats + Banana + Nuts", "Green Tea / Milk"],                "cal": "~380 kcal"},
        {"time": "10:00 AM", "name": "Mid-Morning",  "items": ["Apple + Peanut Butter", "OR Mixed Nuts"],                   "cal": "~180 kcal"},
        {"time": "1:00 PM",  "name": "Lunch",        "items": ["Dal + Brown Rice", "2 Rotis + Sabzi", "Curd / Raita"],      "cal": "~550 kcal"},
        {"time": "4:00 PM",  "name": "Snack",        "items": ["Sprouts Chaat", "OR Makhana + Green Tea"],                  "cal": "~180 kcal"},
        {"time": "7:30 PM",  "name": "Dinner",       "items": ["Paneer Bhurji + Roti", "Veg Soup + Salad"],                 "cal": "~450 kcal"},
    ],
    "Non-Vegetarian": [
        {"time": "7:00 AM",  "name": "Breakfast",    "items": ["3 Egg Whites + 1 Yolk", "Whole Wheat Toast", "Orange"],     "cal": "~400 kcal"},
        {"time": "10:00 AM", "name": "Mid-Morning",  "items": ["Greek Yogurt + Berries", "OR Chicken Sandwich"],            "cal": "~220 kcal"},
        {"time": "1:00 PM",  "name": "Lunch",        "items": ["Grilled Chicken 150g", "Brown Rice + Salad"],               "cal": "~600 kcal"},
        {"time": "4:00 PM",  "name": "Snack",        "items": ["Boiled Eggs ×2", "OR Tuna Crackers"],                       "cal": "~200 kcal"},
        {"time": "7:30 PM",  "name": "Dinner",       "items": ["Fish Curry / Chicken", "Veggies Stir-Fry", "Salad"],        "cal": "~500 kcal"},
    ],
    "Vegan": [
        {"time": "7:00 AM",  "name": "Breakfast",    "items": ["Smoothie Bowl", "Chia + Flaxseed", "Plant Milk + Berries"], "cal": "~380 kcal"},
        {"time": "10:00 AM", "name": "Mid-Morning",  "items": ["Almonds + Dates", "OR Vegan Protein Bar"],                  "cal": "~200 kcal"},
        {"time": "1:00 PM",  "name": "Lunch",        "items": ["Tofu Stir-Fry + Quinoa", "Kidney Beans Curry"],             "cal": "~550 kcal"},
        {"time": "4:00 PM",  "name": "Snack",        "items": ["Hummus + Veggie Sticks", "OR Edamame"],                     "cal": "~170 kcal"},
        {"time": "7:30 PM",  "name": "Dinner",       "items": ["Lentil Dal + Roti", "Roasted Veggies", "Tempeh"],           "cal": "~480 kcal"},
    ],
    "Keto": [
        {"time": "8:00 AM",  "name": "Breakfast",    "items": ["3 Eggs in Butter", "Avocado Slices", "MCT Coffee"],         "cal": "~450 kcal"},
        {"time": "12:00 PM", "name": "Lunch",        "items": ["Grilled Salmon 200g", "Cauliflower Rice", "Greens"],        "cal": "~550 kcal"},
        {"time": "4:00 PM",  "name": "Snack",        "items": ["Cheese Cubes", "OR Peanut Butter + Celery"],               "cal": "~200 kcal"},
        {"time": "8:00 PM",  "name": "Dinner",       "items": ["Chicken Thighs (skin-on)", "Broccoli + Butter", "Salad"],  "cal": "~550 kcal"},
    ],
    "Intermittent Fasting": [
        {"time": "12:00 PM", "name": "Meal 1",       "items": ["Protein-rich Meal", "Chicken/Paneer/Eggs + Rice"],          "cal": "~600 kcal"},
        {"time": "3:00 PM",  "name": "Meal 2",       "items": ["Greek Yogurt + Nuts", "OR Fruits + Protein Shake"],         "cal": "~300 kcal"},
        {"time": "7:00 PM",  "name": "Meal 3",       "items": ["Grilled Protein", "High-Fiber Veggies", "Salad"],           "cal": "~600 kcal"},
        {"time": "After 8PM","name": "Fasting",      "items": ["Water only", "Black Coffee / Herbal Tea"],                  "cal": "0 kcal"},
    ],
}


# ============================================================
# API ROUTE 1 — /api/analyze
# POST: { profile: {...} }
# Returns full analysis: bmi, calories, macros, workout, diet, tips
# ============================================================
@app.route("/api/analyze", methods=["POST"])
def analyze():
    data = request.get_json()
    if not data or "profile" not in data:
        return jsonify({"error": "Missing profile data"}), 400

    p = data["profile"]

    # --- Calculate everything in Python ---
    bmi       = calc_bmi(p["weight"], p["height"])
    bmi_cat, bmi_color = bmi_category(bmi)
    calories  = calc_calories(p)
    macros    = calc_macros(calories, p.get("goal", "Stay Fit"))
    ideal_wt  = ideal_weight(p["height"], p["gender"])
    water_L   = water_recommendation(p["weight"], p.get("activity", "Moderate"))
    tips      = get_tips({**p, "bmi": bmi})

    goal      = p.get("goal", "Stay Fit")
    diet_pref = p.get("diet", "Vegetarian")

    workout_plan = WORKOUT_PLANS.get(goal, WORKOUT_PLANS["Stay Fit"])
    diet_plan    = DIET_PLANS.get(diet_pref, DIET_PLANS["Vegetarian"])

    return jsonify({
        "status": "success",
        "timestamp": datetime.now().isoformat(),
        "bmi": {
            "value":    bmi,
            "category": bmi_cat,
            "color":    bmi_color,
            "ideal_weight_kg": ideal_wt
        },
        "nutrition": {
            "daily_calories": calories,
            "macros": macros,
            "water_litres": water_L,
            "water_glasses": round(water_L / 0.25)   # 250ml per glass
        },
        "workout_plan": workout_plan,
        "diet_plan":    diet_plan,
        "tips":         tips,
        "profile_summary": {
            "name":     p.get("name"),
            "goal":     goal,
            "diet":     diet_pref,
            "activity": p.get("activity")
        }
    })


# ============================================================
# API ROUTE 2 — /api/quiz-result
# POST: { score, total, answers: [...] }
# Returns: label, percentage, feedback
# ============================================================
@app.route("/api/quiz-result", methods=["POST"])
def quiz_result():
    data = request.get_json()
    score   = data.get("score", 0)
    total   = data.get("total", 150)
    answers = data.get("answers", [])

    pct = round((score / total) * 100) if total > 0 else 0

    if pct >= 80:
        label    = "Expert 🏆"
        feedback = "Outstanding! You have excellent fitness knowledge. Focus on advanced techniques and recovery optimization."
        color    = "#00ff88"
    elif pct >= 60:
        label    = "Intermediate 💪"
        feedback = "Good knowledge base! You understand the fundamentals. Deepen your understanding of nutrition and periodization."
        color    = "#00cfff"
    elif pct >= 40:
        label    = "Beginner 🌱"
        feedback = "You're getting started! Learn about macro tracking, progressive overload, and sleep's role in fitness."
        color    = "#ffcc00"
    else:
        label    = "Novice — Keep Learning!"
        feedback = "Great that you're here! Start with basics: drink more water, sleep 7–9 hrs, and walk 30 min daily."
        color    = "#ff3c6f"

    correct_count = sum(1 for a in answers if a.get("isCorrect"))

    return jsonify({
        "status":        "success",
        "score":         score,
        "total":         total,
        "percentage":    pct,
        "correct_count": correct_count,
        "label":         label,
        "feedback":      feedback,
        "color":         color
    })


# ============================================================
# API ROUTE 3 — /api/save-profile  (optional persistence)
# POST: { profile, analysis }  → saves to profiles.json
# ============================================================
@app.route("/api/save-profile", methods=["POST"])
def save_profile():
    data = request.get_json()
    profiles_file = "profiles.json"

    try:
        if os.path.exists(profiles_file):
            with open(profiles_file, "r") as f:
                profiles = json.load(f)
        else:
            profiles = []

        entry = {
            "saved_at": datetime.now().isoformat(),
            "profile":  data.get("profile"),
            "analysis": data.get("analysis")
        }
        profiles.append(entry)

        with open(profiles_file, "w") as f:
            json.dump(profiles, f, indent=2)

        return jsonify({"status": "saved", "total_profiles": len(profiles)})

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ============================================================
# API ROUTE 4 — /api/profiles  (view saved profiles)
# GET: returns all saved profiles
# ============================================================
@app.route("/api/profiles", methods=["GET"])
def get_profiles():
    profiles_file = "profiles.json"
    if not os.path.exists(profiles_file):
        return jsonify({"profiles": [], "count": 0})
    with open(profiles_file, "r") as f:
        profiles = json.load(f)
    return jsonify({"profiles": profiles, "count": len(profiles)})


# ============================================================
# API ROUTE 5 — /api/health  (ping / status check)
# ============================================================
@app.route("/api/health", methods=["GET"])
def health_check():
    return jsonify({
        "status":  "running",
        "app":     "FitGenius Backend",
        "version": "1.0.0",
        "time":    datetime.now().isoformat()
    })


# ============================================================
# RUN SERVER
# ============================================================
if __name__ == "__main__":
    print("\n" + "="*50)
    print("  🔥 FitGenius Flask API — RUNNING")
    print("  📍 http://localhost:5000")
    print("  📍 API Base: http://localhost:5000/api")
    print("="*50 + "\n")
    app.run(debug=True, port=5000, host="0.0.0.0")
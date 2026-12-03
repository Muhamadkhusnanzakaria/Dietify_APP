function calculateBMR(gender, weight, height, age) {
  weight = parseFloat(weight);
  height = parseFloat(height);
  age = parseFloat(age);

  if (gender === "male") {
    return (10 * weight) + (6.25 * height) - (5 * age) + 5;
  } else {
    return (10 * weight) + (6.25 * height) - (5 * age) - 161;
  }
}

function calculateTDEE(bmr, activityFactor) {
  return bmr * parseFloat(activityFactor);
}

function recommendCalories(tdee, goal) {
  if (goal === "lose") return tdee - 500;
  if (goal === "gain") return tdee + 500;
  return tdee; 
}

module.exports = { calculateBMR, calculateTDEE, recommendCalories };
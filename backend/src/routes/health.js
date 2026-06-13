import { Router } from 'express';
import {
  calculateBMI,
  getBMILevel,
  calculateBMR,
  calculateTDEE,
  getCalorieTarget,
} from '../services/healthCalculator.js';

const router = Router();

router.post('/calculate', (req, res) => {
  try {
    const { sex, age, height, weight, goal, activityLevel } = req.body;
    const heightCm = Number(height);
    const weightKg = Number(weight);
    const bmi = calculateBMI(weightKg, heightCm);
    const bmiLevel = getBMILevel(bmi);
    const bmr = calculateBMR({ sex, weightKg, heightCm, age: Number(age) });
    const tdee = calculateTDEE(bmr, activityLevel || 'moderate');
    const calorieTarget = getCalorieTarget(tdee, goal || 'maintain');

    res.json({ bmi, bmiLevel, bmr, tdee, calorieTarget });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

export default router;

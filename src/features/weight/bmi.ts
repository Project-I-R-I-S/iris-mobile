/** WHO adult BMI bands. */
export function bmiCategory(bmi: number): { label: string; color: string } {
  if (bmi < 18.5) return { label: 'Underweight', color: 'blue10' };
  if (bmi < 25) return { label: 'Healthy range', color: 'green10' };
  if (bmi < 30) return { label: 'Overweight', color: 'orange10' };
  return { label: 'Obese', color: 'red10' };
}

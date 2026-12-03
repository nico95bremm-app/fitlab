import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bmiBodyFat, fatCategory, navyBodyFat } from './bodyfat.ts';

test('Navy-Formel Mann', () => {
  // 180 cm, Hals 38, Bauch 85 -> ca. 17 %
  const v = navyBodyFat('m', 180, 38, 85)!;
  assert.ok(v > 15 && v < 19, String(v));
});

test('Navy-Formel Frau braucht Hüfte', () => {
  assert.equal(navyBodyFat('w', 165, 32, 75), null);
  const v = navyBodyFat('w', 165, 32, 75, 100)!;
  assert.ok(v > 25 && v < 32, String(v));
});

test('BMI-Schätzung und Kategorie', () => {
  const m = bmiBodyFat('m', 80, 180, 30)!;
  assert.ok(m > 17 && m < 22, String(m));
  assert.equal(fatCategory('m', 12), 'athletisch');
  assert.equal(fatCategory('w', 30), 'durchschnittlich');
});

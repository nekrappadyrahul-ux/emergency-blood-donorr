import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDistanceKm,
  getCompatibilityRuleSummary,
  getDaysRemainingUntilEligible,
  isDonorCompatible,
  isDonorEligible,
  isValidDonorAge,
  isValidPhone,
  requiresHospitalConfirmation,
} from './compatibility.ts';

test('Red Blood Cells use standard ABO/Rh compatibility', () => {
  assert.equal(isDonorCompatible('O-', 'AB+', 'Red Blood Cells'), true);
  assert.equal(isDonorCompatible('O+', 'O-', 'Red Blood Cells'), false);
  assert.equal(isDonorCompatible('A-', 'A+', 'Red Blood Cells'), true);
  assert.equal(isDonorCompatible('B+', 'A+', 'Red Blood Cells'), false);
});

test('Plasma uses reverse ABO compatibility (AB universal donor, O universal recipient)', () => {
  assert.equal(isDonorCompatible('AB+', 'O-', 'Plasma'), true);
  assert.equal(isDonorCompatible('O-', 'AB+', 'Plasma'), false);
  assert.equal(isDonorCompatible('AB-', 'A+', 'Plasma'), true);
  assert.equal(isDonorCompatible('A+', 'B+', 'Plasma'), false);
});

test('Whole Blood requires same ABO group with compatible Rh', () => {
  assert.equal(isDonorCompatible('A-', 'A+', 'Whole Blood'), true);
  assert.equal(isDonorCompatible('A+', 'A-', 'Whole Blood'), false);
  assert.equal(isDonorCompatible('O-', 'A+', 'Whole Blood'), false);
  assert.equal(isDonorCompatible('O-', 'O+', 'Whole Blood'), true);
});

test('Platelets require hospital confirmation', () => {
  assert.equal(requiresHospitalConfirmation('Platelets'), true);
  assert.equal(requiresHospitalConfirmation('Red Blood Cells'), false);
  const summary = getCompatibilityRuleSummary('O+', 'Platelets');
  assert.equal(summary.requiresHospitalConfirm, true);
});

test('Donation interval enforces 90 days for men and 120 days for women', () => {
  const ref = new Date('2026-12-11T00:00:00Z');
  // 100 days ago: eligible for male (90d), ineligible for female (120d)
  const hundredDaysAgo = '2026-09-02';
  assert.equal(isDonorEligible(hundredDaysAgo, 'male', ref), true);
  assert.equal(isDonorEligible(hundredDaysAgo, 'female', ref), false);
  assert.equal(getDaysRemainingUntilEligible(hundredDaysAgo, 'female', ref), 20);

  // 125 days ago: eligible for both
  const oneTwentyFiveDaysAgo = '2026-08-08';
  assert.equal(isDonorEligible(oneTwentyFiveDaysAgo, 'female', ref), true);
  assert.equal(getDaysRemainingUntilEligible(oneTwentyFiveDaysAgo, 'female', ref), 0);
});

test('Haversine distance calculates real km between Sullia and Mangaluru', () => {
  const km = calculateDistanceKm(12.5649, 75.3911, 12.8673, 74.843);
  assert.ok(km > 55 && km < 75, `Expected ~68 km, got ${km}`);
});

test('Validation helpers enforce phone length and donor age 18-65', () => {
  assert.equal(isValidPhone('+91 98451 88201'), true);
  assert.equal(isValidPhone('12345'), false);
  assert.equal(isValidDonorAge(18), true);
  assert.equal(isValidDonorAge(65), true);
  assert.equal(isValidDonorAge(17), false);
  assert.equal(isValidDonorAge(66), false);
});

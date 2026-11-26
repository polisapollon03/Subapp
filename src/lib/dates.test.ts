// Run with: npm run test:dates  (uses Node's built-in TypeScript stripping and test runner)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addCycle, addMonths, daysBetween, relativeLabel, rollForward } from './dates.ts';

test('monthly keeps the anchor day after a short month', () => {
  assert.equal(addMonths('2026-01-31', 1, 31), '2026-02-28');
  assert.equal(addMonths('2026-02-28', 1, 31), '2026-03-31');
  assert.equal(addMonths('2028-01-31', 1, 31), '2028-02-29');
});

test('month arithmetic crosses year boundaries', () => {
  assert.equal(addMonths('2026-12-15', 1, 15), '2027-01-15');
  assert.equal(addCycle('2028-02-29', 'yearly', 29), '2029-02-28');
});

test('weekly adds seven days', () => {
  assert.equal(addCycle('2026-12-29', 'weekly', 29), '2027-01-05');
});

test('rollForward moves past dates to today or later', () => {
  assert.equal(rollForward('2026-01-10', 'monthly', 10, '2026-11-26'), '2026-12-10');
  assert.equal(rollForward('2026-11-10', 'monthly', 10, '2026-11-10'), '2026-11-10');
  assert.equal(rollForward('2026-11-30', 'weekly', 30, '2026-11-26'), '2026-11-30');
  assert.equal(rollForward('2024-03-01', 'yearly', 1, '2026-11-26'), '2027-03-01');
});

test('daysBetween and relative labels', () => {
  assert.equal(daysBetween('2026-11-26', '2026-11-27'), 1);
  assert.equal(daysBetween('2026-03-28', '2026-03-30'), 2); // across DST change
  assert.equal(relativeLabel('2026-11-26', '2026-11-26'), 'Today');
  assert.equal(relativeLabel('2026-11-27', '2026-11-26'), 'Tomorrow');
  assert.equal(relativeLabel('2026-11-30', '2026-11-26'), 'In 4 days');
});

/*
 * Tests for savings.js — run with:  node --test
 * (from the project root, or: node --test tests/savings.test.js)
 */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const Savings = require('../savings.js');

// ---------- computeTotals ----------

test('computeTotals: empty list gives zeros', () => {
  assert.deepEqual(Savings.computeTotals([]), {
    totalSaved: 0,
    totalWithdrawn: 0,
    balance: 0,
    count: 0,
  });
});

test('computeTotals: deposits and withdrawals sum correctly', () => {
  const totals = Savings.computeTotals([
    { type: 'deposit', amount: 200 },
    { type: 'deposit', amount: 200 },
    { type: 'withdrawal', amount: 50 },
  ]);
  assert.equal(totals.totalSaved, 400);
  assert.equal(totals.totalWithdrawn, 50);
  assert.equal(totals.balance, 350);
  assert.equal(totals.count, 3);
});

test('computeTotals: avoids floating point dust', () => {
  const totals = Savings.computeTotals([
    { type: 'deposit', amount: 0.1 },
    { type: 'deposit', amount: 0.2 },
  ]);
  assert.equal(totals.balance, 0.3);
});

test('computeTotals: tolerates non-array input', () => {
  assert.equal(Savings.computeTotals(null).balance, 0);
  assert.equal(Savings.computeTotals(undefined).count, 0);
});

// ---------- percentComplete ----------

test('percentComplete: basic percentages', () => {
  assert.equal(Savings.percentComplete(0, 1000), 0);
  assert.equal(Savings.percentComplete(500, 1000), 50);
  assert.equal(Savings.percentComplete(1000, 1000), 100);
  assert.equal(Savings.percentComplete(250, 1000), 25);
});

test('percentComplete: clamps above 100 and below 0', () => {
  assert.equal(Savings.percentComplete(1500, 1000), 100);
  assert.equal(Savings.percentComplete(-50, 1000), 0);
});

test('percentComplete: zero or invalid target returns 0', () => {
  assert.equal(Savings.percentComplete(500, 0), 0);
  assert.equal(Savings.percentComplete(500, -100), 0);
});

// ---------- monthsToTarget ----------

test('monthsToTarget: exact and rounded-up months', () => {
  assert.equal(Savings.monthsToTarget(0, 1000, 200), 5);
  assert.equal(Savings.monthsToTarget(200, 1000, 200), 4);
  assert.equal(Savings.monthsToTarget(0, 1000, 300), 4); // 3.33 -> 4
  assert.equal(Savings.monthsToTarget(999, 1000, 200), 1);
});

test('monthsToTarget: already reached returns 0', () => {
  assert.equal(Savings.monthsToTarget(1000, 1000, 200), 0);
  assert.equal(Savings.monthsToTarget(1200, 1000, 200), 0);
});

test('monthsToTarget: no monthly contribution returns null', () => {
  assert.equal(Savings.monthsToTarget(0, 1000, 0), null);
  assert.equal(Savings.monthsToTarget(500, 1000, -10), null);
});

// ---------- estimatedCompletionDate ----------

test('estimatedCompletionDate: adds whole calendar months', () => {
  const from = new Date(2026, 0, 15); // 15 Jan 2026
  const result = Savings.estimatedCompletionDate(from, 5);
  assert.equal(result.getFullYear(), 2026);
  assert.equal(result.getMonth(), 5); // June
  assert.equal(result.getDate(), 15);
});

test('estimatedCompletionDate: crosses year boundary', () => {
  const from = new Date(2026, 10, 10); // 10 Nov 2026
  const result = Savings.estimatedCompletionDate(from, 3);
  assert.equal(result.getFullYear(), 2027);
  assert.equal(result.getMonth(), 1); // February
  assert.equal(result.getDate(), 10);
});

test('estimatedCompletionDate: clamps month-end overflow', () => {
  const from = new Date(2026, 0, 31); // 31 Jan 2026
  const result = Savings.estimatedCompletionDate(from, 1);
  assert.equal(result.getMonth(), 1); // February, not March
  assert.equal(result.getDate(), 28); // 2026 is not a leap year
});

test('estimatedCompletionDate: zero months returns same date, null returns null', () => {
  const from = new Date(2026, 5, 1);
  const same = Savings.estimatedCompletionDate(from, 0);
  assert.equal(same.getTime(), from.getTime());
  assert.notEqual(same, from); // a copy, not the same object
  assert.equal(Savings.estimatedCompletionDate(from, null), null);
});

// ---------- summarise ----------

test('summarise: combines totals, percent, months and date', () => {
  const summary = Savings.summarise(
    [
      { type: 'deposit', amount: 200 },
      { type: 'deposit', amount: 200 },
    ],
    1000,
    200,
    new Date(2026, 0, 1)
  );
  assert.equal(summary.balance, 400);
  assert.equal(summary.percentComplete, 40);
  assert.equal(summary.monthsRemaining, 3);
  assert.equal(summary.reached, false);
  assert.equal(summary.estimatedCompletionDate.getMonth(), 3); // April 2026
});

test('summarise: reached target reports reached=true and 0 months', () => {
  const summary = Savings.summarise(
    [{ type: 'deposit', amount: 1000 }],
    1000,
    200,
    new Date(2026, 0, 1)
  );
  assert.equal(summary.reached, true);
  assert.equal(summary.monthsRemaining, 0);
  assert.equal(summary.percentComplete, 100);
});

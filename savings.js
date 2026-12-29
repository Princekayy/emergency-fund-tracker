/*
 * savings.js — pure money maths for the Emergency Fund Tracker.
 *
 * No DOM, no storage, no side effects: every function takes plain data in
 * and returns plain data out, which makes the logic easy to unit-test in
 * Node and reuse in the browser.
 *
 * Loaded as a UMD module: in the browser it attaches `Savings` to the
 * global scope; in Node it is exported via module.exports.
 */
(function (global, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    global.Savings = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /**
   * Round a money value to 2 decimal places, avoiding float dust
   * (e.g. 0.1 + 0.2 = 0.30000000000000004).
   */
  function roundMoney(value) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  }

  /**
   * Coerce a value to a finite number, falling back to 0.
   */
  function toAmount(value) {
    var n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  /**
   * Total up a list of entries.
   * Each entry is { type: 'deposit' | 'withdrawal', amount: number }.
   *
   * Returns { totalSaved, totalWithdrawn, balance, count } where
   * totalSaved is the sum of all deposits, totalWithdrawn the sum of all
   * withdrawals, and balance = totalSaved - totalWithdrawn.
   */
  function computeTotals(entries) {
    var list = Array.isArray(entries) ? entries : [];
    var totalSaved = 0;
    var totalWithdrawn = 0;

    list.forEach(function (entry) {
      if (!entry) return;
      var amount = Math.abs(toAmount(entry.amount));
      if (entry.type === 'withdrawal') {
        totalWithdrawn += amount;
      } else {
        // Anything that is not a withdrawal is treated as a deposit.
        totalSaved += amount;
      }
    });

    totalSaved = roundMoney(totalSaved);
    totalWithdrawn = roundMoney(totalWithdrawn);

    return {
      totalSaved: totalSaved,
      totalWithdrawn: totalWithdrawn,
      balance: roundMoney(totalSaved - totalWithdrawn),
      count: list.length,
    };
  }

  /**
   * Percentage of the target reached, clamped to 0–100.
   * Returns 0 when the target is not a positive number.
   */
  function percentComplete(balance, target) {
    var t = toAmount(target);
    if (t <= 0) return 0;
    var pct = (toAmount(balance) / t) * 100;
    if (pct < 0) return 0;
    if (pct > 100) return 100;
    return Math.round(pct * 10) / 10;
  }

  /**
   * Whole months needed to reach the target at a fixed monthly
   * contribution. Returns:
   *   0    — target already reached
   *   null — unreachable (no positive monthly contribution and target not met)
   *   n    — number of monthly contributions still needed
   */
  function monthsToTarget(balance, target, monthlyContribution) {
    var remaining = roundMoney(toAmount(target) - toAmount(balance));
    if (remaining <= 0) return 0;
    var monthly = toAmount(monthlyContribution);
    if (monthly <= 0) return null;
    return Math.ceil(remaining / monthly);
  }

  /**
   * Estimated completion date: `fromDate` plus `months` calendar months.
   * Handles month-end overflow the way Date does natively is NOT what we
   * want (31 Jan + 1 month -> early March), so the day is clamped to the
   * last day of the target month.
   *
   * Returns a new Date, or null when months is null/negative/not finite.
   * A months value of 0 returns a copy of fromDate.
   */
  function estimatedCompletionDate(fromDate, months) {
    if (months === null || months === undefined) return null;
    var m = Number(months);
    if (!Number.isFinite(m) || m < 0) return null;

    var start = fromDate instanceof Date ? new Date(fromDate.getTime()) : new Date(fromDate);
    if (Number.isNaN(start.getTime())) return null;
    if (m === 0) return start;

    var day = start.getDate();
    var targetMonthIndex = start.getMonth() + m;
    var year = start.getFullYear() + Math.floor(targetMonthIndex / 12);
    var month = ((targetMonthIndex % 12) + 12) % 12;
    var lastDayOfMonth = new Date(year, month + 1, 0).getDate();

    return new Date(
      year,
      month,
      Math.min(day, lastDayOfMonth),
      start.getHours(),
      start.getMinutes(),
      start.getSeconds(),
      start.getMilliseconds()
    );
  }

  /**
   * Convenience summary combining the functions above.
   * Returns { totals fields..., percentComplete, monthsRemaining,
   *           estimatedCompletionDate, reached }.
   */
  function summarise(entries, target, monthlyContribution, fromDate) {
    var totals = computeTotals(entries);
    var months = monthsToTarget(totals.balance, target, monthlyContribution);
    return {
      totalSaved: totals.totalSaved,
      totalWithdrawn: totals.totalWithdrawn,
      balance: totals.balance,
      count: totals.count,
      percentComplete: percentComplete(totals.balance, target),
      monthsRemaining: months,
      estimatedCompletionDate: estimatedCompletionDate(fromDate || new Date(), months),
      reached: months === 0,
    };
  }

  return {
    roundMoney: roundMoney,
    computeTotals: computeTotals,
    percentComplete: percentComplete,
    monthsToTarget: monthsToTarget,
    estimatedCompletionDate: estimatedCompletionDate,
    summarise: summarise,
  };
});

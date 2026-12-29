/*
 * app.js — UI wiring for the Emergency Fund Tracker.
 *
 * All money maths lives in savings.js (window.Savings). This file only
 * handles state, localStorage persistence and DOM updates.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'emergency-fund-tracker:v1';

  var DEFAULTS = {
    target: 1000,
    monthlyContribution: 200,
    entries: [],
  };

  var gbp = new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
  });

  // ---------- State ----------

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaults();
      var parsed = JSON.parse(raw);
      return {
        target: isPositiveNumber(parsed.target) ? parsed.target : DEFAULTS.target,
        monthlyContribution:
          typeof parsed.monthlyContribution === 'number' && parsed.monthlyContribution >= 0
            ? parsed.monthlyContribution
            : DEFAULTS.monthlyContribution,
        entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      };
    } catch (e) {
      return cloneDefaults();
    }
  }

  function cloneDefaults() {
    return {
      target: DEFAULTS.target,
      monthlyContribution: DEFAULTS.monthlyContribution,
      entries: [],
    };
  }

  function isPositiveNumber(n) {
    return typeof n === 'number' && Number.isFinite(n) && n > 0;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Storage full or unavailable (e.g. private mode): the app still
      // works for this session, entries just won't persist.
    }
  }

  var state = loadState();

  // ---------- DOM ----------

  var els = {
    balanceValue: document.getElementById('balance-value'),
    targetValue: document.getElementById('target-value'),
    progressBar: document.getElementById('progress-bar'),
    progressFill: document.getElementById('progress-fill'),
    progressText: document.getElementById('progress-text'),
    completionText: document.getElementById('completion-text'),
    statSaved: document.getElementById('stat-saved'),
    statWithdrawn: document.getElementById('stat-withdrawn'),
    statCount: document.getElementById('stat-count'),
    entryForm: document.getElementById('entry-form'),
    entryType: document.getElementById('entry-type'),
    entryAmount: document.getElementById('entry-amount'),
    entryDate: document.getElementById('entry-date'),
    entryNote: document.getElementById('entry-note'),
    formError: document.getElementById('form-error'),
    settingsForm: document.getElementById('settings-form'),
    settingTarget: document.getElementById('setting-target'),
    settingMonthly: document.getElementById('setting-monthly'),
    entryList: document.getElementById('entry-list'),
    emptyText: document.getElementById('empty-text'),
  };

  function formatDateForDisplay(isoDate) {
    var d = new Date(isoDate + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return isoDate;
    return d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  function formatCompletionDate(date) {
    return date.toLocaleDateString('en-GB', {
      month: 'long',
      year: 'numeric',
    });
  }

  function render() {
    var summary = Savings.summarise(
      state.entries,
      state.target,
      state.monthlyContribution,
      new Date()
    );

    els.balanceValue.textContent = gbp.format(summary.balance);
    els.targetValue.textContent = gbp.format(state.target);

    els.progressFill.style.width = summary.percentComplete + '%';
    els.progressBar.setAttribute('aria-valuenow', String(Math.round(summary.percentComplete)));
    els.progressText.textContent =
      summary.percentComplete + '% of target saved — ' +
      gbp.format(Math.max(state.target - summary.balance, 0)) + ' to go';

    if (summary.reached) {
      els.completionText.textContent = 'Target reached — your emergency fund is fully funded. 🎉';
    } else if (summary.monthsRemaining === null) {
      els.completionText.textContent =
        'Set a monthly contribution above £0 to see when you will reach your target.';
    } else {
      els.completionText.textContent =
        'At ' + gbp.format(state.monthlyContribution) + ' a month, you will reach your target in ' +
        summary.monthsRemaining + (summary.monthsRemaining === 1 ? ' month' : ' months') +
        ' — around ' + formatCompletionDate(summary.estimatedCompletionDate) + '.';
    }

    els.statSaved.textContent = gbp.format(summary.totalSaved);
    els.statWithdrawn.textContent = gbp.format(summary.totalWithdrawn);
    els.statCount.textContent = String(summary.count);

    renderEntries();
  }

  function renderEntries() {
    els.entryList.innerHTML = '';
    els.emptyText.hidden = state.entries.length > 0;

    // Newest first, by date then by insertion order.
    var sorted = state.entries.slice().sort(function (a, b) {
      if (a.date === b.date) return b.id - a.id;
      return a.date < b.date ? 1 : -1;
    });

    sorted.forEach(function (entry) {
      var li = document.createElement('li');
      li.className = 'entry';

      var main = document.createElement('div');
      main.className = 'entry-main';

      var note = document.createElement('div');
      note.className = 'entry-note';
      note.textContent = entry.note || (entry.type === 'withdrawal' ? 'Withdrawal' : 'Deposit');

      var meta = document.createElement('div');
      meta.className = 'entry-meta';
      meta.textContent =
        (entry.type === 'withdrawal' ? 'Withdrawal' : 'Deposit') +
        ' · ' + formatDateForDisplay(entry.date);

      main.appendChild(note);
      main.appendChild(meta);

      var amount = document.createElement('div');
      amount.className = 'entry-amount ' + entry.type;
      amount.textContent = (entry.type === 'withdrawal' ? '−' : '+') + gbp.format(entry.amount);

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn-delete';
      del.textContent = 'Delete';
      del.setAttribute(
        'aria-label',
        'Delete ' + (entry.type === 'withdrawal' ? 'withdrawal' : 'deposit') +
          ' of ' + gbp.format(entry.amount) + ' on ' + formatDateForDisplay(entry.date)
      );
      del.addEventListener('click', function () {
        state.entries = state.entries.filter(function (e) { return e.id !== entry.id; });
        saveState();
        render();
      });

      li.appendChild(main);
      li.appendChild(amount);
      li.appendChild(del);
      els.entryList.appendChild(li);
    });
  }

  // ---------- Events ----------

  function showError(message) {
    els.formError.textContent = message;
    els.formError.hidden = !message;
  }

  els.entryForm.addEventListener('submit', function (event) {
    event.preventDefault();
    showError('');

    var amount = Number(els.entryAmount.value);
    var date = els.entryDate.value;

    if (!Number.isFinite(amount) || amount <= 0) {
      showError('Please enter an amount greater than £0.');
      els.entryAmount.focus();
      return;
    }
    if (!date) {
      showError('Please choose a date.');
      els.entryDate.focus();
      return;
    }

    state.entries.push({
      id: Date.now(),
      type: els.entryType.value === 'withdrawal' ? 'withdrawal' : 'deposit',
      amount: Savings.roundMoney(amount),
      date: date,
      note: els.entryNote.value.trim(),
    });

    saveState();
    render();

    els.entryAmount.value = '';
    els.entryNote.value = '';
    els.entryAmount.focus();
  });

  els.settingsForm.addEventListener('submit', function (event) {
    event.preventDefault();

    var target = Number(els.settingTarget.value);
    var monthly = Number(els.settingMonthly.value);

    if (isPositiveNumber(target)) state.target = target;
    if (Number.isFinite(monthly) && monthly >= 0) state.monthlyContribution = monthly;

    els.settingTarget.value = state.target;
    els.settingMonthly.value = state.monthlyContribution;

    saveState();
    render();
  });

  // ---------- Init ----------

  function todayISO() {
    var now = new Date();
    var month = String(now.getMonth() + 1).padStart(2, '0');
    var day = String(now.getDate()).padStart(2, '0');
    return now.getFullYear() + '-' + month + '-' + day;
  }

  els.entryDate.value = todayISO();
  els.settingTarget.value = state.target;
  els.settingMonthly.value = state.monthlyContribution;
  render();
})();

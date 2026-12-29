# Emergency Fund Tracker

A simple, free web app that helps you set a savings target, track deposits and withdrawals, and see exactly when your emergency fund will be fully funded.

**Live demo:** _Coming soon — once GitHub Pages is enabled, the app will be live at `https://<username>.github.io/emergency-fund-tracker/` (replace `<username>` with the GitHub account name)._

## Features

- **Set your own target** — defaults to £1,000, editable at any time
- **Log entries** — deposits and withdrawals with an amount, date and optional note
- **Progress at a glance** — current balance, a progress bar and the percentage of your target saved
- **A plan that answers "when?"** — set a monthly contribution (default £200) and the app calculates the months remaining and an estimated completion date
- **Stats row** — total saved, total withdrawn and number of entries
- **Entry history** — newest first, with a delete button on every entry
- **Private by design** — everything is stored in your browser's localStorage; no account, no sign-up, no data leaves your device
- **Accessible and mobile-friendly** — semantic HTML, labelled form fields, visible focus states and a layout that works on a phone

## Tech used

- **HTML5** — semantic structure (`header`, `main`, `section`, `footer`)
- **CSS3** — custom properties, flexbox/grid, mobile-first responsive layout, no frameworks
- **Vanilla JavaScript** — no libraries, no build step
- **localStorage** — for persistence between visits
- **Node.js test runner** (`node:test`) — unit tests for the money maths
- Amounts are formatted as GBP with `Intl.NumberFormat('en-GB')`

## Run it locally

No build step and nothing to install. Either:

1. Download or clone the project and open `index.html` in a browser, **or**
2. Serve the folder with any static server, for example:

   ```bash
   npx serve .
   # or
   python3 -m http.server
   ```

Then open the local address it prints.

### Run the tests

```bash
node --test
```

## How the code is organised

| File | What it does |
| --- | --- |
| `index.html` | Page structure and content |
| `styles.css` | All styling — layout, progress bar, forms, responsive rules |
| `savings.js` | The pure money maths: totals, percentage complete (clamped 0–100), months to target, and estimated completion date. Written as a UMD module so the same file runs in the browser and in Node tests |
| `app.js` | UI wiring only: state, localStorage persistence, rendering, form handling |
| `tests/savings.test.js` | Unit tests for `savings.js` using the built-in Node test runner |

Keeping the calculations in `savings.js` as pure functions (data in, data out, no DOM) is what makes them testable — the UI can change without the maths ever being at risk.

## Deploying (GitHub Pages)

This is a plain static site, so it deploys as-is: push the folder to a GitHub repository, then in **Settings → Pages** choose the `main` branch and the root folder. No build settings are needed.

## What I learned

- Separating pure logic from DOM code makes a small project dramatically easier to test and reason about
- Handling money safely in JavaScript — rounding to avoid floating-point dust like `0.1 + 0.2 = 0.30000000000000004`
- Calendar maths edge cases, like adding a month to 31 January without landing in March
- Writing accessible forms: real `<label>`s, focus states, and an ARIA progress bar

## Next steps

- Export/import entries as CSV or JSON
- Multiple funds (e.g. emergency fund, holiday fund) side by side
- A small chart of balance over time
- Optional reminders when a monthly contribution is due

## Author

**Prince Victor Kalu** — BSc (Hons) Software Engineering graduate.

## Licence

MIT — see [LICENSE](LICENSE).

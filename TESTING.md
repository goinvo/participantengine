# Verification

Use Node 22 or newer. No package installation is required.

- `npm test` checks decision paths, explicit pause precedence, invalid input, outcome updates, determinism and every participant/event pair.
- `npm run build` copies the seven browser files to `dist/`.
- `npm run dev -- --port 4174` starts a local-only server.

Browser checks should cover each event, answers to the check-in, outcome updates, reset, scenario export, keyboard focus and layouts at 1440, 768 and 390 pixels. A missing server is a failed precondition, not a skipped check.

## Initial v0.1 verification, 4 November 2026

All 12 decision tests passed, including 420 participant/event/answer combinations. The five-file production build passed. Puppeteer checked device support, completion, pause precedence, an unknown reason, reset, profile selection, and a real downloaded JSON export. Private source paths return 404.

Layouts passed at 1440, 768 and 390 pixels with no horizontal overflow or browser errors; phone buttons measure at least 44 pixels high. Screenshots and measured values are in the ignored `.audit/` folder. The desktop panes have independent heights because they are different work areas, not a row of summary cards.

This is a local, rule-based simulator. The experience copy and example policy still need domain review before use with real participants.

## Journey verification, 4 November 2026

The expanded suite has 26 passing tests, retaining the original 420 input combinations. New checks cover policy boundaries, participant-initiated replies, pause persistence, historical replay, branches, linked outcomes, tampered imports, and a maximum-size 500-entry export/import round-trip.

Browser verification covers all three widths, actual JSON downloads and uploads, state restoration, invalid import handling, policy limits, replay and persistent branch recovery, the original view, keyboard switching and corrupt-storage reporting. At 390px every visible journey button is at least 44px high; the page has no horizontal overflow. The expanded build copies seven browser files.

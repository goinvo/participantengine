# participantengine
Patient behavior engine, to help drive better patient experiences

## Run the first prototype

With Node 22 or newer:

```sh
npm test
npm run build
npm run dev
```

Open http://127.0.0.1:4174. No dependency installation is required.

The what-if simulator follows evidence → hypothesis → smallest helpful response → observed outcome. Choose among six fictional participants and ten events, answer a check-in, and see the response and reasoning update. It supports act, offer, ask and wait, a task-only reminder comparison, reset and a JSON trace export.

This is a first working slice, not a complete participation platform. Confidence labels are example policy classifications, not learned probabilities. All participant and study content is fictional; the app sends no real messages.

See [architecture](docs/architecture.md) and [verification](TESTING.md).

## Journey simulator (0.2)

The default view now keeps an ordered event log for each fictional participant. Replay a past moment, branch from it, add an unexpected event, and simulate a response. Answers and outcomes link to the response they belong to; earlier states do not see later evidence.

Study rules control unsolicited prompt cooldowns and seven-day contact limits. A participant-requested reply is treated separately. Pauses persist across new observations until an explicit return. Policies can change prospectively without rewriting past decisions.

Journeys save in this browser and can be exported/imported as versioned JSON. Imports validate timestamps, links and decision snapshots, then recompute the trace. A branch keeps a restorable backup. The original **Single moment** view remains available.

All fixtures and experience copy are synthetic. Protocol cadence and duration are context in this slice; the app does not generate a complete clinical task calendar, determine eligibility, interpret measurements or send messages. Counts describe log entries, not adherence or proven intervention effectiveness.

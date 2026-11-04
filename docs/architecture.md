# Participant Engine: first slice

The screen asks: **What would help this participant now?** A researcher can change the moment and inspect the resulting participant experience and reasoning together.

## Model

`data.js` contains six fictional participants, ten example events and twelve experience atoms. `engine.js` is a deterministic, side-effect-free decision function. `app.js` owns transient simulation state and the evidence log. No model call, database, credentials or external messaging is needed.

Keep observations separate from hypotheses. A missing reading does not mean somebody forgot, is unmotivated or has a device problem. An explicit answer becomes stronger evidence. The example policy chooses among act, offer, ask and wait; the labels high/some/low are inspectable policy classifications, not numerical probabilities or validated predictions.

The participant's request to pause takes precedence over telemetry and later help/completion events. A simulated non-response does not trigger another immediate reminder. An observed completion closes the outstanding need. The action preview records a local attempt; only the researcher choosing an outcome supplies evidence of success.

## Content boundary

All names, study context, event fixtures and copy are invented for this open-source prototype. No client branding, assets, protocols, participant records or internal source documents are included. Experience atoms are draft examples for review, not clinically approved content. The app does not interpret measurements or recommend treatment.

## Next increments

1. Review the example atoms and participant language with appropriate domain reviewers.
2. Separate protocol constraints, participant preferences and evidence in an extensible event schema.
3. Add timestamped events and a study-configured cooldown instead of the current single-moment simulation.
4. Run multiple hypotheses over longer histories and compare interventions without implying measured effectiveness.
5. Expand the experience corpus and add an authoring/review workflow before real integrations.

The server deliberately serves only the five browser files, binds to loopback and sets noindex. The JSON export contains only the synthetic state and its trace. There is no upload path or backend data collection.

## Version 0.2: a journey is the source of state

`journey.js` composes the single-moment policy with an ordered event log. Observations, participant answers, intervention attempts, outcomes, clock advances, configuration changes and explicit returns have stable sequential IDs and UTC timestamps. Outcomes reference an open intervention ID; an answer can only respond to a question. An intervention stores the decision made from the evidence and rules at that point.

Replay folds only the selected prefix of that log. Configuration changes are events, so past states retain their original rules. Branching copies a prefix; the browser keeps the previous full journey as a restorable backup. No outcome is invented by advancing time or simulating a response.

The policy separates a proposed experience from permission to present another prompt. A pause, an open response, a rolling contact limit or a cooldown can suppress a candidate. A relevant reply to a participant's answer is distinguished from a new unsolicited prompt. An unexplained missed task retains multiple unconfirmed hypotheses, not invented probabilities.

`JourneyUI.js` handles interaction, import/export and local browser storage. Storage failures are visible; malformed saved data is not silently overwritten. Imports have a size and entry limit, require fictional version-2 data, validate references and timestamps, and replay decision snapshots. The exported trace is for inspection, never trusted as an input. Up to 500 entries are supported in this prototype.

The seven browser files are the HTML, CSS, fixtures, single-moment policy, original UI, journey policy and journey UI. The server allowlist includes only those files, and the build copies them into `dist/`.

### Deliberate limits

The two fictional study profiles demonstrate different context and contact policies. Their frequency and duration labels do not constitute a protocol scheduler. A production engine would need explicit task IDs, deduplication, protocol windows, consent and channel preferences, event provenance, secure persistence, and separately reviewed experience content. The deterministic policy interface can later accept a richer hypothesis provider; this prototype makes no learned prediction or claim of intervention effectiveness.

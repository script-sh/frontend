# Spec Critique: basic-auth — Round 4

Reviewed: `/home/marat/Documents/shell.sh/frontend/.worktrees/basic-auth/docs/planning/SPEC.md` (spec v4)
Previous rounds: r1 (6 blocking / 12 advisory) · r2 (1 / 5) · r3 (1 / 3) — all REJECTED
Evidence: `monolith/src/**` (ground truth, read-only) · `docs/planning/CONTRACT_PROBES.md` §1–§10 · `PLANNING.md` §2–§3.6 (settled, off-limits)
Date: 2026-09-07 · Mode: PRE-IMPLEMENTATION (`src/**` does not exist)

---

## Summary

Status: **APPROVED**
Blocking: 0   Advisory: 2
Key finding: none. All eight blocking findings and all twenty advisories from rounds 1–3 are
closed. The one blocking finding of r3 was not merely applied — the author derived a **stricter**
rule, showed my proposed fix was insufficient, and is right.
Next step: implement stage ①. The two new advisories are one sentence each and can be folded in
during implementation; neither blocks and neither needs another review round.

---

## Round closures

**r1 → r2.** Six blocking, twelve advisory. All eighteen verified closed in the spec body at r2.
The author's §0.3 dispute was upheld: I withdrew my claim that a 5xx is provably non-consuming on
the token-confirm routes, since both use cases consume first and can fail afterwards
(`verify_email.py:50-59`, `account_lifecycle.py:83-98`).

**r2 → r3.** One blocking (§23.4 asserting the negation of §6.6, and able to pass vacuously) and
five advisories. All verified closed at r3, including an independent re-check that
`/settings/security` really is the only gated route issuing an `auth: 'required'` call on mount.

**r3 → r4.** One blocking, three advisory. All four closed:

| ID | Status | Verification |
|---|---|---|
| **F-r3-1** BLOCKING — the uncertainty window started at the observed failure | **CLOSED, and improved on** | §6.6.3 (`:932-967`) replaces the assertion with a derivation. Clock starts at issue (`transientStartedAt ??= monotonicNow()`, `:970`), window is `ROTATION_GRACE_MS − REFRESH_TIMEOUT_MS`, `doRefresh()` gets its own `REFRESH_TIMEOUT_MS = 5_000` and explicitly does not inherit the 15 s default (`:1006-1012`, `:1047`), clock is `performance.now()` with a negative delta treated as expired (`:997-1000`). Three constants declared in §15 (`:2006-2008`). §23.1's row rewritten with an injected clock (`:2325`). §21 gains the invariant as its own row (`:2253`). See the adjudication below — the fix is stricter than the one I proposed, and correctly so. |
| **F-r3-2** — 429 started a clock it provably could not need | **CLOSED in part, contested in part — contest accepted** | 429 excluded (`:976`, `:994`) with the source ordering cited. The 5xx half is refused on evidence; I accept the refusal — see the adjudication. |
| **F-r3-3** — expected count stated in prose, asserted only as a lower bound | **CLOSED** | Assertion 1 now carries the upper bound (`:2394-2398`), and the setup check asserts the test's own premise: one cold load of `/settings/security` must issue exactly one refresh (`:2380-2383`), so the main test fails loudly rather than going vacuous if that route's `auth: 'required'` call ever moves. |
| **F-r3-4** — §6.6 referring to itself in the third person | **CLOSED** | `:1021` now reads "the hard rules above". |

---

## Adjudications

### 1. The author is right: my r3 fix was insufficient

I checked the derivation term by term (§6.6.3, `:942-958`).

```
t_check − t_rot = (t_retry + d_retry) − (t_req + d_rot)
                = (t_retry − t_req) + d_retry − d_rot
                = Δ_measured        + d_retry − d_rot
```

The decomposition is correct. `d_rot ≥ 0`, so the worst case is `d_rot = 0` — conservative in the
right direction — leaving `Δ_measured + d_retry ≤ G`. Bounding `d_retry ≤ T` gives
`Δ_measured ≤ G − T`, and any retry reaching `:79` before its own timeout then satisfies
`t_check − t_rot ≤ (G − T) + T = G`. The proof holds.

**My r3 form was insufficient, and §6.6.3 says so accurately.** I gated on `t_retry − t_req ≤ G`,
which bounds `t_retry − t_rot`. The server does not evaluate the grace at `t_retry`; it evaluates
it at `t_check` (`refresh_session.py:79`), after the retry's own flight to the server. My form
omits `d_retry` entirely. Concretely: with `Δ_measured = 9.9 s` and a 0.3 s retry latency,
`t_check − t_rot ≈ 10.2 s > G` and the retry reaches `:83`. My fix would have shipped a rule that
was narrower than v3's and still unsafe at the top of its own window. The stricter form is
required, not merely tidier.

**`t_rot ≥ t_req` verified at source, since the whole derivation rests on it.**
`revoked_at=func.now()` at `refresh_token_repository.py:47`. In PostgreSQL `now()` is the
*transaction* timestamp, and the transaction containing that UPDATE cannot begin before the request
reached the server — the `revoke` is the first DB statement in the request path, since
`check_refresh` (`refresh_session.py:54`) is Redis and `decode_refresh` (`:55`) is pure CPU. So
`revoked_at ≥ t_server_receipt ≥ t_req`. Sound.

Worth adding, because it strengthens the author's position rather than weakening it: the
transaction-timestamp nuance is conservative in the safe direction. A transaction-start stamp can
only be **earlier** than the statement's execution, which makes `t_check − revoked_at` *larger* and
the grace effectively *shorter*. The derivation therefore does not depend on `func.now()` being
statement-time, and would survive if it were.

**Is the stricter form itself wrong?** No. I looked for over- and under-correction and found
neither. The `0 ≤ Δ_measured` clause handles the backwards-clock case; the `??=` semantics
correctly keep the *first* uncertain issue time rather than extending the window per attempt, which
is the conservative reading (the rotation may have happened during any attempt since); and
"a timed-out attempt leaves exactly zero window" falls out of the arithmetic rather than being
asserted.

**Is `T = 5_000` sound or merely convenient?** Sound, and argued rather than asserted. §6.6.4
(`:1006-1012`) names the constraint (`T` materially below `G`, or the window is empty), the cost (a
legitimate refresh on a very slow network times out and, past the window, becomes a local
sign-out), the comparison that makes 5 s generous (a JWT decode and two indexed writes), and the
failure mode of getting it wrong ("raising it above 10 s is not a tuning decision — it silently
disables the retry window"). A-7 (`:2440`) records it as reversible within `(0, ROTATION_GRACE_MS)`.
I would not overrule the value. A smaller `T` — 3 s — would widen the window to 7 s and still sit
an order of magnitude above the operation's real cost, but that is a preference, and nothing in the
evidence makes 5 s wrong.

### 2. The 5xx refusal is correct — accept it

My r3 advisory said "worth checking the 5xx class the same way… do not assert it without
checking." The author checked and found the counter-example, which is the right outcome.

The argument holds: the rotation is an `UPDATE` inside the request's transaction, committed at
`refresh_session.py:65`; a rollback normally undoes it, **but** a connection lost after PostgreSQL
received `COMMIT` and before the API received the acknowledgement leaves the rotation durable while
`commit()` raises and `_handle_unexpected` (`handlers.py:109-115`) returns 500. That is the classic
in-doubt commit and it is not distinguishable client-side.

There is a second path the spec does not mention, which makes the case stronger rather than weaker:
a failure *after* `commit()` returns — in `SessionDTO` construction, in `_respond_with_session`
(`routers/auth.py:63-76`), or in response serialisation — also produces a 500 over a rotation that
is already durable. So 5xx must stay in the clock. Correct call, correctly reasoned, and correctly
recorded as "checked, not assumed" (`:993`) rather than asserted.

By contrast the 429 exclusion is provable and is proved: `check_refresh` at `refresh_session.py:54`
precedes `decode_refresh` `:55` and `revoke(…, ROTATED)` `:57`, and the limiter fails **open** on
outage (`auth_throttle.py:116-117`), so a 429 is always a real rejection that never reached the
rotation. Both halves of my advisory were handled on their own evidence, which is the right way to
handle an advisory that was half-speculative.

### 3. A-8 is an honest statement of an irreducible limit, not a gap waved through

A-8 (`:2441`) bounds `d_retry` by `REFRESH_TIMEOUT_MS` for a retry that completes, and names the
residual: a request the client abandoned can still arrive at the server arbitrarily late. That is
genuinely irreducible client-side — aborting a `fetch` does not stop the server from processing the
request, and no client-side rule can bound the arrival time of a request it has already given up
on. Every available fix is server-side (an idempotency key, a wider grace, or making the grace part
of the contract), and the spec already carries that ask in §22.2's B-01 row and flag C-13.

The distinction that matters: the derivation states `d_retry ≤ T` as a *bounded* assumption with a
named domain, rather than silently assuming it universally. That is the difference between a proof
with a stated domain and a proof with a hole. Correctly handled.

---

## Findings

| ID | Severity | Category | Description | Evidence | Fix required |
|---|---|---|---|---|---|
| F-r4-1 | ADVISORY | STATE-MACHINE ASYMMETRY — a successful refresh does not clear the sticky block | `evaluateTerminalStates()` runs at entry, **before** the `inFlight` check, so it can promote the transient clock to `refreshBlocked` while an attempt is still in flight. If that attempt then succeeds, the success row clears only `transientStartedAt`; `refreshBlocked` survives, and only `noteAuthenticated()` clears it. Reachable: first attempt issued at t=0 fails fast at t=0.5; second issued at t=1 and still running; a caller at t=5.2 finds `5.2 > REFRESH_RETRY_WINDOW_MS` and sets the block; the in-flight attempt succeeds at t=5.5. The client now holds a fresh, just-rotated cookie and a live access token while `refreshOnce()` is permanently blocked. It self-heals — the latent block surfaces when the access token nears expiry, bounces through `/login`, and the probe clears it via the §6.6.5 path with the Flash suppressed by §10.2 — but the caller at t=5.2 was signed out while a refresh was succeeding. The asymmetry is not deliberate: §6.6.3 justifies `noteAuthenticated()`'s two conditions as "the only two ways a *new* refresh cookie can arrive", and a successful `doRefresh()` is the most direct instance of exactly that class. | Entry ordering: `SPEC.md:891-893`. Transition table: `:973` (`on success: transientStartedAt = null`) vs `:974` (`noteAuthenticated()` clears both). Justification for the clearing conditions: `:922`. Promotion: `:978-982`. | One line in §6.6.3's transition table: `on success: transientStartedAt = null; refreshBlocked = null` — or simply have `doRefresh()` call `noteAuthenticated()` on success. It is safe: no attempt can be issued while blocked, so the only way to hold both a block and a success is this race, and the success disproves the block. Add a §23.1 row: a block promoted while an attempt is in flight is cleared when that attempt succeeds. |
| F-r4-2 | ADVISORY | THE DERIVATION TREATS TWO CLOCKS AS ONE | §6.6.3's inequality writes `t_rot` and `t_check` as if measured on one clock and closes with `∎`. They are not: `revoked_at` is stamped by **PostgreSQL** (`func.now()`, `refresh_token_repository.py:47`) while `:79` compares it against the **API process's** `datetime.now(UTC)`. Skew between them shifts the server's effective grace — Postgres running behind the API shortens it and eats the margin the `G − T` window buys. This does not change the conclusion today (both run in one compose stack; skew is sub-millisecond against a 5 s margin) and it is not a defect the frontend can fix. But a derivation presented as a proof should name the assumption it rests on, and this one bites silently if the database ever moves to a separate host or a managed service. | `refresh_token_repository.py:47` (`func.now()`) vs `refresh_session.py:79` (`datetime.now(UTC)`). Derivation: `SPEC.md:942-958`. | One sentence beside A-8, in the same register: the inequality assumes bounded skew between the database clock that stamps `revoked_at` and the application clock that evaluates the grace; this holds trivially in a single-host stack and should be revisited if they are ever separated. Optionally add it to C-13, which already tracks the two constants this rule depends on. |

---

## Ignored Findings

| # | Finding | Reason |
|---|---|---|
| 1 | §23.1 says a timed-out attempt leaves the next call "blocked immediately", while §6.6.3's rule permits at exactly `Δ_measured = G − T` (inclusive) | Boundary-inclusive is the correct choice — the derivation gives exactly `≤ G` there — and any real retry is issued at `+ε`. The same row already uses `± ε` notation. A nit, not a defect. |
| 2 | The transient clock is started on every issue, including a first refresh in a healthy session | Cleared on success; no observable effect. |
| 3 | `ROTATION_GRACE_MS` mirrors a backend constant the frontend cannot observe | Exactly what C-13 exists to track, and it is named as such at `:2006`. |
| 4 | Q1–Q3 remain open | Non-blocking, each changes one screen or policy, each carries a recommendation. |
| 5 | The probe account's password in `docs/planning/` | Local dev DB, git-ignored `.env`, §20.2 forbids hard-coding it in tests. Raised r2, unchanged, still not a finding. |
| 6 | All of `PLANNING.md` §2–§3.6 | Settled human decisions, off-limits by instruction. |

---

## Rejection Criteria Assessment

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | AC mapping | **N/A — no AC supplied** | No tracker key (`:7`); none pasted. Not gradeable; noted for the record in every round. |
| 2 | Contract drift — persistent data | **N/A** | No server-side persistence owned or changed; client persistence is three keys (`:84`). |
| 3 | Contract drift — interfaces | **PASS** | Pure consumer. Both r1 mis-descriptions of the consumed contract corrected and pinned as C-11/C-12. |
| 4 | Missing tests | **PASS** | r2's failure closed at r3; r3's F-r3-3 closed here. §23.4 now asserts a lower bound, an upper bound, non-overlap **and** its own premise. §23.1 leads with the instruction to write the three-state `refreshOnce()` rows first (`:2316-2317`) and specifies an injected clock so the window is testable at both edges. §21 has twelve invariants, each with a blast radius and a named guard. |
| 5 | Missing rollback strategy | **PASS** | Branch-scoped, no migration, no server state, no flags; one `git` command the agent proposes and the human runs. |
| 6 | Overengineering | **PASS** | The only new machinery since v3 is one timestamp, one derived constant and one explicit timeout, each forced by a proven hazard. No new dependency in four rounds. |
| 7 | Cross-module impact unclear | **PASS** | §20.2 describes a running, probed configuration; deployment order "none". |
| 8 | Violated project invariant | **PASS** | §6.6.1's sink, §21's layering invariant, Biome `noRestrictedImports`. No upward import anywhere in the document. |
| 9 | Missing data-correctness rules | **PASS** | No derived data; timestamps ISO-8601 UTC through the app's resolved locale. |
| 10 | Performance risk | **PASS** | `REFRESH_TIMEOUT_MS = 5_000` is the only latency-affecting change and its cost is stated explicitly (`:1009-1012`). |
| 11 | Hallucinated code references | **PASS** | Re-resolved everything new or changed since r3: `refresh_token_repository.py:47` (`func.now()` — the load-bearing one), `refresh_session.py:29,54,55,57,65,68-88,77,79,83`, `routers/auth.py:63-76,188-197,287-292`, `auth_throttle.py:116-117`, `handlers.py:109-115`, `user_errors.py:67-68`. Every one resolves and says what the spec says it says. Across four rounds the only hallucinated reference was v1's `_handle_failed_revocation`, and its source — a stale `BACKEND_ISSUES.md` — is scheduled for correction in §22.2. |
| 12 | Scope creep | **PASS** | Nothing built that no decision asks for; the two out-of-repo writes remain documentation and remain authorised. |
| 13 | Missing Critical Paths table | **PASS** | §21, twelve rows. The new row 2 states the window rule as an invariant in its own right. |
| 14 | Spec complexity sanity | **PASS** | Unchanged shape since v2; ~90 files, 11 routes, three gated stages. |

**Convergence:** zero blocking findings outstanding from any round; every advisory from rounds 1–3
either implemented or contested with reasoning I accepted; criteria 1–13 PASS or explicitly N/A;
no blocking open questions. The two findings raised here are advisory and do not block.

---

## Settled decisions — technically unworkable?

**None, across four rounds.** S-Q6's degraded path is the one that came closest to needing a second
look, and it ends the process better justified than when it was decided: F-r2-4's `ROTATED`-only
precondition and F-r3-1's window rule together make its accepted failure mode narrower and better
bounded than anyone understood in rounds 1–3.

One standing observation for the human, not a finding: **S-3 plus R2-5 remains the structural
risk.** The client-side guard is now the app's primary control flow while its E2E coverage sits
outside the per-commit gate. §23.5 names the per-stage manual `pnpm test:e2e` run explicitly, which
is the right mitigation available inside R2-5 — but it is a human habit carrying machine-check
weight, and it is the thing most likely to erode over time.

---

## Verdict

**STATUS: APPROVED**

Four rounds, eight blocking findings, twenty-two advisories, all closed. Two were closed by the
author proving me wrong on the evidence — the 5xx consumption question at r2 and the sufficiency of
my own window rule here — which is the outcome an adversarial review is for.

What makes this approvable is not that the findings ran out. It is that the document's factual
claims are now traceable to `file:line` or to a live probe, its two hardest mechanisms
(`refreshOnce()` and the one-shot token guard) are derived rather than asserted, and the places it
cannot be certain — A-7, A-8, C-13, the 5xx in-doubt case — are named as assumptions with their
domains stated instead of being smoothed over.

### What an implementer should watch during stage ①, regardless

1. **`refreshOnce()` first, and its tests before its callers.** Three interacting states
   (`inFlight`, `refreshBlocked`, `transientStartedAt`) and four transitions. §23.1 says to write
   those rows first; do that literally. The injected clock is not optional — without it the window
   edges are untestable and the rule silently becomes decoration.
2. **F-r4-1 before you write the state machine, not after.** It is one line, and it is much easier
   to get right at the start than to debug from a report of "I was signed out for no reason".
3. **`REFRESH_TIMEOUT_MS` is not a tuning knob.** It appears in an inequality. If anyone raises it
   toward 10 s the retry window silently empties; if the backend's `ROTATION_GRACE` ever shrinks,
   the same happens from the other side. Both constants carry comments pointing at
   `refresh_session.py:29` and C-13 — keep them.
4. **The §23.4 setup check is the load-bearing part of that test.** If `/settings/security` ever
   stops issuing an `auth: 'required'` call on mount, the main assertions keep passing and stop
   meaning anything. The setup check is what makes that failure loud.
5. **The `(app)` guard and the `(auth)` inverse redirect** are ~20 lines each, have no type-level
   guarantee, and after S-3 stand between an anonymous visitor and every page in the app.
6. **`unknown` is not `anonymous`.** Four rounds of review have not made that hazard smaller — S-3
   made it larger, since collapsing the two now bounces every route rather than one.

---

## Project Rules Applied

| Rule | Where it is documented |
|---|---|
| `shared/` never imports upward; `features/` cross-access via `index.ts`; widgets never import widgets | `CLAUDE.md` "Layer boundaries"; restated `SPEC.md` §3.3 |
| No colour literals outside `src/shared/styles/`; no `fetch` outside the http client; no path literals; no `any`; named exports only | `CLAUDE.md` "Code"; gated by §2.3's `lint:tokens` |
| Never create a commit; propose the message | `CLAUDE.md` "Git" |
| Never change monolith code; `../monolith/docs/` is writable and expected | `CLAUDE.md` "Backend conflicts"; `monolith/CLAUDE.md` |
| Log backend conflicts rather than working around them silently | `CLAUDE.md` "Backend conflicts" — basis of §22.2 |
| `unknown` ≠ `anonymous`; concurrent refresh is load-bearing; do not render controls that cannot work | `CLAUDE.md` "The three things most likely to be got wrong" — itself corrected by §3.4 |
| Settled decisions R1-1…R4-3 and S-1…S-Q6 | `PLANNING.md` §2–§3.6 — final, excluded from findings |
| The monolith source outranks its docs; the wire outranks the source | Coordinator's instruction, rounds 1–4 |

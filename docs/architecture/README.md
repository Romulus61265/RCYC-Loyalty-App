# Technical architecture pack

For architecture reviews with other engineers. Everything here is generated from [docs/25-architecture-diagrams.md](../25-architecture-diagrams.md), the Mermaid source, which is versioned with the code.

* **`RCYC-Guest-Companion-Technical-Architecture.pptx`**: 36 slides. A title, an agenda, seven section dividers, and one diagram per slide, each with a one-line takeaway and speaker notes.
* **`diagrams/`**: all 27 diagrams. SVGs scale without blurring, so use them to zoom into the wide ones; the PNGs are at 2× resolution.
* **Executive version:** [../executive](../executive/README.md) has 12 slides with no technical detail.

| # | View | Diagram | Files |
|---|---|---|---|
| A1 | Context and containers | System context | [SVG](diagrams/a1-system-context.svg) · [PNG](diagrams/a1-system-context.png) |
| A2 | Context and containers | Containers | [SVG](diagrams/a2-containers.svg) · [PNG](diagrams/a2-containers.png) |
| A3 | Context and containers | Environments and deployment | [SVG](diagrams/a3-environments-and-deployment.svg) · [PNG](diagrams/a3-environments-and-deployment.png) |
| B1 | Client architecture | Layers and dependency rules | [SVG](diagrams/b1-layers-and-dependency-rules.svg) · [PNG](diagrams/b1-layers-and-dependency-rules.png) |
| B2 | Client architecture | Service composition 23 contracts | [SVG](diagrams/b2-service-composition-23-contracts.svg) · [PNG](diagrams/b2-service-composition-23-contracts.png) |
| B3 | Client architecture | Navigation 20 routes | [SVG](diagrams/b3-navigation-20-routes.svg) · [PNG](diagrams/b3-navigation-20-routes.png) |
| C1 | Runtime sequences | Sign in and account linking | [SVG](diagrams/c1-sign-in-and-account-linking.svg) · [PNG](diagrams/c1-sign-in-and-account-linking.png) |
| C2 | Runtime sequences | A screen loads its data | [SVG](diagrams/c2-a-screen-loads-its-data.svg) · [PNG](diagrams/c2-a-screen-loads-its-data.png) |
| C3 | Runtime sequences | A concierge turn edge function concierge respond | [SVG](diagrams/c3-a-concierge-turn-edge-function-concierge-respond.svg) · [PNG](diagrams/c3-a-concierge-turn-edge-function-concierge-respond.png) |
| C4 | Runtime sequences | The guest s tap performs an action | [SVG](diagrams/c4-the-guest-s-tap-performs-an-action.svg) · [PNG](diagrams/c4-the-guest-s-tap-performs-an-action.png) |
| C5 | Runtime sequences | A flight delay journey events webhook | [SVG](diagrams/c5-a-flight-delay-journey-events-webhook.svg) · [PNG](diagrams/c5-a-flight-delay-journey-events-webhook.png) |
| C6 | Runtime sequences | Scheduled jobs | [SVG](diagrams/c6-scheduled-jobs.svg) · [PNG](diagrams/c6-scheduled-jobs.png) |
| D1 | Domain model | Guest loyalty and voyage | [SVG](diagrams/d1-guest-loyalty-and-voyage.svg) · [PNG](diagrams/d1-guest-loyalty-and-voyage.png) |
| D2 | Domain model | Experiences concierge service and personalisation | [SVG](diagrams/d2-experiences-concierge-service-and-personalisation.svg) · [PNG](diagrams/d2-experiences-concierge-service-and-personalisation.png) |
| D3 | Domain model | Events communication recovery continuity and after the voyage | [SVG](diagrams/d3-events-communication-recovery-continuity-and-after-the-voyage.svg) · [PNG](diagrams/d3-events-communication-recovery-continuity-and-after-the-voyage.png) |
| E1 | State models | Journey phase derived from the clock and the reservation | [SVG](diagrams/e1-journey-phase-derived-from-the-clock-and-the-reservation.svg) · [PNG](diagrams/e1-journey-phase-derived-from-the-clock-and-the-reservation.png) |
| E2 | State models | Service request what operations record and what the guest sees | [SVG](diagrams/e2-service-request-what-operations-record-and-what-the-guest-sees.svg) · [PNG](diagrams/e2-service-request-what-operations-record-and-what-the-guest-sees.png) |
| E3 | State models | Concierge transaction | [SVG](diagrams/e3-concierge-transaction.svg) · [PNG](diagrams/e3-concierge-transaction.png) |
| E4 | State models | Internal event handling | [SVG](diagrams/e4-internal-event-handling.svg) · [PNG](diagrams/e4-internal-event-handling.png) |
| F1 | Data model | Identity guests and loyalty | [SVG](diagrams/f1-identity-guests-and-loyalty.svg) · [PNG](diagrams/f1-identity-guests-and-loyalty.png) |
| F2 | Data model | Fleet voyage and reservation | [SVG](diagrams/f2-fleet-voyage-and-reservation.svg) · [PNG](diagrams/f2-fleet-voyage-and-reservation.png) |
| F3 | Data model | Experiences and bookings | [SVG](diagrams/f3-experiences-and-bookings.svg) · [PNG](diagrams/f3-experiences-and-bookings.png) |
| F4 | Data model | Concierge and service requests | [SVG](diagrams/f4-concierge-and-service-requests.svg) · [PNG](diagrams/f4-concierge-and-service-requests.png) |
| F5 | Data model | Events communication recovery and continuity | [SVG](diagrams/f5-events-communication-recovery-and-continuity.svg) · [PNG](diagrams/f5-events-communication-recovery-and-continuity.png) |
| F6 | Data model | After the voyage | [SVG](diagrams/f6-after-the-voyage.svg) · [PNG](diagrams/f6-after-the-voyage.png) |
| G1 | Security | Trust boundaries and controls | [SVG](diagrams/g1-trust-boundaries-and-controls.svg) · [PNG](diagrams/g1-trust-boundaries-and-controls.png) |
| G2 | Security | Who can read what row level security | [SVG](diagrams/g2-who-can-read-what-row-level-security.svg) · [PNG](diagrams/g2-who-can-read-what-row-level-security.png) |

## Regenerating

After editing `docs/25-architecture-diagrams.md`:

1. Install `mermaid@11` next to `render-diagrams.js`, then run `node render-diagrams.js ../25-architecture-diagrams.md diagrams`. It uses the Playwright Chromium.
2. Rebuild the deck with `build-technical-deck.js`. It needs `pptxgenjs` and `sharp`, plus `SKILL` pointing at the pptx skill (for `apply_theme.js`): `node build-technical-deck.js out.pptx diagrams`.

Message labels in sequence diagrams must not contain `;`, which Mermaid reads as the end of a statement.

# Executive architecture pack

* **`RCYC-Guest-Companion-Architecture.pptx`**: twelve slides. Every diagram is made of native, editable PowerPoint shapes, and each slide has speaker notes.
* **`diagrams/`**: each slide as a PNG (1999 × 1125), for documents and email.

| # | Slide | Drawn from |
|---|---|---|
| 1 | Guest Companion: architecture at a glance | — |
| 2 | One app for the whole guest journey | [01](../01-product-architecture.md) lifecycle |
| 3 | Six capabilities around one guest record | [01](../01-product-architecture.md) capability map |
| 4 | Three layers with clear boundaries | [02](../02-enterprise-integration-architecture.md), [05](../05-service-interfaces.md) |
| 5 | The platform is real; enterprise feeds are simulated | [24](../24-executive-readiness-review.md) §6–7 |
| 6 | Security by design: three trust zones | [09](../09-security-architecture.md), [22](../22-security-audit.md) |
| 7 | The AI concierge suggests; the guest decides | [11](../11-concierge-ai-architecture.md) |
| 8 | Personalisation: every suggestion comes with a reason | [10](../10-personalization-architecture.md) |
| 9 | When plans change, the service adjusts itself | [15](../15-shoreside-continuity.md), [16](../16-internal-events.md) |
| 10 | One secure data foundation | [04](../04-database-schema.md) |
| 11 | Ready to demonstrate, built to grow | [20](../20-accessibility.md), [21](../21-performance.md), [24](../24-executive-readiness-review.md) |
| 12 | Next phase: one real guest, end to end | [24](../24-executive-readiness-review.md) §8 |

The technical diagrams (Mermaid) stay in the numbered docs, as the source of truth.

**Rebuilding.** `build-architecture-deck.js` generates the deck with `pptxgenjs`, `react-icons`, `react`, `react-dom` and `sharp`:

```sh
NODE_PATH=<node_modules with those packages> SKILL=<pptx skill dir> node build-architecture-deck.js out.pptx
```

`SKILL` provides `apply_theme.js`, which writes the deck's colour theme.

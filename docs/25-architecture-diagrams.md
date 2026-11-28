# 25 · Architecture diagrams (technical reference set)

The current, complete diagram set, for architects. It covers context, containers, deployment, the client architecture, runtime sequences, the domain model, state models, the data model and security.

* **Sources.** Everything here was drawn from the code as of this revision. The tables and foreign keys were extracted from the migrations. Where an older diagram in docs 02–10 disagrees, this one is current.
* **Rendered copies.** SVG and PNG versions are in `docs/architecture/diagrams/`, and a presentation deck is in `docs/architecture/`.

Notation:
* solid arrows are calls or data flow;
* dotted arrows are "implemented by" or asynchronous;
* ER cardinalities are crow's-foot.

---

## A · Context and containers

### A1 · System context

```mermaid
flowchart LR
  guest(["Guest and travelling party<br/>iOS · Android · web"])
  crew(["Yacht crew and shore operations<br/>(crew console: planned)"])
  gc["RCYC Guest Companion<br/>app + platform"]
  bonvoy["Marriott Bonvoy<br/>identity · status · privileges"]
  pms["Reservations / PMS<br/>shipboard PMS and POS"]
  crm["Guest CRM / CDP"]
  flight["Flight-status provider"]
  shore["Shore ops and transfer suppliers"]
  ai["Anthropic Claude<br/>(concierge model)"]
  push["Apple / Google push<br/>via Expo"]
  siem["Security monitoring (SIEM)"]

  guest -->|uses| gc
  crew -->|serves guests through| gc
  gc -->|"SSO, status, privileges (planned)"| bonvoy
  gc -->|"reservations, party, suites (planned feed)"| pms
  gc -->|"guest record, preferences (planned feed)"| crm
  flight -->|"signed events (simulated today)"| gc
  shore -->|"signed events"| gc
  gc -->|"pseudonymised context only"| ai
  gc -->|"lock-screen-safe notifications"| push
  gc -->|"audit stream"| siem
```

### A2 · Containers

```mermaid
flowchart TB
  subgraph Client["Guest app · Expo SDK 57 · React Native 0.86 · TypeScript"]
    UI["Screens · Expo Router<br/>src/app → src/features"]
    SVC["Service contracts<br/>src/services/contracts"]
    REG["Composition root<br/>createServices · registry.ts"]
    MOCK["Mock services<br/>fictional dataset · demo modes"]
    SUPA["Supabase services<br/>supabase-js · coalescing fetch"]
    SEC["Keychain / Keystore<br/>expo-secure-store"]
    UI --> SVC
    REG -.-> MOCK
    REG -.-> SUPA
    SVC -.implemented by.-> MOCK
    SVC -.implemented by.-> SUPA
    SUPA --- SEC
  end

  subgraph Platform["Supabase (managed)"]
    AUTH["Auth<br/>e-mail OTP · OIDC · MFA"]
    REST["PostgREST<br/>RLS-enforced API"]
    RT["Realtime"]
    EF["Edge Functions · Deno<br/>concierge-respond · journey-events<br/>notifications-dispatch · personalization-next-best<br/>service-recovery-scan"]
    PG[("Postgres 16<br/>54 tables · 13 views · 27 functions<br/>RLS on every table")]
    PRIV[("private schema<br/>raw PII")]
    ST[("Storage<br/>private documents bucket")]
    CRON["pg_cron"]
  end

  subgraph External["External"]
    CLAUDE["Anthropic API"]
    EXPO["Expo push service"]
    BUS["Enterprise event bus"]
  end

  SUPA -->|"HTTPS · guest JWT"| AUTH
  SUPA -->|"HTTPS · guest JWT"| REST
  SUPA -->|"WebSocket"| RT
  SUPA -->|"HTTPS · guest JWT"| EF
  REST --> PG
  RT --> PG
  EF --> PG
  PG --- PRIV
  EF --> ST
  CRON -->|"cron secret"| EF
  EF -->|"API key (function secret)"| CLAUDE
  EF --> EXPO
  BUS -->|"HMAC-signed webhook"| EF
```

### A3 · Environments and deployment

```mermaid
flowchart LR
  subgraph Build["Build"]
    SRC["Repository<br/>app · migrations · functions"]
    EAS["EAS build<br/>iOS · Android (planned)"]
    VB["Vercel<br/>npm run build:web → dist/"]
  end
  subgraph Run["Runtime modes · EXPO_PUBLIC_SERVICE_MODE"]
    M1["mock<br/>fictional data · demos · DEMO_MODE"]
    M2["supabase<br/>the only mode allowed in production"]
    M3["enterprise<br/>mocks + Bonvoy BFF · development only"]
  end
  subgraph Cloud["Supabase project (per environment)"]
    DB[("Postgres + RLS")]
    FN["Edge Functions + secrets"]
  end
  SRC --> EAS
  SRC --> VB
  VB -->|"staging · mock · executive demo"| M1
  EAS --> M2
  M2 --> DB
  M2 --> FN
  SRC -->|"supabase db push · functions deploy"| Cloud
```

Release builds refuse to start if `EXPO_PUBLIC_APP_ENV` or `EXPO_PUBLIC_SERVICE_MODE` is unset or unknown, if production would run on anything but Supabase, or if a privileged key is in the bundle.

---

## B · Client architecture

### B1 · Layers and dependency rules

```mermaid
flowchart TD
  routes["src/app<br/>Expo Router routes (thin)"]
  features["src/features/*<br/>Screen · use&lt;Feature&gt; hook · &lt;feature&gt;Model.ts (pure)"]
  components["src/components<br/>design system"]
  hooks["src/hooks<br/>useAsync · useJourney · useRefreshOnFocus"]
  contracts["src/services/contracts<br/>23 service interfaces"]
  domain["src/domain<br/>types only"]
  registry["src/services/registry.ts<br/>the only composition root"]
  impl["mock · supabase · composed · remote implementations"]
  shared["supabase/functions/_shared<br/>business rules shared with Edge Functions"]
  fixtures["src/data/fixtures<br/>fictional dataset"]

  routes --> features
  features --> components
  features --> hooks
  features --> contracts
  hooks --> contracts
  contracts --> domain
  components --> domain
  registry --> impl
  impl --> contracts
  impl --> shared
  impl -.mock only.-> fixtures
```

ESLint enforces the boundaries: screens, components, hooks and contracts cannot import fixtures or mock implementations.

### B2 · Service composition (23 contracts)

```mermaid
flowchart LR
  Contracts["23 service contracts<br/>auth · profile · loyalty · voyage · experience · concierge<br/>personalization · requests · occasions · notifications · recovery<br/>continuity · postVoyage · history · journeyEvents · schedule<br/>analytics · push · audit · clock · demo"]
  subgraph Mock["mock mode"]
    MA["Mock* services<br/>fixture copies per instance"]
    MC["MockConciergeService<br/>deterministic local brain"]
  end
  subgraph Supa["supabase mode"]
    SA["Supabase* services<br/>PostgREST · RPC · Realtime"]
    SC["SupabaseConciergeService<br/>→ concierge-respond"]
  end
  subgraph Composed["Composed (both modes)"]
    CO["occasions · notifications · recovery<br/>postVoyage · history · schedule"]
  end
  Wrap["instrumentServices<br/>errors → AppError · timings · data version<br/>withAnalytics (consent-gated)"]

  Contracts --> Wrap
  Wrap -.-> Mock
  Wrap -.-> Supa
  Composed -->|"built from"| Contracts
```

### B3 · Navigation (20 routes)

```mermaid
flowchart TB
  Root["_layout · fonts · ServiceProvider · JourneyProvider · DemoFrame"]
  SignIn["Sign-in (no session)"]
  Tabs["(tabs)"]
  Root --> SignIn
  Root --> Tabs
  Tabs --> Home["/ Home"]
  Tabs --> Voyage["/voyage<br/>overview · itinerary · suite · embarkation · calendar<br/>dining · spa · experiences · documents"]
  Tabs --> Discover["/discover"]
  Tabs --> Concierge["/concierge"]
  Tabs --> Profile["/profile<br/>personal · bonvoy · preferences · companions<br/>occasions · history · communication · privacy"]
  Voyage --> Port["/port/[id]"]
  Home --> Arrival["/arrival"]
  Home --> Celebration["/celebration/[key]"]
  Home --> Recovery["/recovery/[id]"]
  Home --> Inbox["/notifications"] --> NSettings["/notifications/settings"]
  Home --> Requests["/requests"] --> RNew["/requests/new"]
  Requests --> RDetail["/requests/[id]"]
  Profile --> History["/history"] --> PastVoyage["/history/[id]"]
  Home --> WelcomeHome["/welcome-home"] --> Reflections["/welcome-home/reflections"]
  Root -.demo only.-> Presenter["/demo"]
  Root -.unknown path.-> NotFound["+not-found"]
```

---

## C · Runtime sequences

### C1 · Sign-in and account linking

```mermaid
sequenceDiagram
  autonumber
  actor G as Guest
  participant App
  participant Auth as Supabase Auth
  participant DB as Postgres
  participant KS as Keychain
  G->>App: e-mail address
  App->>Auth: signInWithOtp(shouldCreateUser: false)
  Auth-->>G: one-time code (same response for unknown addresses)
  G->>App: code
  App->>Auth: verifyOtp
  Auth->>DB: auth.users confirmed
  DB->>DB: trigger links the confirmed account to the single unlinked guest with that e-mail and grants the role (refusals audited)
  Auth-->>App: session (15-minute access token, rotating refresh token)
  App->>KS: store session (chunked, this device only)
  App->>DB: current_guest_id() under RLS
  alt no guest record
    App->>Auth: sign out
  end
```

### C2 · A screen loads its data

```mermaid
sequenceDiagram
  autonumber
  participant S as Screen hook (useAsync)
  participant I as Instrumented service
  participant F as coalescingFetch
  participant R as PostgREST
  participant P as Postgres (RLS)
  S->>I: getOverview(reservationId)
  I->>F: GET /rest/v1/reservations?...&reservation_guests.guest_id=eq…
  Note over F: identical reads in flight share one request,<br/>nothing reused after arrival, writes never shared
  F->>R: HTTPS + guest JWT
  R->>P: SELECT as role authenticated
  P->>P: policy: on_reservation(id) or crew_for_reservation(id)
  P-->>R: only the caller's rows
  R-->>F: JSON
  F-->>I: response
  I-->>S: domain object (errors normalised to AppError)
  S->>S: view model (pure function) → render
```

### C3 · A concierge turn (Edge Function `concierge-respond`)

```mermaid
sequenceDiagram
  autonumber
  participant App
  participant Fn as concierge-respond
  participant DB as Postgres
  participant M as Claude (Anthropic API)
  App->>Fn: {conversationId, body, requestId} + guest JWT
  Fn->>Fn: validate shape, sizes and UUIDs, then authorise from the JWT
  Fn->>DB: findRun(caller, requestId)
  alt replay
    Fn-->>App: stored reply (nothing re-run)
  end
  Fn->>DB: concierge_take_slot (12 per 5 min, 150 per day, atomic)
  Fn->>DB: load context under the guest's RLS (own conversation only)
  alt crew took the conversation over (ai_enabled = false)
    Fn->>DB: store the guest's words only
    Fn-->>App: {humanOnly: true}
  end
  Fn->>Fn: input safety: redact PII and flag injection. Emergencies go to people, with no model call
  Fn->>Fn: minimise: topic slices, handles instead of IDs
  Fn->>M: system prompt + context + guest message (structured output, max 2,048 tokens)
  M-->>Fn: JSON reply
  Fn->>Fn: guard: grounding of times and prices, no claimed changes, transaction offers only
  Fn->>DB: persist messages, offers as tap cards (awaiting_tap), concierge_ai_runs, audit_log
  Fn-->>App: messages
```

### C4 · The guest's tap performs an action

```mermaid
sequenceDiagram
  autonumber
  actor G as Guest
  participant App
  participant R as PostgREST
  participant DB as Postgres
  participant RT as Realtime
  G->>App: tap "Move to 21:00"
  App->>R: rpc request_experience_booking_change(booking, start) + guest JWT
  R->>DB: SECURITY DEFINER function checks the caller is on the reservation, the slot exists and is open
  DB->>DB: update booking · trigger writes audit_log (columns, never values)
  DB-->>R: result
  R-->>App: booking (confirmed, or in progress for a person)
  DB-->>RT: change
  RT-->>App: other screens and party members update
```

### C5 · A flight delay (journey-events webhook)

```mermaid
sequenceDiagram
  autonumber
  participant F as Flight-status provider
  participant B as Event bus
  participant J as journey-events
  participant DB as Postgres
  participant RT as Realtime
  participant App
  F->>B: AA 7412 delayed 120 min
  B->>J: POST, HMAC(timestamp.body)
  J->>J: verify signature, 5-minute window
  J->>DB: insert journey_events on dedupe_key (idempotent)
  J->>DB: journey_alerts (calm, guest-facing projection)
  J->>DB: continuity orchestrator: flight_segments, arrival_updates, continuity_tasks (transfer, en-route plans, embarkation)
  DB-->>RT: inserts
  RT-->>App: alert and arrival card appear
```

In mock and demo mode, the app's in-process event bus (`InMemoryEventService`) runs the same handlers. It also posts the Suite Ambassador's message to the concierge thread. Server-side, that message is not yet sent automatically.

### C6 · Scheduled jobs

```mermaid
sequenceDiagram
  autonumber
  participant C as pg_cron
  participant N as notifications-dispatch
  participant S as service-recovery-scan
  participant DB as Postgres
  participant E as Expo push
  C->>N: every 5 minutes, cron secret
  N->>DB: due notifications, quiet hours, preferences, devices
  N->>E: lock-screen-safe payload + in-app route
  E-->>N: receipts (dead tokens disabled)
  C->>S: every 15 minutes, cron secret
  S->>DB: missed services become recovery events, notices and goodwill proposals (never applied automatically)
```

---

## D · Domain model

### D1 · Guest, loyalty and voyage

```mermaid
classDiagram
  direction LR
  class Guest { id; salutation; firstName; lastName; emailMasked; guestSince }
  class GuestPreferences { dining; dietary; beverage; suite; excursions; spa; transportation; accessibility; communication; privacy; version }
  class TravelCompanion { relationship }
  class SpecialOccasion { type; date; recognition }
  class LoyaltyMembership { tier; lifetimeStatus; memberNumberMasked }
  class GuestRelationship { voyagesCompleted; nightsSailed; valueSegment_internal }
  class GuestPrivilege { title; basis }
  class Yacht { name; guestCapacity }
  class Suite { number; category; deck }
  class Voyage { code; name; startDate; endDate }
  class PortCall { day; type; portName; timeZone; allAboard }
  class VoyageReservation { bookingReference; status }
  class Embarkation { arrivalWindow; checkInStatus }
  class TravelDocument { type; status; dueBy }
  class FlightSegment { flightNumber; direction; status }
  Guest "1" -- "1" GuestPreferences
  Guest "1" -- "*" TravelCompanion
  Guest "1" -- "*" SpecialOccasion
  Guest "1" -- "0..1" LoyaltyMembership
  Guest "1" -- "1" GuestRelationship
  Guest "1" -- "*" GuestPrivilege
  Guest "*" -- "*" VoyageReservation : party
  VoyageReservation "*" -- "1" Voyage
  VoyageReservation "*" -- "1" Suite
  Voyage "*" -- "1" Yacht
  Suite "*" -- "1" Yacht
  Voyage "1" -- "*" PortCall
  VoyageReservation "1" -- "1" Embarkation
  VoyageReservation "1" -- "*" TravelDocument
  VoyageReservation "1" -- "*" FlightSegment
```

### D2 · Experiences, concierge, service and personalisation

```mermaid
classDiagram
  direction LR
  class VoyageReservation
  class Guest
  class Experience { category; format; inclusive; privateAvailable; price }
  class ExperienceAvailability { slots }
  class ExperienceBooking { start; partySize; status }
  class DaySchedule { dayNumber; headline }
  class ScheduleItem { start; kind }
  class ConciergeMessage { author_guest_ai_human; body; intent; attachments }
  class ConciergeAction { kind_change_request_service_escalate_open }
  class GuestServiceRequest { category; status; priority; nextUpdateBy }
  class PersonalizationSignal { kind; weight; source }
  class Recommendation { surface; rationale; score; audience }
  class CelebrationPlan { kind; steps }
  Experience "1" -- "*" ExperienceAvailability
  Experience "1" -- "*" ExperienceBooking
  VoyageReservation "1" -- "*" ExperienceBooking
  DaySchedule "1" -- "*" ScheduleItem
  ScheduleItem "*" -- "0..1" ExperienceBooking
  VoyageReservation "1" -- "*" ConciergeMessage
  ConciergeMessage "1" -- "*" ConciergeAction : offers
  VoyageReservation "1" -- "*" GuestServiceRequest
  Guest "1" -- "*" PersonalizationSignal
  Guest "1" -- "*" Recommendation
  Recommendation "*" -- "0..1" Experience
  Guest "1" -- "*" CelebrationPlan
```

### D3 · Events, communication, recovery, continuity and after the voyage

```mermaid
classDiagram
  direction LR
  class VoyageReservation
  class Guest
  class JourneyEvent { type; severity; dedupeKey }
  class JourneyAlert { title; handled; action }
  class InternalEvent { type; status; handlerRuns }
  class GuestNotification { type; channel; scheduledFor; readAt }
  class PushDevice { platform; enabled }
  class RecoveryRecord { kind; status; internalReason }
  class RecoveryNotice { alternatives; status }
  class GoodwillProposal { rule; amount; decision }
  class ArrivalUpdate { steps; estimatedArrival }
  class ContinuityTask { team; status }
  class VoyageFeedback { ratings; words }
  class VoyageInspiration { destination; reason }
  class PastVoyageRecord { experiences; dining; savedPreferences }
  VoyageReservation "1" -- "*" JourneyEvent
  JourneyEvent "1" -- "0..1" JourneyAlert
  JourneyEvent "1" -- "0..1" RecoveryRecord
  RecoveryRecord "1" -- "1" RecoveryNotice
  RecoveryRecord "1" -- "*" GoodwillProposal
  JourneyEvent "1" -- "*" ContinuityTask
  VoyageReservation "1" -- "*" ArrivalUpdate
  Guest "1" -- "*" GuestNotification
  Guest "1" -- "*" PushDevice
  VoyageReservation "1" -- "0..1" VoyageFeedback
  Guest "1" -- "*" PastVoyageRecord
  Guest "1" -- "*" VoyageInspiration
  InternalEvent ..> JourneyEvent : in-app bus mirrors
```

---

## E · State models

### E1 · Journey phase (derived from the clock and the reservation)

```mermaid
stateDiagram-v2
  direction LR
  [*] --> dream
  dream --> book
  book --> prepare
  prepare --> travel_to_embarkation
  travel_to_embarkation --> embark
  embark --> sail
  sail --> explore
  explore --> sail
  explore --> return_home
  return_home --> remember
  remember --> rebook
  rebook --> dream
```

### E2 · Service request: what operations record, and what the guest sees

```mermaid
stateDiagram-v2
  direction LR
  state "Stored status (operations)" as Ops {
    received --> in_progress
    received --> declined
    received --> cancelled
    in_progress --> awaiting_guest
    awaiting_guest --> in_progress
    in_progress --> confirmed
    in_progress --> completed
    confirmed --> completed
    in_progress --> cancelled
  }
  state "Guest-facing status (derived)" as Guest {
    state "in progress" as g_in_progress
    submitted --> acknowledged
    acknowledged --> g_in_progress
    g_in_progress --> resolved
    resolved --> closed
  }
```

Mapping (`statusOf`):
* `received` shows as **submitted**, or **acknowledged** once a person picked it up;
* `in_progress` and `awaiting_guest` show as **in progress**;
* `confirmed` and `completed` show as **resolved**;
* `cancelled`, `declined` or a closed time show as **closed**.

### E3 · Concierge transaction

```mermaid
stateDiagram-v2
  direction LR
  [*] --> none
  none --> offered: model proposes a change
  offered --> awaiting_tap: guest accepts in words, offer shown again as a button
  offered --> performed: guest taps the card
  awaiting_tap --> performed: guest taps the card
  performed --> [*]: database checks and applies
  offered --> none: slot gone, nothing re-offered
```

### E4 · Internal event handling

```mermaid
stateDiagram-v2
  direction LR
  [*] --> received
  received --> processing
  processing --> handled
  processing --> partially_handled: some handlers failed
  processing --> failed
  received --> unhandled: no handler registered
```

---

## F · Data model (54 tables, from the migrations)

Foreign keys only; audit columns (`created_by`, `updated_by`) are left out. `auth.users` is Supabase's own table.

### F1 · Identity, guests and loyalty

```mermaid
erDiagram
  auth_users ||--o| guests : "linked account"
  auth_users ||--o{ user_roles : "has role (yacht-scoped)"
  guests ||--|| guest_pii : "private schema"
  guests ||--o| guest_preferences : has
  guests ||--o{ travel_companions : "travels with"
  guests ||--o{ guest_occasions : celebrates
  guests ||--o| loyalty_memberships : holds
  guests ||--o| guest_relationships : has
  guests ||--o{ guest_privileges : holds
  privileges ||--o{ guest_privileges : "granted as"
  voyages ||--o{ guest_privileges : "for voyage"
  guests ||--o{ personalization_signals : emits
  guests ||--o{ recommendations : receives
  recommendations ||--o{ recommendation_feedback : feedback
  experiences ||--o{ recommendations : about
```

### F2 · Fleet, voyage and reservation

```mermaid
erDiagram
  yachts ||--o{ suites : contains
  yachts ||--o{ voyages : sails
  voyages ||--o{ port_calls : "calls at"
  voyages ||--o{ voyage_days : days
  port_calls ||--o{ voyage_days : "day in port"
  voyages ||--o{ destinations : visits
  port_calls ||--o{ destinations : at
  voyages ||--o{ discover_collections : curates
  voyages ||--o{ reservations : "booked as"
  suites ||--o{ reservations : "assigned to"
  guests ||--o{ reservations : leads
  reservations ||--o{ reservation_guests : party
  guests ||--o{ reservation_guests : "member of"
  reservations ||--|| embarkations : embarks
  reservations ||--o{ travel_documents : requires
  guests ||--o{ travel_documents : owns
  reservations ||--o{ flight_segments : flies
```

### F3 · Experiences and bookings

```mermaid
erDiagram
  voyages ||--o{ experiences : offers
  port_calls ||--o{ experiences : ashore
  experiences ||--o{ experience_slots : "bookable at"
  experiences ||--o{ experience_bookings : "booked as"
  reservations ||--o{ experience_bookings : holds
  experience_bookings ||--o| dining_bookings : dining
  experience_bookings ||--o| spa_bookings : spa
  experience_bookings ||--o| excursion_bookings : ashore
  guest_occasions ||--o{ dining_bookings : marks
  reservations ||--o{ day_schedule_items : programme
  voyages ||--o{ day_schedule_items : programme
  experience_bookings ||--o{ day_schedule_items : scheduled
```

### F4 · Concierge and service requests

```mermaid
erDiagram
  reservations ||--o{ concierge_conversations : converses
  guests ||--o{ concierge_conversations : owns
  concierge_conversations ||--o{ concierge_messages : contains
  concierge_conversations ||--o{ concierge_ai_runs : "audited by"
  reservations ||--o{ concierge_ai_runs : for
  auth_users ||--o{ concierge_rate_limits : allowance
  reservations ||--o{ service_requests : raises
  guests ||--o{ service_requests : concerns
  concierge_conversations ||--o{ service_requests : "raised in"
  experiences ||--o{ service_requests : about
  service_requests ||--o{ service_request_events : history
```

### F5 · Events, communication, recovery and continuity

```mermaid
erDiagram
  reservations ||--o{ journey_events : "affected by"
  journey_events ||--o| journey_alerts : projects
  reservations ||--o{ journey_alerts : shows
  guests ||--o{ notifications : receives
  reservations ||--o{ notifications : about
  guests ||--o{ notification_receipts : "read state"
  guests ||--o{ push_devices : registers
  journey_events ||--o| service_recovery_events : "recorded as"
  reservations ||--o{ service_recovery_events : for
  service_recovery_events ||--|| recovery_notices : "guest notice"
  service_recovery_events ||--o{ goodwill_proposals : proposes
  goodwill_rules ||--o{ goodwill_proposals : "from rule"
  reservations ||--o{ goodwill_proposals : for
  reservations ||--o{ arrival_updates : "arrival plan"
  reservations ||--o{ continuity_tasks : "team tasks"
```

`goodwill_policy` (a single settings row) and `audit_log` (append-only, no foreign keys) stand alone.

### F6 · After the voyage

```mermaid
erDiagram
  reservations ||--o| voyage_feedback : "feedback on"
  guests ||--o{ voyage_feedback : gives
  guests ||--o{ voyage_history : "sailed"
  voyages ||--o{ voyage_history : "record of"
  voyage_inspirations }o--|| destinations : "inspired by (by name)"
```

---

## G · Security

### G1 · Trust boundaries and controls

```mermaid
flowchart LR
  subgraph Device["Untrusted: the guest's device"]
    APP["App<br/>no secrets · release builds fail closed"]
    KS[("Keychain / Keystore<br/>session, this device only")]
    LS[("Device storage<br/>no special-category data · wiped at sign-out")]
  end
  subgraph Edge["Trusted: Supabase"]
    GW["Auth · PostgREST · Edge Functions"]
    DB[("Postgres<br/>RLS on every table")]
    PRIV[("private schema<br/>raw PII")]
    SECRETS[["Function secrets<br/>Anthropic key · HMAC · cron"]]
    AUDIT[("audit_log<br/>append-only")]
  end
  subgraph Ent["Enterprise and providers"]
    BON["Bonvoy"]
    PMS["PMS / CRM"]
    AI["Claude"]
    SIEM["SIEM"]
  end
  APP -- "TLS · 15-min guest JWT" --> GW
  APP --- KS
  APP --- LS
  GW --> DB
  DB --- PRIV
  SECRETS -.-> GW
  GW -- "mTLS + client credentials (planned)" --> BON
  GW --> PMS
  GW -- "pseudonymised, minimised context" --> AI
  DB --> AUDIT -- stream --> SIEM
```

### G2 · Who can read what (row-level security)

```mermaid
flowchart TB
  subgraph Callers
    LEAD["Lead guest"]
    COMP["Travel companion<br/>(same reservation)"]
    AMB["Suite Ambassador / concierge agent<br/>(role scoped to a yacht)"]
    OPS["Shore ops / admin<br/>(fleet-wide)"]
    SR["Service role<br/>(Edge Functions only)"]
  end
  subgraph Data
    RES["Reservation, itinerary, bookings, requests<br/>party or crew"]
    MED["Special-assistance (medical) requests<br/>the guest concerned + crew"]
    CONV["Concierge thread<br/>its own guest + crew"]
    SEG["Value segment, crew-only recommendations, signals<br/>crew serving the guest"]
    PII[("Raw PII · private schema<br/>never through the API")]
    RL["Rate limits, AI runs<br/>no guest access"]
  end
  LEAD --> RES
  COMP --> RES
  LEAD --> MED
  LEAD --> CONV
  AMB -->|"own yacht only"| RES
  AMB -->|"own yacht only"| CONV
  AMB -->|"own yacht only"| SEG
  OPS --> RES
  OPS --> SEG
  SR --> RL
  SR --> PII
```

// Technical architecture deck: every diagram of docs/25 on its own slide, with a takeaway and notes.
const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');
const sharp = require('sharp');
const { applyTheme } = require(process.env.SKILL + '/scripts/apply_theme.js');

const [OUT, IMG_DIR] = process.argv.slice(2);
const THEME = {
  name: 'RCYC Guest Companion',
  headFontFace: 'Cambria',
  bodyFontFace: 'Calibri',
  colors: { dk1: '13212E', lt1: 'FFFFFF', dk2: '3D5263', lt2: 'EEF2F5', accent1: 'B08D57', accent2: '2E6E73', accent3: '1F3A5F', accent4: 'C2553F', accent5: '7E93A3', accent6: 'E4D3B0', hlink: '2E6E73', folHlink: '7E93A3' },
};

const SECTIONS = [
  { id: 'A', title: 'Context and containers', sub: 'Who uses it, what it talks to, how it is deployed' },
  { id: 'B', title: 'Client architecture', sub: 'Layers, service composition, navigation' },
  { id: 'C', title: 'Runtime sequences', sub: 'Sign-in, reads, the concierge, actions, events, jobs' },
  { id: 'D', title: 'Domain model', sub: 'The types the app and services share' },
  { id: 'E', title: 'State models', sub: 'Lifecycles the code enforces' },
  { id: 'F', title: 'Data model', sub: '54 tables, foreign keys from the migrations' },
  { id: 'G', title: 'Security', sub: 'Trust boundaries and row-level access' },
];

// file → [title, takeaway, notes]
const SLIDES = [
  ['a1-system-context', 'System context', 'One guest-facing system between the guest, the crew and the enterprise systems of record', 'Planned integrations (Bonvoy SSO, PMS and CRM feeds) sit behind server-side adapters. Flight status is simulated today. The model only ever receives pseudonymised, minimised context.'],
  ['a2-containers', 'Containers', 'An Expo client on a managed Supabase platform: PostgREST behind RLS, Realtime, and five Deno Edge Functions', 'The client never holds a privileged key: release builds refuse to start with one. Edge Functions hold the Anthropic key, the webhook HMAC secret and the cron secrets.'],
  ['a3-environments-and-deployment', 'Environments and deployment', 'One codebase, three service modes; production runs on Supabase only', 'The web build on Vercel is the executive demonstration (staging, mock, DEMO_MODE=executive). Native builds go through EAS. Migrations and functions deploy with the Supabase CLI.'],
  ['b1-layers-and-dependency-rules', 'Layers and dependency rules', 'Screens see contracts only; one composition root picks the implementation', 'View models are pure functions of service data, which is what the 1,269 checks in verify exercise. ESLint blocks imports of fixtures and mocks outside the mock layer.'],
  ['b2-service-composition-23-contracts', 'Service composition', '23 contracts, mock and Supabase implementations, wrapped once for errors, timing and analytics', 'Composed services (occasions, notifications, recovery, post-voyage, history, schedule) are built from other contracts, so they work unchanged in both modes. Business rules are shared with the Edge Functions from supabase/functions/_shared.'],
  ['b3-navigation-20-routes', 'Navigation', 'Five tabs and fifteen deep-linkable routes; sections live in the URL', 'Every route renders loading, error and empty states. Deep links from notifications and alerts are validated as in-app routes.'],
  ['c1-sign-in-and-account-linking', 'Sign-in and account linking', 'Passwordless OTP, no self-signup, linking by confirmed e-mail only', 'The OTP response is identical for unknown addresses (no enumeration). Access tokens last 15 minutes; refresh tokens rotate. Sign-out also wipes the app’s device storage.'],
  ['c2-a-screen-loads-its-data', 'A screen loads its data', 'Every read is filtered by the caller’s party and checked again by RLS', 'The coalescing fetch shares identical reads in flight (Home: 111 → 47 requests) but never reuses an answer after it arrives. Request budgets per screen are enforced in test:supabase.'],
  ['c3-a-concierge-turn-edge-function-concierge-respond', 'A concierge turn', 'Validate, allow, gather, screen, ask, guard, persist; the model cannot act', 'Replays are answered before an allowance slot is taken. A crew takeover (ai_enabled false) stores the guest’s words without a model call. Decisions are audited without message text.'],
  ['c4-the-guest-s-tap-performs-an-action', 'The guest’s tap performs the action', 'Changes run as the guest, through narrow SECURITY DEFINER functions', 'Direct updates to bookings are crew-only; guests cancel or request changes only through functions that check the reservation and the slot. Triggers audit the columns changed, never their values.'],
  ['c5-a-flight-delay-journey-events-webhook', 'A flight delay', 'Signed, idempotent events fan out to alerts, recovery and continuity tasks', 'Server-side, the Suite Ambassador’s message is not yet automatic. In mock and demo mode the in-process event bus posts it.'],
  ['c6-scheduled-jobs', 'Scheduled jobs', 'pg_cron drives notification dispatch and missed-service detection', 'Both functions authenticate the cron call with a secret. Goodwill is proposed by approved rules and never applied automatically.'],
  ['d1-guest-loyalty-and-voyage', 'Guest, loyalty and voyage', 'The guest record, recognition and the reservation at the centre', 'A reservation has a party (many-to-many with guests). The value segment is internal and crew-only.'],
  ['d2-experiences-concierge-service-and-personalisation', 'Experiences, concierge, service, personalisation', 'Bookings, offers the guest can tap, requests and recommendations with reasons', 'Concierge actions are offers attached to messages; only performAction, triggered by a tap, changes anything.'],
  ['d3-events-communication-recovery-continuity-and-after-the-voyage', 'Events, recovery, continuity and after the voyage', 'Journey events drive alerts, recovery notices and team tasks', 'The in-app event bus (InternalEvent) mirrors the server’s journey events, so the same handlers run in mock mode.'],
  ['e1-journey-phase-derived-from-the-clock-and-the-reservation', 'Journey phase', 'Ten phases, derived from the clock and the reservation', 'The phase decides what Home leads with. Explore and Sail alternate during the voyage.'],
  ['e2-service-request-what-operations-record-and-what-the-guest-sees', 'Service request status', 'Operations record seven statuses; the guest sees five calm ones', 'The mapping (statusOf) lives in the shared rules, so the app and the server agree. Database triggers stamp started, resolved and closed times.'],
  ['e3-concierge-transaction', 'Concierge transaction', 'Words never act: an accepted offer comes back as a button', 'awaiting_tap is recorded in concierge_ai_runs. A slot that has gone is not offered again.'],
  ['e4-internal-event-handling', 'Internal event handling', 'Each event records how its handlers fared', 'Partial handling is visible rather than silent; an event with no handler is recorded as unhandled.'],
  ['f1-identity-guests-and-loyalty', 'Identity, guests and loyalty', 'Raw PII is one-to-one in a private schema the API cannot reach', 'user_roles carry an optional yacht: onboard roles must have one; only shore operations and admins are fleet-wide.'],
  ['f2-fleet-voyage-and-reservation', 'Fleet, voyage and reservation', 'The reservation and its party are the root of guest access', 'on_reservation() and crew_for_reservation() in RLS both start from reservation_guests and the voyage’s yacht.'],
  ['f3-experiences-and-bookings', 'Experiences and bookings', 'One booking table, specialised one-to-one for dining, spa and excursions', 'experience_slots hold availability; the booking functions check them at the moment of the change.'],
  ['f4-concierge-and-service-requests', 'Concierge and service requests', 'Threads are per guest; AI runs and allowances are server-only', 'concierge_rate_limits and concierge_ai_runs have no guest access at all.'],
  ['f5-events-communication-recovery-and-continuity', 'Events, communication, recovery, continuity', 'Journey events are the backbone for alerts, recovery and arrival plans', 'Recovery notices are guest-safe by database check: no internal reasons, quotes or guest ids.'],
  ['f6-after-the-voyage', 'After the voyage', 'Feedback, history and inspiration keep the relationship going', 'voyage_inspirations reference destinations by name rather than by key.'],
  ['g1-trust-boundaries-and-controls', 'Trust boundaries and controls', 'The device is untrusted; secrets and rules live on the platform', 'Security audit (docs/22): no critical findings; seven high findings fixed with tests. Mutual TLS to Bonvoy is designed, not yet built.'],
  ['g2-who-can-read-what-row-level-security', 'Who can read what', 'Party for the voyage, the guest alone for private threads and medical requests, crew by yacht', 'Every policy goes through the same helper functions, so scope is decided in one place.'],
];

(async () => {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE';
  pres.title = 'Guest Companion: technical architecture';
  pres.author = 'RCYC Guest Companion team';
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;
  const W = 13.333, M = 0.6;

  pres.defineSlideMaster({
    title: 'Title dark',
    background: { color: C.text1 },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: M, y: 2.35, w: W - 2 * M, h: 1.5, fontFace: THEME.headFontFace, fontSize: 42, bold: true, color: C.background1, valign: 'bottom', align: 'left', margin: 0 }, text: '' } },
      { placeholder: { options: { name: 'body', type: 'body', x: M, y: 4.05, w: 11, h: 1.2, fontFace: THEME.bodyFontFace, fontSize: 20, color: C.accent6, valign: 'top', align: 'left', margin: 0 }, text: '' } },
    ],
  });
  pres.defineSlideMaster({
    title: 'Diagram',
    background: { color: C.background1 },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.35, w: W - 2 * M, h: 0.7, fontFace: THEME.headFontFace, fontSize: 30, bold: true, color: C.text1, valign: 'middle', align: 'left', margin: 0 }, text: '' } },
      { placeholder: { options: { name: 'body', type: 'body', x: M, y: 1.05, w: W - 2 * M, h: 0.45, fontFace: THEME.bodyFontFace, fontSize: 16, color: C.text2, valign: 'top', align: 'left', margin: 0 }, text: '' } },
      { text: { text: 'RCYC Guest Companion · Technical architecture · Source: docs/25-architecture-diagrams.md', options: { x: M, y: 7.05, w: 9, h: 0.3, fontSize: 10, color: C.accent5, margin: 0 } } },
    ],
    slideNumber: { x: W - M - 0.6, y: 7.05, w: 0.6, h: 0.3, fontSize: 10, color: C.accent5, align: 'right' },
  });
  pres.defineSlideMaster({
    title: 'Section dark',
    background: { color: C.text1 },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: M + 1.6, y: 2.6, w: 10, h: 1.0, fontFace: THEME.headFontFace, fontSize: 38, bold: true, color: C.background1, valign: 'middle', align: 'left', margin: 0 }, text: '' } },
      { placeholder: { options: { name: 'body', type: 'body', x: M + 1.6, y: 3.6, w: 10, h: 0.6, fontFace: THEME.bodyFontFace, fontSize: 18, color: C.accent6, valign: 'top', align: 'left', margin: 0 }, text: '' } },
    ],
  });

  const T = (slide, text, o) => slide.addText(text, { isTextBox: true, margin: 0, fontFace: THEME.bodyFontFace, color: C.text1, ...o });

  // Title
  pres.addSection({ title: 'Introduction' });
  const t = pres.addSlide({ masterName: 'Title dark', sectionTitle: 'Introduction' });
  t.addText('Guest Companion: technical architecture', { placeholder: 'title' });
  t.addText('27 diagrams: context, containers, client, sequences, domain, state, data and security', { placeholder: 'body' });
  T(t, 'Reference set for architecture review · November 2026', { x: M, y: 6.6, w: 8, h: 0.35, fontSize: 14, color: C.accent5 });
  t.addNotes('Every diagram was drawn from the code as of this revision; tables and foreign keys come straight from the migrations. The Mermaid sources are in docs/25-architecture-diagrams.md, and SVG copies are in docs/architecture/diagrams.');

  // Agenda
  const a = pres.addSlide({ masterName: 'Diagram', sectionTitle: 'Introduction' });
  a.addText('What this deck covers', { placeholder: 'title' });
  a.addText('Seven views, from the outside in', { placeholder: 'body' });
  const counts = { A: 3, B: 3, C: 6, D: 3, E: 4, F: 6, G: 2 };
  const cw = (W - 2 * M - 3 * 0.3) / 4, ch = 2.35;
  SECTIONS.forEach((s, i) => {
    const col = i % 4, row = Math.floor(i / 4), x = M + col * (cw + 0.3), y = 1.85 + row * (ch + 0.3);
    a.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: cw, h: ch, rectRadius: 0.12, fill: { color: C.background2 }, line: { color: C.background2 }, objectName: s.title });
    T(a, s.id, { x: x + 0.3, y: y + 0.25, w: 0.8, h: 0.7, fontSize: 32, bold: true, fontFace: THEME.headFontFace, color: C.accent1 });
    T(a, `${counts[s.id]} diagrams`, { x: x + 1.2, y: y + 0.3, w: cw - 1.4, h: 0.6, fontSize: 12, color: C.text2, align: 'right', valign: 'middle' });
    T(a, s.title, { x: x + 0.3, y: y + 0.95, w: cw - 0.6, h: 0.62, fontSize: 17, bold: true, valign: 'top' });
    T(a, s.sub, { x: x + 0.3, y: y + 1.6, w: cw - 0.6, h: 0.65, fontSize: 13, color: C.text2, valign: 'top' });
  });
  a.addNotes('A: system context and deployment. B: how the client is built. C: what happens at runtime. D and E: the domain types and lifecycles. F: the data model by domain. G: security.');

  // Diagrams
  const area = { x: M, y: 1.65, w: W - 2 * M, h: 5.25 };
  for (const sec of SECTIONS) {
    pres.addSection({ title: `${sec.id} · ${sec.title}` });
    const d = pres.addSlide({ masterName: 'Section dark', sectionTitle: `${sec.id} · ${sec.title}` });
    d.addText(sec.title, { placeholder: 'title' });
    d.addText(sec.sub, { placeholder: 'body' });
    T(d, sec.id, { x: M, y: 2.55, w: 1.4, h: 1.2, fontSize: 72, bold: true, fontFace: THEME.headFontFace, color: C.accent1 });
    for (const [file, title, lead, notes] of SLIDES.filter(([f]) => f.startsWith(sec.id.toLowerCase()))) {
      const id = file.slice(0, 2).toUpperCase();
      const s = pres.addSlide({ masterName: 'Diagram', sectionTitle: `${sec.id} · ${sec.title}` });
      s.addText(`${id} · ${title}`, { placeholder: 'title' });
      s.addText(lead, { placeholder: 'body' });
      // Downscale very large renders; keep the aspect ratio and centre in the area.
      const src = path.join(IMG_DIR, file + '.png');
      const meta = await sharp(src).metadata();
      const buf = meta.width > 2600 ? await sharp(src).resize({ width: 2600 }).png().toBuffer() : fs.readFileSync(src);
      const ratio = meta.width / meta.height;
      let w = area.w, h = w / ratio;
      if (h > area.h) { h = area.h; w = h * ratio; }
      s.addImage({ data: 'image/png;base64,' + buf.toString('base64'), x: area.x + (area.w - w) / 2, y: area.y + (area.h - h) / 2, w, h, altText: `${title} diagram`, objectName: `${id} diagram` });
      s.addNotes(notes);
    }
  }

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('wrote', OUT);
})().catch((e) => { console.error(e); process.exit(1); });

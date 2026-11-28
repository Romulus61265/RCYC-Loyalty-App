// Executive architecture deck for the RCYC Guest Companion. Diagrams are native, editable shapes.
const pptxgen = require('pptxgenjs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const sharp = require('sharp');
const fa = require('react-icons/fa6');
const { applyTheme } = require(process.env.SKILL + '/scripts/apply_theme.js');

const OUT = process.argv[2];
const THEME = {
  name: 'RCYC Guest Companion',
  headFontFace: 'Cambria',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: '13212E', lt1: 'FFFFFF', dk2: '3D5263', lt2: 'EEF2F5',
    accent1: 'B08D57', accent2: '2E6E73', accent3: '1F3A5F', accent4: 'C2553F', accent5: '7E93A3', accent6: 'E4D3B0',
    hlink: '2E6E73', folHlink: '7E93A3',
  },
};
const HEX = THEME.colors;

async function icon(name, hex, size = 256) {
  const Comp = fa[name];
  if (!Comp) throw new Error('No icon ' + name);
  const svg = renderToStaticMarkup(React.createElement(Comp, { size, color: '#' + hex }));
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return 'image/png;base64,' + png.toString('base64');
}

(async () => {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5
  pres.title = 'Guest Companion: architecture at a glance';
  pres.author = 'RCYC Guest Companion team';
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;
  const W = 13.333, M = 0.6;

  // ── Layouts ────────────────────────────────────────────────────────────
  pres.defineSlideMaster({
    title: 'Title dark',
    background: { color: C.text1 },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: M, y: 2.35, w: W - 2 * M, h: 1.5, fontFace: THEME.headFontFace, fontSize: 42, bold: true, color: C.background1, valign: 'bottom', align: 'left', margin: 0 }, text: '' } },
      { placeholder: { options: { name: 'body', type: 'body', x: M, y: 4.05, w: 10.5, h: 1.2, fontFace: THEME.bodyFontFace, fontSize: 20, color: C.accent6, valign: 'top', align: 'left', margin: 0 }, text: '' } },
    ],
  });
  pres.defineSlideMaster({
    title: 'Content dark',
    background: { color: C.text1 },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.55, w: W - 2 * M, h: 0.8, fontFace: THEME.headFontFace, fontSize: 36, bold: true, color: C.background1, valign: 'middle', align: 'left', margin: 0 }, text: '' } },
      { placeholder: { options: { name: 'body', type: 'body', x: M, y: 1.35, w: W - 2 * M, h: 0.45, fontFace: THEME.bodyFontFace, fontSize: 16, color: C.accent6, valign: 'top', align: 'left', margin: 0 }, text: '' } },
    ],
  });
  pres.defineSlideMaster({
    title: 'Content',
    background: { color: C.background1 },
    margin: [0.5, 0.6, 0.6, 0.6],
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.4, w: W - 2 * M, h: 0.75, fontFace: THEME.headFontFace, fontSize: 34, bold: true, color: C.text1, valign: 'middle', margin: 0 }, text: '' } },
      { placeholder: { options: { name: 'body', type: 'body', x: M, y: 1.15, w: W - 2 * M, h: 0.5, fontFace: THEME.bodyFontFace, fontSize: 16, color: C.text2, valign: 'top', margin: 0 }, text: '' } },
      { text: { text: 'RCYC Guest Companion · Architecture overview · Fictional demonstration data', options: { x: M, y: 7.0, w: 8, h: 0.3, fontSize: 10, color: C.accent5, margin: 0 } } },
    ],
    slideNumber: { x: W - M - 0.6, y: 7.0, w: 0.6, h: 0.3, fontSize: 10, color: C.accent5, align: 'right' },
  });

  // ── Helpers ────────────────────────────────────────────────────────────
  const T = (slide, text, o) => slide.addText(text, { isTextBox: true, margin: 0, fontFace: THEME.bodyFontFace, color: C.text1, ...o });
  const box = (slide, o) => slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { rectRadius: 0.12, line: { color: o.line || o.fill, width: o.lineW || 1 }, ...o, fill: { color: o.fill } });
  const arrow = (slide, x1, y1, x2, y2, color = C.accent5, width = 2) => {
    const o = { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), line: { color, width, endArrowType: 'triangle' } };
    if (y2 < y1) o.flipV = true;
    if (x2 < x1) o.flipH = true;
    slide.addShape(pres.shapes.LINE, o);
  };
  const circleIcon = async (slide, name, x, y, d, fillScheme, iconHex) => {
    slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fillScheme }, line: { color: fillScheme } });
    const pad = d * 0.24;
    slide.addImage({ data: await icon(name, iconHex), x: x + pad, y: y + pad, w: d - 2 * pad, h: d - 2 * pad });
  };
  const content = (title, lead, section) => {
    const s = pres.addSlide({ masterName: 'Content', sectionTitle: section });
    s.addText(title, { placeholder: 'title' });
    if (lead) s.addText(lead, { placeholder: 'body' });
    return s;
  };

  // ── 1 · Title ──────────────────────────────────────────────────────────
  pres.addSection({ title: 'Overview' });
  {
    const s = pres.addSlide({ masterName: 'Title dark', sectionTitle: 'Overview' });
    s.addText('Guest Companion: architecture at a glance', { placeholder: 'title' });
    s.addText('How the RCYC luxury yacht guest app is built, what is real today, and what comes next', { placeholder: 'body' });
    await circleIcon(s, 'FaShip', M, 1.15, 0.95, C.accent1, HEX.lt1);
    T(s, 'Executive briefing · November 2026', { x: M, y: 6.6, w: 6, h: 0.35, fontSize: 14, color: C.accent5 });
    s.addNotes('Purpose: give leadership one view of how the Guest Companion is built. Twelve slides: the journey and capabilities, the system and its integrations, security, the AI concierge, personalisation, service continuity, data, quality, and the next phase.');
  }

  // ── 2 · Journey ────────────────────────────────────────────────────────
  {
    const s = content('One app for the whole guest journey', 'The app follows the guest from first inspiration to the next booking, so the relationship never goes quiet', 'Overview');
    const phases = [
      { name: 'Before the voyage', icon: 'FaCompass', fill: C.accent3, stages: ['Dream', 'Book', 'Prepare', 'Travel to embarkation'] },
      { name: 'On board', icon: 'FaShip', fill: C.accent2, stages: ['Embark', 'Sail', 'Explore'] },
      { name: 'After the voyage', icon: 'FaHouse', fill: C.accent1, stages: ['Return home', 'Remember', 'Rebook'] },
    ];
    const pw = 3.55, gap = 0.74, y = 2.15, h = 3.55;
    for (let i = 0; i < phases.length; i++) {
      const p = phases[i], x = M + i * (pw + gap);
      box(s, { x, y, w: pw, h, fill: C.background2, line: C.background2, objectName: `Phase ${p.name}` });
      await circleIcon(s, p.icon, x + 0.3, y + 0.3, 0.7, p.fill, HEX.lt1);
      T(s, p.name, { x: x + 1.15, y: y + 0.3, w: pw - 1.3, h: 0.7, fontSize: 20, bold: true, fontFace: THEME.headFontFace, valign: 'middle' });
      p.stages.forEach((st, j) => {
        box(s, { x: x + 0.3, y: y + 1.25 + j * 0.55, w: pw - 0.6, h: 0.42, fill: C.background1, line: C.background1 });
        T(s, st, { x: x + 0.5, y: y + 1.25 + j * 0.55, w: pw - 1, h: 0.42, fontSize: 15, valign: 'middle' });
      });
      if (i < phases.length - 1) arrow(s, x + pw + 0.12, y + h / 2, x + pw + gap - 0.12, y + h / 2, C.accent5, 2.5);
    }
    T(s, [{ text: 'Rebook leads to the next Dream: ', options: { bold: true, color: C.accent1 } }, { text: 'recognition, preferences and memories carry from one voyage to the next.' }], { x: M, y: 6.05, w: W - 2 * M, h: 0.5, fontSize: 16 });
    s.addNotes('Ten stages in three phases. Most travel apps stop at the booking or at disembarkation; this one keeps the relationship going after the voyage, which is where rebooking is won.');
  }

  // ── 3 · Capabilities ───────────────────────────────────────────────────
  {
    const s = content('Six capabilities around one guest record', 'Every capability reads the same guest record, so recognition and preferences show up everywhere', 'Overview');
    const caps = [
      ['FaCrown', 'Recognition', 'Marriott Bonvoy status, privileges, lifetime relationship, special occasions'],
      ['FaShip', 'Voyage', 'Itinerary, yacht and suite, embarkation, travel documents, transfers'],
      ['FaUtensils', 'Daily experience', 'Dining, spa, excursions, marina and private experiences'],
      ['FaBellConcierge', 'Concierge', 'AI assistant with a person a tap away, and tracked service requests'],
      ['FaCompass', 'Discover', 'Destinations, curated collections and personalised picks, each with a reason'],
      ['FaArrowsRotate', 'Continuity', 'Journey events and alerts that adjust plans and brief the crew'],
    ];
    const cw = 3.85, ch = 2.25, gx = 0.29, gy = 0.3, y0 = 1.95;
    for (let i = 0; i < caps.length; i++) {
      const [ic, name, desc] = caps[i], col = i % 3, row = Math.floor(i / 3);
      const x = M + col * (cw + gx), y = y0 + row * (ch + gy);
      box(s, { x, y, w: cw, h: ch, fill: C.background2, line: C.background2, objectName: `Capability ${name}` });
      await circleIcon(s, ic, x + 0.3, y + 0.3, 0.62, C.text1, HEX.accent6);
      T(s, name, { x: x + 1.1, y: y + 0.3, w: cw - 1.3, h: 0.62, fontSize: 20, bold: true, fontFace: THEME.headFontFace, valign: 'middle' });
      T(s, desc, { x: x + 0.3, y: y + 1.1, w: cw - 0.6, h: 0.95, fontSize: 14, color: C.text2, valign: 'top' });
    }
    s.addNotes('These six capabilities are the product. They share one guest record and one set of services, which is why a preference saved in Profile changes what Discover and the Concierge suggest.');
  }

  // ── 4 · System architecture ────────────────────────────────────────────
  pres.addSection({ title: 'How it is built' });
  {
    const s = content('Three layers with clear boundaries', 'The app never talks to enterprise systems directly: everything passes through one secure platform', 'How it is built');
    const y = 1.95, h = 4.35;
    const cols = [
      { x: M, w: 3.0, title: 'Guest app', icon: 'FaMobileScreen', fill: C.accent3, items: ['iPhone and Android', 'Web', 'One codebase (Expo)'] },
      { x: 4.6, w: 4.05, title: 'Guest Companion platform', icon: 'FaServer', fill: C.accent2, items: ['Sign-in and sessions', 'Secure database, per-guest access', 'Live updates', 'Server functions, incl. the AI concierge'] },
      { x: 9.65, w: W - M - 9.65, title: 'Enterprise systems', icon: 'FaBuilding', fill: C.accent1, items: ['Marriott Bonvoy', 'Reservations, ship systems', 'Guest CRM', 'Shore ops and flight status', 'Enterprise AI'] },
    ];
    for (const c of cols) {
      box(s, { x: c.x, y, w: c.w, h, fill: C.background2, line: C.background2, objectName: c.title });
      await circleIcon(s, c.icon, c.x + 0.25, y + 0.25, 0.62, c.fill, HEX.lt1);
      T(s, c.title, { x: c.x + 1.0, y: y + 0.25, w: c.w - 1.15, h: 0.62, fontSize: 18, bold: true, fontFace: THEME.headFontFace, valign: 'middle' });
      c.items.forEach((it, j) => {
        box(s, { x: c.x + 0.25, y: y + 1.12 + j * 0.62, w: c.w - 0.5, h: 0.5, fill: C.background1, line: C.background1 });
        T(s, it, { x: c.x + 0.4, y: y + 1.12 + j * 0.62, w: c.w - 0.8, h: 0.5, fontSize: 14, valign: 'middle', fit: 'shrink' });
      });
    }
    arrow(s, 3.62, y + h / 2, 4.58, y + h / 2, C.text2, 2.5);
    T(s, 'Guest’s own access', { x: 3.6, y: y + h / 2 - 0.62, w: 1.0, h: 0.5, fontSize: 11, color: C.text2, align: 'center', valign: 'bottom' });
    arrow(s, 8.67, y + h / 2, 9.63, y + h / 2, C.text2, 2.5);
    T(s, 'Server to server', { x: 8.65, y: y + h / 2 - 0.62, w: 1.0, h: 0.5, fontSize: 11, color: C.text2, align: 'center', valign: 'bottom' });
    T(s, [{ text: 'Why it matters: ', options: { bold: true, color: C.accent2 } }, { text: 'any backend system can be replaced or added without changing the app, and no enterprise credential ever reaches a phone.' }], { x: M, y: 6.45, w: W - 2 * M, h: 0.45, fontSize: 15 });
    s.addNotes('Screens depend only on service contracts. Today those contracts run on the fictional demo data or on the Supabase platform; enterprise adapters plug in behind the same contracts. Enterprise credentials live only on the server.');
  }

  // ── 5 · Integration status ─────────────────────────────────────────────
  {
    const s = content('The platform is real; enterprise feeds are simulated', 'Status of every integration today', 'How it is built');
    const groups = [
      { title: 'Built and tested', fill: C.accent2, icon: 'FaCircleCheck', items: ['Secure platform: sign-in, database, live updates', 'AI concierge on the server (Claude)', 'Signed partner webhooks', 'Notification and recovery rules', 'Executive demo mode'] },
      { title: 'Simulated for the demo', fill: C.accent1, icon: 'FaFlask', items: ['Marriott Bonvoy status and privileges', 'Reservations, ship systems and CRM', 'Flight status and transfers', 'Crew actions on requests', 'Photography (placeholder art)'] },
      { title: 'Still to build', fill: C.accent4, icon: 'FaHammer', items: ['Bonvoy single sign-on', 'Live enterprise data feeds', 'Crew console', 'Phone push notifications', 'Monitoring, analytics, payments'] },
    ];
    const cw = 3.85, gx = 0.29, y = 1.95, h = 3.75;
    for (let i = 0; i < groups.length; i++) {
      const g = groups[i], x = M + i * (cw + gx);
      box(s, { x, y, w: cw, h, fill: C.background2, line: C.background2, objectName: g.title });
      box(s, { x: x + 0.25, y: y + 0.25, w: cw - 0.5, h: 0.62, fill: g.fill });
      s.addImage({ data: await icon(g.icon, HEX.lt1), x: x + 0.42, y: y + 0.38, w: 0.36, h: 0.36 });
      T(s, g.title, { x: x + 0.92, y: y + 0.25, w: cw - 1.3, h: 0.62, fontSize: 17, bold: true, color: C.background1, valign: 'middle' });
      T(s, g.items.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < g.items.length - 1 } })), { x: x + 0.3, y: y + 1.1, w: cw - 0.55, h: h - 1.3, fontSize: 15, valign: 'top', paraSpaceAfter: 9 });
    }
    T(s, [{ text: 'Swap, not rebuild: ', options: { bold: true, color: C.accent2 } }, { text: 'each simulated feed sits behind the same service contract as the real system that will replace it.' }], { x: M, y: 6.0, w: W - 2 * M, h: 0.45, fontSize: 16 });
    s.addNotes('Everything in the first column runs and is tested. The demo uses realistic simulated feeds in the second column, clearly labelled as fictional. The third column is the build ahead; the platform is ready to receive each of them.');
  }

  // ── 6 · Security ───────────────────────────────────────────────────────
  {
    const s = content('Security by design: three trust zones', 'The phone is never trusted; every rule is enforced on the platform', 'How it is built');
    const y = 1.95, h = 3.35;
    const zones = [
      { x: M, w: 3.4, title: 'Guest’s phone', sub: 'Untrusted', icon: 'FaMobileScreen', fill: C.accent5, items: ['Session in the phone’s keychain', 'No secrets in the app', 'Sign-out wipes local data'] },
      { x: 4.95, w: 3.4, title: 'Platform', sub: 'Trusted', icon: 'FaShieldHalved', fill: C.accent2, items: ['Every table guarded per guest', 'Raw personal data kept separate', 'Secrets only on the server'] },
      { x: 9.3, w: W - M - 9.3, title: 'Enterprise', sub: 'Systems of record', icon: 'FaBuilding', fill: C.accent1, items: ['Bonvoy, PMS, CRM', 'AI sees no names or IDs', 'Audit trail to security monitoring'] },
    ];
    for (const z of zones) {
      box(s, { x: z.x, y, w: z.w, h, fill: C.background2, line: C.background2, objectName: z.title });
      await circleIcon(s, z.icon, z.x + 0.25, y + 0.25, 0.62, z.fill, HEX.lt1);
      T(s, [{ text: z.title, options: { bold: true, fontSize: 18, fontFace: THEME.headFontFace, breakLine: true } }, { text: z.sub, options: { fontSize: 12, color: C.text2 } }], { x: z.x + 1.0, y: y + 0.22, w: z.w - 1.1, h: 0.7, valign: 'middle' });
      T(s, z.items.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < z.items.length - 1 } })), { x: z.x + 0.3, y: y + 1.15, w: z.w - 0.5, h: h - 1.3, fontSize: 14, paraSpaceAfter: 8, valign: 'top' });
    }
    arrow(s, 4.02, y + h / 2, 4.93, y + h / 2, C.text2, 2.5);
    T(s, 'Encrypted, short-lived token', { x: 3.98, y: y + h / 2 - 0.68, w: 1.0, h: 0.6, fontSize: 10, color: C.text2, align: 'center', valign: 'bottom' });
    arrow(s, 8.37, y + h / 2, 9.28, y + h / 2, C.text2, 2.5);
    T(s, 'Mutual TLS, client credentials', { x: 8.33, y: y + h / 2 - 0.68, w: 1.0, h: 0.6, fontSize: 10, color: C.text2, align: 'center', valign: 'bottom' });
    const facts = [['0', 'Critical findings'], ['7 of 7', 'High findings fixed'], ['100%', 'Tables with row-level security'], ['0', 'Secrets in the app']];
    const fw = (W - 2 * M - 3 * 0.3) / 4;
    facts.forEach(([n, l], i) => {
      const x = M + i * (fw + 0.3);
      T(s, n, { x, y: 5.55, w: fw, h: 0.65, fontSize: 32, bold: true, fontFace: THEME.headFontFace, color: C.accent2 });
      T(s, l, { x, y: 6.2, w: fw, h: 0.4, fontSize: 13, color: C.text2 });
    });
    s.addNotes('Security audit (docs/22): no critical findings; all seven high findings fixed and tested, including crew access scoped to their own yacht, private concierge threads, and the AI never acting on its own. Medium and low findings are scheduled before real guest data.');
  }

  // ── 7 · AI concierge ───────────────────────────────────────────────────
  pres.addSection({ title: 'Experience engines' });
  {
    const s = content('The AI concierge suggests; the guest decides', 'Five checks stand between a guest’s message and any change to their voyage', 'Experience engines');
    const steps = [
      ['FaUserCheck', 'Check', 'Who is asking, and are they allowed'],
      ['FaFolderOpen', 'Gather', 'Only this guest’s own voyage data'],
      ['FaRobot', 'Ask the AI', 'Without names or personal identifiers'],
      ['FaListCheck', 'Verify', 'Times, prices and claims checked against facts'],
      ['FaHandPointer', 'Offer', 'Changes appear as a button to tap'],
    ];
    const sw = 2.15, gap = 0.345, y = 1.95, h = 2.3;
    for (let i = 0; i < steps.length; i++) {
      const [ic, t, d] = steps[i], x = M + i * (sw + gap);
      box(s, { x, y, w: sw, h, fill: i === 4 ? C.accent2 : C.background2, line: i === 4 ? C.accent2 : C.background2, objectName: `Step ${t}` });
      s.addImage({ data: await icon(ic, i === 4 ? HEX.lt1 : HEX.accent2), x: x + 0.25, y: y + 0.25, w: 0.45, h: 0.45 });
      T(s, `${i + 1} · ${t}`, { x: x + 0.25, y: y + 0.82, w: sw - 0.4, h: 0.45, fontSize: 17, bold: true, color: i === 4 ? C.background1 : C.text1 });
      T(s, d, { x: x + 0.25, y: y + 1.28, w: sw - 0.4, h: 0.9, fontSize: 13, color: i === 4 ? C.background1 : C.text2, valign: 'top' });
      if (i < steps.length - 1) arrow(s, x + sw + 0.05, y + h / 2, x + sw + gap - 0.05, y + h / 2, C.accent5, 2);
    }
    box(s, { x: M, y: 4.55, w: W - 2 * M, h: 0.85, fill: C.text1 });
    s.addImage({ data: await icon('FaLock', HEX.accent6), x: M + 0.3, y: 4.75, w: 0.45, h: 0.45 });
    T(s, [{ text: 'Only the guest’s tap acts. ', options: { bold: true, color: C.accent6 } }, { text: 'The AI can never book, move or cancel anything by itself; the database re-checks every change.', options: { color: C.background1 } }], { x: M + 1.0, y: 4.55, w: W - 2 * M - 1.3, h: 0.85, fontSize: 16, valign: 'middle' });
    const guards = [['FaGauge', 'Usage limits per guest, per day'], ['FaTruckMedical', 'Emergencies go straight to people'], ['FaUserTie', 'Crew can take over a conversation'], ['FaClipboardList', 'Every decision audited, never the words']];
    const gw = (W - 2 * M - 3 * 0.3) / 4;
    for (let i = 0; i < guards.length; i++) {
      const x = M + i * (gw + 0.3);
      s.addImage({ data: await icon(guards[i][0], HEX.accent1), x, y: 5.75, w: 0.4, h: 0.4 });
      T(s, guards[i][1], { x: x + 0.55, y: 5.65, w: gw - 0.6, h: 0.6, fontSize: 13, color: C.text2, valign: 'middle' });
    }
    s.addNotes('The concierge runs on the server with Claude. It only ever sees the guest’s own voyage, without names or IDs. Its answer is checked for invented times, prices and false claims of action. It can offer, but only the guest’s tap books anything. Guardrails: per-guest usage limits, emergency escalation, crew takeover, full audit without message text.');
  }

  // ── 8 · Personalisation ────────────────────────────────────────────────
  {
    const s = content('Personalisation: every suggestion comes with a reason', 'Signals from across the relationship become a short list the guest can trust', 'Experience engines');
    const y = 2.0;
    box(s, { x: M, y, w: 2.4, h: 3.9, fill: C.background2, line: C.background2, objectName: 'Sources' });
    T(s, 'Signals from', { x: M + 0.25, y: y + 0.2, w: 2.0, h: 0.45, fontSize: 17, bold: true, fontFace: THEME.headFontFace });
    const srcs = ['Bonvoy status', 'Past voyages', 'Onboard spend and spa', 'Shore experiences', 'Stated preferences', 'Feedback'];
    T(s, srcs.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < srcs.length - 1 } })), { x: M + 0.25, y: y + 0.75, w: 2.05, h: 3.0, fontSize: 14, paraSpaceAfter: 6, valign: 'top' });
    const stages = [['FaFilter', 'Candidates', 'What is possible on this itinerary, with availability'], ['FaRankingStar', 'Ranking', 'What fits this guest best'], ['FaScaleBalanced', 'Guardrails', 'Discretion, frequency, quiet hours']];
    const sx = 3.4, sw = 1.95, gap = 0.4;
    for (let i = 0; i < stages.length; i++) {
      const x = sx + i * (sw + gap);
      box(s, { x, y: y + 0.65, w: sw, h: 2.6, fill: C.background1, line: C.accent5, objectName: stages[i][1] });
      s.addImage({ data: await icon(stages[i][0], HEX.accent2), x: x + 0.25, y: y + 0.9, w: 0.45, h: 0.45 });
      T(s, stages[i][1], { x: x + 0.25, y: y + 1.45, w: sw - 0.4, h: 0.45, fontSize: 17, bold: true });
      T(s, stages[i][2], { x: x + 0.25, y: y + 1.9, w: sw - 0.4, h: 1.2, fontSize: 13, color: C.text2, valign: 'top' });
    }
    arrow(s, M + 2.42, y + 1.95, sx - 0.02, y + 1.95, C.accent5, 2.5);
    arrow(s, sx + sw + 0.03, y + 1.95, sx + sw + gap - 0.03, y + 1.95, C.accent5, 2.5);
    arrow(s, sx + 2 * sw + gap + 0.03, y + 1.95, sx + 2 * (sw + gap) - 0.03, y + 1.95, C.accent5, 2.5);
    const ox = sx + 3 * sw + 2 * gap + 0.4;
    arrow(s, ox - 0.38, y + 1.95, ox - 0.02, y + 1.95, C.accent5, 2.5);
    box(s, { x: ox, y: y + 0.35, w: W - M - ox, h: 1.45, fill: C.accent2 });
    T(s, [{ text: 'Guest app', options: { bold: true, fontSize: 16, breakLine: true } }, { text: '“You loved the Barolo vertical aboard Evrima in 2023.”', options: { italic: true, fontSize: 13 } }], { x: ox + 0.2, y: y + 0.35, w: W - M - ox - 0.35, h: 1.45, color: C.background1, valign: 'middle' });
    box(s, { x: ox, y: y + 2.1, w: W - M - ox, h: 1.45, fill: C.text1 });
    T(s, [{ text: 'Crew briefing', options: { bold: true, fontSize: 16, breakLine: true } }, { text: 'Service gestures the crew can offer; never shown to the guest', options: { fontSize: 13 } }], { x: ox + 0.2, y: y + 2.1, w: W - M - ox - 0.35, h: 1.45, color: C.background1, valign: 'middle' });
    T(s, [{ text: 'Closed loop: ', options: { bold: true, color: C.accent2 } }, { text: 'what the guest views, saves or books feeds the next suggestion. Guests can switch personalised suggestions off in Privacy.' }], { x: M, y: 6.2, w: W - 2 * M, h: 0.45, fontSize: 15 });
    s.addNotes('Today ranking uses transparent rules; the design allows a machine-learned ranker later without changing the app. Crew-only opportunities are separated by audience and never reach the guest.');
  }

  // ── 9 · Continuity ─────────────────────────────────────────────────────
  {
    const s = content('When plans change, the service adjusts itself', 'Example: the guest’s inbound flight is two hours late', 'Experience engines');
    const y = 2.0;
    box(s, { x: M, y, w: 3.1, h: 3.95, fill: C.text1, objectName: 'Event' });
    await circleIcon(s, 'FaPlaneArrival', M + 0.3, y + 0.35, 0.75, C.accent4, HEX.lt1);
    T(s, [{ text: 'Flight AA 7412', options: { bold: true, fontSize: 20, fontFace: THEME.headFontFace, breakLine: true } }, { text: 'now lands 11:10, two hours late', options: { fontSize: 15 } }], { x: M + 0.3, y: y + 1.3, w: 2.55, h: 1.1, color: C.background1, valign: 'top' });
    T(s, 'One event, picked up by every team that needs it', { x: M + 0.3, y: y + 2.65, w: 2.55, h: 1.0, fontSize: 13, color: C.accent6, valign: 'top' });
    const outs = [['FaCar', 'Transfer re-timed', 'Driver now meets the guests at 12:00 and follows the flight'], ['FaUsers', 'Embarkation team told', 'Arrival expected at 15:30; suite and welcome ready'], ['FaCalendarCheck', 'Plans moved', 'Sagrada Família visit moved to after landing'], ['FaEnvelopeOpenText', 'The guest hears from a person', 'Their Suite Ambassador writes; nothing for the guest to do']];
    const ox = M + 3.1 + 0.85, ow = W - M - ox, oh = 0.86, og = 0.17;
    for (let i = 0; i < outs.length; i++) {
      const oy = y + i * (oh + og);
      box(s, { x: ox, y: oy, w: ow, h: oh, fill: C.background2, line: C.background2, objectName: outs[i][1] });
      await circleIcon(s, outs[i][0], ox + 0.2, oy + 0.15, 0.56, C.accent2, HEX.lt1);
      T(s, outs[i][1], { x: ox + 0.95, y: oy, w: 3.6, h: oh, fontSize: 17, bold: true, valign: 'middle' });
      T(s, outs[i][2], { x: ox + 4.6, y: oy, w: ow - 4.8, h: oh, fontSize: 14, color: C.text2, valign: 'middle' });
      arrow(s, M + 3.12, y + 1.97, ox - 0.02, oy + oh / 2, C.accent5, 1.75);
    }
    T(s, 'In the demo the flight feed is simulated and labelled as such. On the live platform the transfer, embarkation and arrival updates are built; the personal message is the next step.', { x: M, y: 6.25, w: W - 2 * M, h: 0.4, fontSize: 13, color: C.text2, italic: true });
    s.addNotes('This is the moment that wins loyalty: the guest is in the air, and by the time they land everything has been adjusted. One event reaches four teams through the internal event bus; the guest gets a personal message, not a system alert.');
  }

  // ── 10 · Data ──────────────────────────────────────────────────────────
  pres.addSection({ title: 'Foundation and readiness' });
  {
    const s = content('One secure data foundation', 'Thirteen domains, each table guarded so a guest sees only their own party’s data', 'Foundation and readiness');
    const stats = [['54', 'tables'], ['100%', 'with row-level security'], ['5', 'server functions'], ['1', 'private store for raw personal data']];
    for (let i = 0; i < stats.length; i++) {
      const y = 1.95 + i * 1.18;
      T(s, stats[i][0], { x: M, y, w: 2.6, h: 0.7, fontSize: 40, bold: true, fontFace: THEME.headFontFace, color: C.accent2 });
      T(s, stats[i][1], { x: M, y: y + 0.68, w: 2.8, h: 0.4, fontSize: 14, color: C.text2 });
    }
    const groups = [['Identity and access', 5], ['Fleet and voyage', 8], ['Reservation', 5], ['Loyalty', 4], ['Preferences and personalisation', 4], ['Experiences and bookings', 6], ['Concierge', 4], ['Service requests', 2], ['Communication', 5], ['Service recovery', 5], ['Continuity', 2], ['After the voyage', 3], ['Audit (append-only)', 1]];
    const gx0 = 3.75, cols = 3, gw = (W - M - gx0 - (cols - 1) * 0.22) / cols, gh = 0.82, gg = 0.17;
    groups.forEach(([n, c], i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const x = gx0 + col * (gw + 0.22), y = 1.95 + row * (gh + gg);
      const last = i === groups.length - 1;
      box(s, { x, y, w: gw, h: gh, fill: last ? C.text1 : C.background2, line: last ? C.text1 : C.background2, objectName: `Domain ${n}` });
      T(s, String(c), { x: x + 0.2, y, w: 0.55, h: gh, fontSize: 24, bold: true, fontFace: THEME.headFontFace, color: last ? C.accent6 : C.accent1, valign: 'middle' });
      T(s, n, { x: x + 0.8, y, w: gw - 0.95, h: gh, fontSize: 14, color: last ? C.background1 : C.text1, valign: 'middle' });
    });
    s.addNotes('Supabase Postgres: 54 tables in 13 domains (numbers are tables per domain), 13 views, 27 database functions, 13 migrations that each verify row-level security is on. Raw personal data sits in a private schema the app cannot reach.');
  }

  // ── 11 · Quality ───────────────────────────────────────────────────────
  {
    const s = content('Ready to demonstrate, built to grow', 'Automated checks guard every change', 'Foundation and readiness');
    const stats = [
      ['FaListCheck', '1,269', 'automated checks run on every change'],
      ['FaUniversalAccess', '0', 'accessibility violations in the automated scan'],
      ['FaMagnifyingGlass', '455', 'page loads crawled: no errors, overflow or blank screens'],
      ['FaGaugeHigh', '−70%', 'smaller web app: 18 MB down to 5.4 MB'],
    ];
    const cw = (W - 2 * M - 3 * 0.3) / 4;
    for (let i = 0; i < stats.length; i++) {
      const x = M + i * (cw + 0.3), y = 2.0;
      box(s, { x, y, w: cw, h: 3.3, fill: C.background2, line: C.background2, objectName: stats[i][2] });
      await circleIcon(s, stats[i][0], x + 0.3, y + 0.3, 0.62, C.accent2, HEX.lt1);
      T(s, stats[i][1], { x: x + 0.3, y: y + 1.1, w: cw - 0.5, h: 0.95, fontSize: 44, bold: true, fontFace: THEME.headFontFace, color: C.text1 });
      T(s, stats[i][2], { x: x + 0.3, y: y + 2.05, w: cw - 0.5, h: 1.05, fontSize: 14, color: C.text2, valign: 'top' });
    }
    T(s, [{ text: 'The executive demonstration ', options: { bold: true, color: C.accent2 } }, { text: 'runs the same fifteen steps every time on fictional data, and resets with one tap.' }], { x: M, y: 5.65, w: W - 2 * M, h: 0.45, fontSize: 16 });
    s.addNotes('Checks cover view models, services, security, accessibility, performance and the demo itself; database tests run against real Postgres. The web export shrank from 18 MB to 5.4 MB in the performance pass.');
  }

  // ── 12 · Next phase ────────────────────────────────────────────────────
  {
    const s = pres.addSlide({ masterName: 'Content dark', sectionTitle: 'Foundation and readiness' });
    s.addText('Next phase: one real guest, end to end', { placeholder: 'title' });
    s.addText('On a staging environment, before any real guest data', { placeholder: 'body' });
    const steps = [['FaKey', 'Bonvoy sign-in', 'Single sign-on and multi-factor authentication'], ['FaDatabase', 'Live data spine', 'Reservations, guest record and loyalty feeds'], ['FaUserTie', 'Crew console', 'Requests, takeovers and goodwill decisions'], ['FaBell', 'Push and flight feed', 'Real alerts that make continuity live'], ['FaShieldHalved', 'Security hardening', 'Close the remaining medium findings'], ['FaFlagCheckered', 'Pilot readiness', 'Monitoring, release pipeline, load tests']];
    const sw = (W - 2 * M - 5 * 0.22) / 6, y = 2.35;
    for (let i = 0; i < steps.length; i++) {
      const x = M + i * (sw + 0.22);
      box(s, { x, y, w: sw, h: 3.4, fill: C.text2, line: C.text2, objectName: steps[i][1] });
      T(s, String(i + 1), { x: x + 0.2, y: y + 0.2, w: 0.6, h: 0.6, fontSize: 30, bold: true, fontFace: THEME.headFontFace, color: C.accent1 });
      s.addImage({ data: await icon(steps[i][0], HEX.accent6), x: x + sw - 0.62, y: y + 0.3, w: 0.4, h: 0.4 });
      T(s, steps[i][1], { x: x + 0.2, y: y + 1.0, w: sw - 0.35, h: 0.8, fontSize: 17, bold: true, color: C.background1, valign: 'top' });
      T(s, steps[i][2], { x: x + 0.2, y: y + 1.85, w: sw - 0.35, h: 1.4, fontSize: 13, color: C.accent6, valign: 'top' });
    }
    T(s, 'Decision requested: approve the staging build-out, starting with Bonvoy identity and the data spine.', { x: M, y: 6.25, w: W - 2 * M, h: 0.5, fontSize: 18, bold: true, color: C.background1 });
    s.addNotes('Recommended order (docs/24): identity first so a real test member can sign in; then the data spine into the existing tables; the crew console so the yacht can close the loop; push and the flight feed; close the medium security findings; then pilot readiness.');
  }

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('wrote', OUT);
})().catch((e) => { console.error(e); process.exit(1); });

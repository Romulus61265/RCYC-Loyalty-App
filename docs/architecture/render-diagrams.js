// Renders every Mermaid block in a Markdown file to SVG and PNG, named after its heading.
const fs = require('fs'), path = require('path');
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const [md, outDir] = process.argv.slice(2);
const text = fs.readFileSync(md, 'utf8');
const blocks = []; let heading = '';
const lines = text.split('\n');
for (let i = 0; i < lines.length; i++) {
  const h = lines[i].match(/^###\s+(.*)$/); if (h) heading = h[1];
  if (lines[i].trim() === '```mermaid') { const body = []; i++; while (lines[i].trim() !== '```') body.push(lines[i++]); blocks.push({ heading, code: body.join('\n') }); }
}
const slug = (h) => h.toLowerCase().replace(/·/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1800, height: 1200 } });
  await p.setContent('<html><body style="margin:0;background:#fff"><div id="c" style="display:inline-block;padding:24px;background:#fff"></div></body></html>');
  await p.addScriptTag({ path: path.join(__dirname, 'node_modules/mermaid/dist/mermaid.min.js') });
  await p.evaluate(() => window.mermaid.initialize({ startOnLoad: false, theme: 'base', securityLevel: 'strict', fontFamily: 'Arial, Helvetica, sans-serif',
    themeVariables: { primaryColor: '#EEF2F5', primaryBorderColor: '#1F3A5F', primaryTextColor: '#13212E', lineColor: '#3D5263', secondaryColor: '#F7F1E6', tertiaryColor: '#FFFFFF', clusterBkg: '#F8FAFB', clusterBorder: '#7E93A3', fontSize: '15px', noteBkgColor: '#F7F1E6', noteBorderColor: '#B08D57', actorBkg: '#EEF2F5', actorBorder: '#1F3A5F', signalColor: '#3D5263', labelBoxBkgColor: '#EEF2F5' },
    flowchart: { htmlLabels: true, curve: 'basis' }, sequence: { mirrorActors: false }, er: { layoutDirection: 'TB' } }));
  const out = [];
  for (const [i, blk] of blocks.entries()) {
    const name = `${slug(blk.heading)}`;
    const res = await p.evaluate(async ({ code, id }) => { try { const { svg } = await window.mermaid.render(id, code); const c = document.getElementById('c'); c.innerHTML = svg; const el = c.querySelector('svg'); const vb = el.viewBox.baseVal; el.style.maxWidth = 'none'; el.setAttribute('width', vb.width); el.setAttribute('height', vb.height); return { svg: el.outerHTML }; } catch (e) { return { error: String(e.message || e) }; } }, { code: blk.code, id: 'd' + i });
    if (res.error) { console.log('FAIL', name, res.error.slice(0, 200)); continue; }
    fs.writeFileSync(path.join(outDir, name + '.svg'), res.svg);
    const el = await p.$('#c'); await el.screenshot({ path: path.join(outDir, name + '.png') });
    const box = await el.boundingBox(); out.push(`${name} ${Math.round(box.width)}x${Math.round(box.height)}`);
  }
  console.log(out.join('\n')); console.log(blocks.length, 'blocks');
  await b.close();
})();

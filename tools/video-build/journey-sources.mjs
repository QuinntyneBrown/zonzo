// Rebuild the 48 source plates with Node from the repository root.
// Excerpts are read directly from the implementation and detailed designs.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import ts from 'typescript';

const output = 'docs/videos/journeys/sources';
const read = path => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
const scan = 'scraping/scrape-event-listings';
const detail = 'scraping/extract-event-details';
const browse = 'event-discovery/browse-and-filter-events';
const save = 'event-discovery/save-and-manage-events';
const security = 'platform/enforce-extension-security-and-privacy';
const setup = 'ai-processing/check-prompt-api-availability';
const ai = 'ai-processing/structure-and-summarize-events';
const uml = 'class-structure', component = 'c4-component';

// In docs/journeys.md order. For each source file specify start, end, and
// emphasized line(s), then the README line and original diagram's detail
// rectangle in image pixels (left, top, width, height).
const plates = [
  ['worker', 21, 25, [22, 23], scan, 42, 'c4-container', [0, 290, 274, 359]],
  ['query', 83, 95, [85, 86, 87], browse, 53, uml, [0, 255, 257, 332]],
  ['ai-prompt', 13, 19, [14, 15, 17], ai, 40, 'c4-container', [0, 508, 454, 399]],
  ['storage', 62, 71, [66, 67], save, 15, uml, [334, 259, 176, 172]],
  ['query', 96, 101, [98, 99, 100], browse, 16, component, [237, 291, 444, 143]],
  ['card', 5, 15, [9, 10], security, 15, component, [2, 40, 270, 410]],
  ['scraping', 118, 127, [126, 127], detail, 13, uml, [203, 364, 231, 207]],
  ['storage', 42, 50, [44, 45], save, 24, 'sequence-save-manage', [824, 154, 628, 134]],
  ['storage', 22, 29, [23, 26], save, 37, component, [5, 502, 268, 258]],
  ['card', 61, 67, [61, 62], setup, 26, 'sequence-check-availability', [12, 767, 534, 144]],
  ['main', 40, 50, [42, 49], browse, 26, 'c4-context', [24, 37, 268, 365]],
  ['exporter', 17, 31, [19, 27], save, 16, uml, [0, 57, 413, 117]],
  ['feed', 109, 115, [111, 112], browse, 28, component, [456, 295, 457, 137]],
  ['ai', 40, 51, [43], setup, 25, uml, [0, 211, 241, 296]],
  ['ai', 65, 76, [66, 67, 75], ai, 14, 'sequence-structure-events', [4, 246, 328, 84]],
  ['processing', 83, 88, [86], ai, 16, uml, [164, 541, 155, 116]],
  ['feed', 58, 70, [67, 69], browse, 13, uml, [363, 38, 349, 158]],
  ['scan', 28, 37, [30, 31], scan, 28, component, [2, 38, 264, 432]],
  ['scan', 10, 17, [12, 13], scan, 18, uml, [828, 210, 212, 345]],
  ['scan', 51, 61, [57, 58, 59], scan, 14, uml, [554, 37, 467, 109]],
  ['storage', 93, 99, [96, 97], save, 55, uml, [566, 257, 176, 144]],
  ['actions', 80, 83, [81, 82], save, 14, uml, [430, 38, 443, 158]],
  ['storage', 77, 87, [85, 86], save, 25, component, [12, 349, 228, 142]],
  ['actions', 56, 61, [58, 59], save, 13, component, [126, 39, 260, 180]],
];

const css = `
  * {box-sizing:border-box}
  body {margin:0; color:#16151d; font-family:Inter,sans-serif; background:#fff}
  header {height:98px; display:flex; align-items:center; gap:25px; padding:0 52px;
    border-bottom:2px solid #dedbd7; font:500 25px 'JetBrains Mono'; letter-spacing:-.5px}
  header img {width:48px}
  header b {font-weight:700}
  header span {margin-left:auto; color:#635f67}
  .editor {background:#16151d; color:#f5f2ec; font-family:'JetBrains Mono'}
  .editor header {background:#211f29; border-color:#393843; font-size:31px}
  .editor header span {font-size:24px; color:#d6d2df}
  .editor header strong {font:800 23px Inter; color:#16151d; background:#ff805e;
    width:45px; height:45px; padding:14px 3px 0 0; text-align:right; border-radius:6px}
  .editor main {height:772px; display:grid; align-items:center; position:relative}
  .editor main::before {position:absolute; left:110px; top:0; bottom:0; width:2px; content:''; background:#302f3a}
  .editor aside {position:absolute; right:12px; inset-block:24px; width:7px; border-radius:8px; background:#2b2a35}
  .editor aside div {position:absolute; width:100%; border-radius:8px; background:#696877}
  .row {display:grid; grid-template-columns:110px 1fr; padding-right:43px;
    column-gap:32px; line-height:1.52; letter-spacing:-.033em; font-weight:500}
  .row.hot {background:linear-gradient(90deg,#ff5a3622,#ff5a360b); box-shadow:inset 7px 0 #ff5a36}
  .row i {font-style:normal; text-align:right; padding-right:26px; color:#aaa6b6; font-weight:400}
  .row.hot i {color:#ff9177}
  .row pre {font:inherit; margin:0; white-space:pre-wrap; padding-left:var(--wrap);
    text-indent:calc(-1 * (var(--wrap) + var(--common))); font-variant-ligatures:none}
  .kw {color:#ffa38c} .str {color:#c1e8b7} .call {color:#8dd7fb}
  .type {color:#d5baff} .lit {color:#ffd196} .cmt {color:#b3afbf; font-style:italic}
  .doc main {display:grid; grid-template-columns:780px 1fr; height:772px}
  article {background:#f5f2ec; padding:0 54px; display:flex; flex-direction:column; justify-content:center; gap:29px}
  article h1 {margin:0; font:730 53px/1.08 Inter; letter-spacing:-2.5px; text-wrap:balance}
  article h2 {margin:0; font:670 24px/1.5 'JetBrains Mono'; letter-spacing:.6px; color:#9e3017;
    display:flex; align-items:center; gap:14px}
  article h2::before {content:''; background:#ff5a36; width:36px; height:5px}
  article p {margin:0; font:430 32px/1.42 Inter; text-wrap:pretty; letter-spacing:-.65px; color:#30303b}
  article code {font:520 .87em 'JetBrains Mono'; color:#83351e; white-space:nowrap}
  article strong code {font-weight:760}
  figure {margin:0; display:flex; flex-direction:column; justify-content:center; align-items:center; gap:25px; position:relative}
  figcaption {font:500 23px/1.2 'JetBrains Mono'; color:#5c5b63}
  .detail {overflow:hidden; position:relative}
  .detail img {position:absolute}
  .frame {position:absolute; inset:38px; border:2px solid #cecbd0;
    mask:conic-gradient(black 0 0) 0 0 / 25px 25px no-repeat, conic-gradient(black 0 0) 100% 0 / 25px 25px no-repeat,
         conic-gradient(black 0 0) 0 100% / 25px 25px no-repeat, conic-gradient(black 0 0) 100% 100% / 25px 25px no-repeat}
`;

const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const inline = s => escape(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

// Color token ranges from the TypeScript parser without reprinting the AST.
function highlight(path, source) {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest);
  const k = ts.SyntaxKind;
  let last = 0, html = '';
  function visit(node) {
    const children = node.getChildren(file);
    if (children.length) return children.forEach(visit);
    const start = node.getStart(file);
    if (start === node.end) return;
    const text = source.slice(start, node.end);
    const kind = node.kind;
    let style;
    if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) style = 'str';
    else if ([k.NumericLiteral, k.TrueKeyword, k.FalseKeyword, k.NullKeyword].includes(kind)) style = 'lit';
    else if (kind >= k.FirstKeyword && kind <= k.LastKeyword) style = 'kw';
    else if (kind === k.Identifier && /^[A-Z]/.test(text)) style = 'type';
    else if (kind === k.Identifier && source[node.end] === '(') style = 'call';
    html += escape(source.slice(last, start)).replace(/\/\/[^\n]*/g, '<span class="cmt">$&</span>');
    html += style ? `<span class="${style}">${escape(text)}</span>` : escape(text);
    last = node.end;
  }
  visit(file);
  return html.split('\n');
}

function editor({ codePath, firstLine, lastLine, marked }) {
  const source = read(codePath);
  const lines = highlight(codePath, source);
  const excerpt = lines.slice(firstLine - 1, lastLine);
  const indent = line => line.match(/^ */)[0].length;
  const common = Math.min(...excerpt.filter(Boolean).map(indent));
  const rows = excerpt.map((line, nth) => {
    const no = firstLine + nth;
    const wrap = Math.max(0, indent(line) - common) + 2;
    return `<div class="row ${marked.includes(no) ? 'hot' : ''}"><i>${no}</i><pre style="--wrap:${wrap * .567}em">${line}</pre></div>`;
  });
  assert.equal(rows.length, lastLine - firstLine + 1);
  return `<body class="editor"><header><strong>TS</strong><b>${codePath}</b>
    <span>Lines ${firstLine}–${lastLine}</span></header><main>
    <section style="--common:${common * .567}em">${rows.join('')}</section>
    <aside><div style="top:${100 * (firstLine - 1) / lines.length}%; height:${100 * rows.length / lines.length}%"></div></aside>
    </main></body>`;
}

function design({ designPath, designLine, diagramPath, region }) {
  const lines = read(designPath).split('\n');
  const title = lines[0].slice(2);
  const line = lines[designLine - 1];
  let label = lines.slice(0, designLine).findLast(line => line.startsWith('## ')).slice(3);
  let text = line.replace(/^- /, '');
  if (line.startsWith('|')) {
    const row = line.split('|').map(cell => cell.trim());
    label = row[1].replaceAll('`', '');
    text = row[3];
  }
  const file = diagramPath.split('/').at(-1);
  assert(lines.some(line => line.includes(`(diagrams/${file})`)));
  const [x, y, w, h] = region;
  const scale = Math.min(772 / w, 600 / h, 3.1);
  return `<body class="doc"><header><img src="${pathToFileURL('extension/mark.svg')}">
    <b>${designPath}</b><span>L${designLine}</span></header>
    <main><article><h2>${escape(label)}</h2><h1>${escape(title)}</h1><p>${inline(text)}</p></article>
    <figure><div class="frame"></div>
    <div class="detail" style="width:${w * scale}px;height:${h * scale}px">
      <img src="${pathToFileURL(diagramPath)}" style="transform-origin:0 0;transform:scale(${scale});left:${-x * scale}px;top:${-y * scale}px">
    </div>
    <figcaption>${file} · ${Math.round(scale * 100)}%</figcaption></figure></main></body>`;
}

async function capture(page, name, html, metadata) {
  await page.setContent(`<!doctype html><meta charset="utf-8">
    <link rel="stylesheet" href="${pathToFileURL('extension/brand/fonts.css')}">
    <style>${css}</style>${html}`);
  await page.evaluate(async ({region}) => {
    await Promise.all([...document.images].map(img => img.decode()));
    await document.fonts.ready;
    for (const family of ['Inter', 'JetBrains Mono']) {
      if (!(await document.fonts.load(`500 32px "${family}"`)).length) throw Error('Missing ' + family);
    }
    const editor = document.querySelector('section');
    if (editor) {
      for (let size = 38; size >= 24; --size) {
        editor.style.fontSize = size + 'px';
        const lineHeight = parseFloat(getComputedStyle(editor.firstChild).lineHeight);
        const wraps = editor.offsetHeight / lineHeight - editor.children.length;
        if (editor.offsetHeight <= 696 && wraps < .1) break;
        if (size === 24) throw Error('Excerpt too wide or tall');
      }
    } else {
      const [x,y,w,h] = region;
      const image = document.querySelector('.detail img');
      if (x + w > image.naturalWidth || y + h > image.naturalHeight) throw Error('Invalid diagram region');
      const excerpt = document.querySelector('p');
      const fits = () => excerpt.getBoundingClientRect().bottom <= 820 && excerpt.scrollWidth <= excerpt.clientWidth;
      for (let size = 31; size >= 26 && !fits(); --size) excerpt.style.fontSize = size + 'px';
      if (!fits()) throw Error('Excerpt too long');
    }
    for (const element of document.querySelectorAll('body,header,section,pre,article,figure')) {
      if (element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight) {
        throw Error('Overflow in ' + element.tagName);
      }
    }
  }, metadata);
  if (name.endsWith('-code')) {
    const lines = await page.locator('pre').allTextContents();
    assert.deepEqual(lines, read(metadata.codePath).split('\n').slice(metadata.firstLine - 1, metadata.lastLine));
  }
  await page.screenshot({ path: `${output}/${name}.png` });
}

assert.equal(plates.length, read('docs/journeys.md').trim().split('\n').length - 2);
mkdirSync(output, {recursive:true});
const browser = await chromium.launch({channel:'chromium'});
try {
  const page = await browser.newPage({viewport:{width:1660,height:870}});
  // Use a local file origin so Chromium can load the bundled fonts and diagrams.
  mkdirSync('.cache', {recursive:true});
  writeFileSync('.cache/journey-sources.html', '<!doctype html>');
  await page.goto(pathToFileURL('.cache/journey-sources.html').href);
  const index = {};
  for (const [number, plate] of plates.entries()) {
    const [file, firstLine, lastLine, marked, folder, designLine, diagram, region] = plate;
    const id = String(number + 1).padStart(2, '0');
    const root = 'docs/detailed-designs/' + folder;
    const metadata = index[id] = {
      codePath: 'src/' + file + '.ts', firstLine, lastLine, marked,
      designPath: root + '/README.md', designLine,
      diagramPath: root + '/diagrams/' + diagram + '.png', region,
    };
    console.log(id, metadata.codePath, folder);
    await capture(page, id + '-code', editor(metadata), metadata);
    await capture(page, id + '-design', design(metadata), metadata);
  }
  writeFileSync(output + '/index.json', JSON.stringify(index, null, 2) + '\n');
} finally {
  await browser.close();
}

import { prepareChoices } from './prepare-choices.mjs';
import { buildStudy } from './build-study.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const CV_SOURCE = path.join(ROOT, 'computer-vision', 'cv-reviewer-all-lectures.html');
const ML_SOURCE = path.join(ROOT, 'machine-learning', 'ml-megareviewer.html');
const ML_EXTRA_SOURCE = path.join(ROOT, 'src', 'data', 'ml-extra-questions.json');
const ML_T04_EXP_SOURCE = path.join(ROOT, 'src', 'data', 'ml-t04-explanations.json');

const OUT_CV_DIR = path.join(ROOT, 'public', 'modules', 'cv');
const OUT_ML_DIR = path.join(ROOT, 'public', 'modules', 'ml');
const OUT_SEARCH = path.join(ROOT, 'public', 'search-index.json');
const OUT_QUESTIONS = path.join(ROOT, 'src', 'data', 'questions.json');

fs.mkdirSync(OUT_CV_DIR, { recursive: true });
fs.mkdirSync(OUT_ML_DIR, { recursive: true });
fs.mkdirSync(path.dirname(OUT_QUESTIONS), { recursive: true });

const CV_FILENAME_MAP = {
  'cv-reviewer.html': 't01',
  'cv-reviewer-t02-gradients-edges.html': 't02',
  'cv-reviewer-t03-hog-sift.html': 't03',
  'cv-reviewer-t04-face-detection-recognition.html': 't04',
  'cv-reviewer-t05-bag-of-words.html': 't05',
  'cv-reviewer-cnns.html': 't06',
  'cv-reviewer-t07-object-detection.html': 't07',
  't08-transformers-reviewer.html': 't08',
  'cv-reviewer-t09-segmentation.html': 't09',
  'cv-exam-essentials.html': 'ess',
  'cv-math-basics.html': 'math',
  'cv-mcq-drill.html': 'mcq',
};

const CV_BRIDGE_SCRIPT = `<script>
(function(){
  var MAP=${JSON.stringify(CV_FILENAME_MAP)};
  document.addEventListener('click',function(e){
    var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;
    if(!a)return;
    var tab=a.getAttribute('data-tab');
    var h=a.getAttribute('href')||'';
    if(tab&&window.parent!==window){
      e.preventDefault();
      var idx0=h.indexOf('#');
      var anc0=idx0>=0?h.slice(idx0):'';
      window.parent.postMessage({course:'cv',action:'go',id:tab,anchor:anc0},'*');
      return;
    }
    var clean=h.split('#')[0].split('/').pop();
    if(clean&&MAP[clean]&&window.parent!==window){
      e.preventDefault();
      var idx=h.indexOf('#');
      var anc=idx>=0?h.slice(idx):'';
      window.parent.postMessage({course:'cv',action:'go',id:MAP[clean],anchor:anc},'*');
    }
  },true);
  var notify=function(){
    if(window.parent!==window){
      try{window.parent.postMessage({course:'cv',action:'progress'},'*')}catch(err){}
    }
  };
  document.addEventListener('change',function(){setTimeout(notify,0)});
  document.addEventListener('click',function(e){
    if(e.target&&e.target.closest&&e.target.closest('button,.opt,#resetBtn')){
      setTimeout(notify,0);
    }
  });
})();
</script>`;

function decodeEntities(str) {
  return String(str)
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#x27;|&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function stripTags(html) {
  return decodeEntities(
    String(html)
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function injectBeforeBodyClose(html, snippet) {
  const idx = html.lastIndexOf('</body>');
  if (idx === -1) return html + snippet;
  return html.slice(0, idx) + snippet + '\n' + html.slice(idx);
}

function extractModuleSearchEntries(course, slug, label, title, html) {
  const entries = [];
  const seen = new Set();

  const push = (entryTitle, text, kind, anchor, query) => {
    const cleanText = text.replace(/\s+/g, ' ').trim();
    const cleanTitle = entryTitle.replace(/\s+/g, ' ').trim();
    if (!cleanTitle || cleanText.length < 3) return;
    const key = `${course}:${slug}:${kind}:${cleanTitle}:${anchor}`;
    if (seen.has(key)) return;
    seen.add(key);
    const baseHref = `/${course}/${slug}/`;
    const href = anchor ? `${baseHref}${anchor.startsWith('#') ? anchor : '#' + anchor}` : baseHref;
    entries.push({
      id: key,
      course,
      slug,
      label,
      title: cleanTitle,
      text: cleanText.slice(0, 320),
      kind,
      href,
      ...(query ? { query: query.slice(0, 80) } : {}),
    });
  };

  push(title, `${label} — ${title}`, 'topic', '', '');

  const body = html.match(/<body[\s\S]*<\/body>/i)?.[0] || html;
  const sections = [...body.matchAll(/<(section|article)\b[^>]*id=["']([^"']+)["'][^>]*>([\s\S]*?)(?=<(?:section|article)\b[^>]*id=|<\/main>|<footer\b|$)/gi)];
  for (const s of sections) {
    const secId = s[2];
    const block = s[3];
    const hMatch = block.match(/<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1>/i);
    if (hMatch) {
      const hText = stripTags(hMatch[2]);
      const bodyPreview = stripTags(block).slice(0, 240);
      if (hText) push(hText, bodyPreview || hText, 'section', `#${secId}`, hText);
    }
  }

  for (const hm of body.matchAll(/<h([2-4])\b([^>]*)>([\s\S]*?)<\/h\1>/gi)) {
    const attrs = hm[2] || '';
    const idM = attrs.match(/\bid=["']([^"']+)["']/i);
    const hText = stripTags(hm[3]);
    if (idM && hText) {
      push(hText, hText, 'section', `#${idM[1]}`, hText);
    }
  }

  for (const dm of body.matchAll(/<details\b[^>]*>([\s\S]*?)<\/details>/gi)) {
    const sumM = dm[1].match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i);
    const sum = sumM ? stripTags(sumM[1]) : '';
    const full = stripTags(dm[1]);
    if (sum && full.length > 10) {
      push(sum, full, 'concept', '', sum);
    }
  }

  for (const cm of body.matchAll(/<(?:div|p|li)\b[^>]*class=["'][^"']*\b(def|eq|formula|trap|key|callout)\b[^"']*["'][^>]*>([\s\S]*?)<\/(?:div|p|li)>/gi)) {
    const full = stripTags(cm[2]);
    if (full.length < 14) continue;
    const lead = cm[2].match(/<(?:b|strong)[^>]*>([\s\S]*?)<\/(?:b|strong)>/i);
    const head = (lead ? stripTags(lead[1]) : full.slice(0, 56)).replace(/[:.]+$/, '');
    push(head || full.slice(0, 48), full, 'concept', '', full.slice(0, 48));
  }

  return entries;
}

// --- 1. Parse Computer Vision ---
const cvHtml = fs.readFileSync(CV_SOURCE, 'utf8');
const cvDocsMatch =
  cvHtml.match(/<script\b[^>]*id=["']docs["'][^>]*type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/i) ||
  cvHtml.match(/<script\b[^>]*type=["']application\/json["'][^>]*id=["']docs["'][^>]*>([\s\S]*?)<\/script>/i);
if (!cvDocsMatch) throw new Error('Could not find #docs JSON in cv-reviewer-all-lectures.html');
const cvDocs = JSON.parse(cvDocsMatch[1]);

const CV_META = {
  ess: ['CV · Essentials', 'Exam Essentials'],
  math: ['CV · Math', 'CV Math Basics'],
  mcq: ['CV · MCQ', 'MCQ Drill (143 Questions)'],
  t01: ['CV · T01', 'Intro & Linear Filters'],
  t02: ['CV · T02', 'Image Gradients & Edges'],
  t03: ['CV · T03', 'Image Features (HOG & SIFT)'],
  t04: ['CV · T04', 'Face Detection & Recognition'],
  t05: ['CV · T05', 'Bag-of-Words'],
  t06: ['CV · T06', 'Convolutional Neural Networks'],
  t07: ['CV · T07', 'Object Detection'],
  t08: ['CV · T08', 'Attention & Transformers'],
  t09: ['CV · T09', 'Image Segmentation'],
};

const searchIndex = [];
for (const [id, docHtml] of Object.entries(cvDocs)) {
  const bridged = injectBeforeBodyClose(docHtml, CV_BRIDGE_SCRIPT);
  fs.writeFileSync(path.join(OUT_CV_DIR, `${id}.html`), bridged, 'utf8');
  if (id === 'mcq') continue;
  const [label, title] = CV_META[id] || [`CV · ${id.toUpperCase()}`, id];
  searchIndex.push(...extractModuleSearchEntries('cv', id, label, title, docHtml));
}

// CV MCQ JSON + CV Essentials Totals
const mcqJsonMatch = (cvDocs.mcq || '').match(/<script\b[^>]*id=["']mcq["'][^>]*type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/i);
if (!mcqJsonMatch) throw new Error('Could not find #mcq JSON inside cv/mcq');
const cvMcqRaw = JSON.parse(mcqJsonMatch[1]);
const cvTopics = cvMcqRaw.T || {};
const cvMcq = (cvMcqRaw.Q || []).map((q, idx) => ({
  idx,
  topicKey: q.t,
  topicLabel: cvTopics[q.t] || q.t,
  source: q.s || '',
  kind: q.k || 'quiz',
  question: q.q,
  options: q.o,
  answer: q.a,
  multi: Array.isArray(q.a),
  explanation: q.w || '',
}));

const cvEssTotals = { total: 0, perTopic: {} };
for (const m of (cvDocs.ess || '').matchAll(/id="(t\d+)-\d+"/g)) {
  const k = m[1];
  cvEssTotals.perTopic[k] = (cvEssTotals.perTopic[k] || 0) + 1;
  cvEssTotals.total++;
}

// --- 2. Parse Machine Learning ---
const mlHtml = fs.readFileSync(ML_SOURCE, 'utf8');
const docsLine = mlHtml.split(/\r?\n/).find((l) => /^const DOCS\s*=/.test(l));
if (!docsLine) throw new Error('Could not find const DOCS= in ml-megareviewer.html');
const mlCtx = vm.createContext({});
vm.runInContext(docsLine.replace(/^const DOCS\b/, 'var DOCS'), mlCtx);
const mlDocs = mlCtx.DOCS;

const ML_META = {
  ess: ['ML · Essentials', 'Exam Essentials'],
  t01: ['ML · T01', 'Introduction to ML'],
  t02: ['ML · T02', 'Supervised Learning'],
  t03: ['ML · T03', 'Lazy Learning: k-NN, IBL, CBR'],
  t04: ['ML · T04', 'Model Evaluation'],
  t05: ['ML · T05', 'Support Vector Machines'],
  t06: ['ML · T06', 'Feature Selection'],
  t07: ['ML · T07', 'Clustering I: Hierarchical'],
  t08: ['ML · T08', 'Clustering II: K-Means, FCM, EM'],
  t09: ['ML · T09', 'Factor Analysis: PCA & ICA'],
  t10: ['ML · T10', 'Visualization: MDS, Isomap, SOM'],
  t11: ['ML · T11', 'Recommender Systems'],
  t12: ['ML · T12', 'Bias, Fairness & AI Act'],
};

function cleanMlModule(id, html) {
  if (id === 'ess') {
    const withoutStudy = html.replace(/<section id="study">[\s\S]*?<\/section>/, '');
    assert.notEqual(withoutStudy, html, 'Expected #study section in ml/ess');
    return withoutStudy
      .replace(
        'Start with the <a href="#study">10-day plan</a> or jump to a topic below.',
        'Jump to the <a href="#diagnostic">mixed diagnostic</a> or any topic below.'
      )
      .replaceAll('<a href="#study">10-day plan</a>', '')
      .replace(/href="(t\d\d)-notes\.html(#[^"]*)?"/g, 'href="$1.html$2"')
      .replace(/href="ml-megareviewer\.html#(t\d\d)"/g, 'href="$1.html"')
      .replace(/href="ml-megareviewer\.html"/g, 'href="t01.html"')
      .replace(
        '^(?:\\.\\/)?(t\\d\\d)-[\\w-]+\\.html(#.*)?$',
        '^(?:\\.\\/)?(t\\d\\d)(?:-[\\w-]+)?\\.html(#.*)?$'
      );
  }
  return html
    .replace(/<details class="study-route"><summary>Day \d+ · First pass:/g, '<details class="study-route"><summary>First pass:')
    .replaceAll('Back to the 10-day plan', 'Open Exam Essentials')
    .replaceAll("anchor:'#study'", "anchor:''");
}

for (const [id, docHtml] of Object.entries(mlDocs)) {
  const cleanedHtml = cleanMlModule(id, docHtml);
  fs.writeFileSync(path.join(OUT_ML_DIR, `${id}.html`), cleanedHtml, 'utf8');
  const [label, title] = ML_META[id] || [`ML · ${id.toUpperCase()}`, id];
  searchIndex.push(...extractModuleSearchEntries('ml', id, label, title, cleanedHtml));
}

// ML T04 44-question Drill (with full standalone explanations)
const mlT04Exp = JSON.parse(fs.readFileSync(ML_T04_EXP_SOURCE, 'utf8'));
const t04Html = mlDocs.t04 || '';
const t04Start = t04Html.indexOf('const Q=[');
if (t04Start === -1) throw new Error('Could not find const Q=[ in ml/t04');
const t04End = t04Html.indexOf('];', t04Start);
const t04Ctx = vm.createContext({});
vm.runInContext('var Q=' + t04Html.slice(t04Start + 8, t04End + 1), t04Ctx);
const mlT04 = (t04Ctx.Q || []).map((item, idx) => ({
  idx,
  topic: item[0],
  question: item[1],
  options: item[2],
  answer: item[3],
  multi: false,
  explanation: mlT04Exp[String(idx)] || item[4],
}));

// ML T11 61-question Quiz
const t11Html = mlDocs.t11 || '';
const t11Start = t11Html.indexOf('const Q=[');
if (t11Start === -1) throw new Error('Could not find const Q=[ in ml/t11');
const t11End = t11Html.indexOf('];', t11Start);
const t11Ctx = vm.createContext({});
vm.runInContext('var Q=' + t11Html.slice(t11Start + 8, t11End + 1), t11Ctx);
const mlT11 = (t11Ctx.Q || []).map((item, idx) => ({
  idx,
  num: item.n,
  tag: item.t,
  question: item.q,
  options: item.o,
  answer: item.a,
  multi: Boolean(item.multi || (Array.isArray(item.a) && item.a.length > 1)),
  explanation: item.e,
}));

// Build unified exam-scoped ML question bank ordered T01 -> T12, excluding T11 (not on exam): 144 extra + 44 T04 = 188
const mlExtraRaw = JSON.parse(fs.readFileSync(ML_EXTRA_SOURCE, 'utf8'));
const ML_TOPIC_ORDER = ['t01', 't02', 't03', 't04', 't05', 't06', 't07', 't08', 't09', 't10', 't12'];
const ML_TOPIC_LABELS = {
  t01: 'T01 · Introduction to ML',
  t02: 'T02 · Supervised Learning',
  t03: 'T03 · Lazy Learning: k-NN, IBL, CBR',
  t04: 'T04 · Model Evaluation',
  t05: 'T05 · Support Vector Machines',
  t06: 'T06 · Feature Selection',
  t07: 'T07 · Clustering I: Hierarchical',
  t08: 'T08 · Clustering II: K-Means, FCM, EM',
  t09: 'T09 · Factor Analysis: PCA & ICA',
  t10: 'T10 · Visualization: MDS, Isomap, SOM',
  t11: 'T11 · Recommender Systems',
  t12: 'T12 · Bias, Fairness & EU AI Act',
};

const mlMcq = [];
for (const topicKey of ML_TOPIC_ORDER) {
  if (topicKey === 't04') {
    for (const q of mlT04) {
      mlMcq.push({
        idx: mlMcq.length,
        storageKind: 't04',
        storageKey: String(q.idx),
        topicKey: 't04',
        topicLabel: ML_TOPIC_LABELS.t04,
        subtopic: q.topic,
        source: `ML T04 · ${q.topic}`,
        question: q.question,
        options: q.options,
        answer: [q.answer],
        multi: false,
        explanation: q.explanation,
      });
    }
  } else if (topicKey === 't11') {
    for (const q of mlT11) {
      mlMcq.push({
        idx: mlMcq.length,
        storageKind: 't11',
        storageKey: String(q.num),
        topicKey: 't11',
        topicLabel: ML_TOPIC_LABELS.t11,
        subtopic: `Tag ${q.tag} · Q${q.num}`,
        source: `ML T11 · Tag ${q.tag} · Q${q.num}`,
        question: q.question,
        options: q.options,
        answer: q.answer,
        multi: q.multi,
        explanation: q.explanation,
      });
    }
  }
  for (const q of mlExtraRaw.filter((item) => item.topicKey === topicKey)) {
    mlMcq.push({
      idx: mlMcq.length,
      storageKind: 'mlExtra',
      storageKey: q.id,
      topicKey,
      topicLabel: ML_TOPIC_LABELS[topicKey] || q.topicLabel,
      subtopic: q.subtopic,
      source: `ML ${topicKey.toUpperCase()} · ${q.subtopic}`,
      question: q.question,
      ...(q.table ? { table: q.table } : {}),
      options: q.options,
      answer: Array.isArray(q.answer) ? q.answer : [q.answer],
      multi: Boolean(q.multi),
      explanation: q.explanation,
    });
  }
}

prepareChoices(ROOT, cvMcq, mlMcq, mlT04, mlT11);

// Append the exam-scoped questions to search.
for (const q of cvMcq) {
  searchIndex.push({
    id: `q:cv:${q.idx}`,
    course: 'cv',
    slug: 'mcq',
    label: `CV · Practice (${q.topicLabel})`,
    title: q.question,
    text: `${q.source} · ${q.question} ${q.explanation}`.trim(),
    kind: 'question',
    href: `/practice/?bank=cv&q=${q.idx}`,
  });
}
for (const q of mlMcq) {
  searchIndex.push({
    id: `q:ml:${q.idx}`,
    course: 'ml',
    slug: q.topicKey,
    label: `ML · ${q.topicKey.toUpperCase()} (${q.subtopic})`,
    title: q.question,
    text: `${q.source} · ${q.question} ${q.explanation.replace(/\{choice:(\d+)\}/g, (_, i) => String.fromCharCode(65+Number(i)))}`.trim(),
    kind: 'question',
    href: `/practice/?bank=ml&q=${q.idx}`,
  });
}

fs.writeFileSync(OUT_SEARCH, JSON.stringify(searchIndex), 'utf8');
fs.writeFileSync(
  OUT_QUESTIONS,
  JSON.stringify({ cvTopics, cvMcq, mlMcq, mlT04, mlT11, cvEssTotals }, null, 2),
  'utf8'
);

console.log(
  `Extracted CV (${Object.keys(cvDocs).length} modules, ${cvMcq.length} MCQs, ${cvEssTotals.total} ess items), ML (${Object.keys(mlDocs).length} modules, ${mlMcq.length} MCQs: ${mlExtraRaw.length} extra + ${mlT04.length} T04; T11 excluded from exam), Search index (${searchIndex.length} entries)`
);

buildStudy(ROOT, mlMcq, cvMcq, searchIndex);

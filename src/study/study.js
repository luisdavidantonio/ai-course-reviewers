const { topics, modules, bank } = JSON.parse(document.querySelector('#data').textContent);
const main = document.querySelector('main');
const dialog = document.querySelector('dialog');
const frame = dialog.querySelector('iframe');
const names = { ml: 'Machine Learning', cv: 'Computer Vision' };
const byId = (id) => topics.find((t) => t.id === id);
const allQuestions = Object.values(bank);
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const prose = (s) => {
  const codes = [];
  return esc(s)
    .replace(/`([^`]+)`/g, (_, c) => '\u0000' + (codes.push(c) - 1) + '\u0000')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^\s*](?:[^*]*[^\s*])?)\*/g, '<em>$1</em>')
    .replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
};
const key = 'mai-study-v1';
const sharedThemeKeys = ['mega-theme', 'ess-theme', 'cv-theme'];
let progress = { rating: {}, attempts: {} };
let saved = true;
try {
  Object.assign(progress, JSON.parse(localStorage.getItem(key)));
} catch {
  saved = false;
}
function readSharedTheme() {
  for (const k of sharedThemeKeys) {
    try {
      const v = localStorage.getItem(k);
      if (v === 'light' || v === 'dark') return v;
    } catch {}
  }
  return '';
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(progress));
  } catch {
    saved = false;
  }
}
function saveSharedTheme(mode) {
  for (const k of sharedThemeKeys) {
    try {
      localStorage.setItem(k, mode);
    } catch {}
  }
}
const tagged = () => topics.filter((t) => progress.rating[t.id] === 'Review again');
const misses = () => allQuestions.filter((q) => progress.attempts[q.id] === false);
const branches = [...new Set(topics.map((t) => t.branch))];
const color = (t) => 'c' + branches.indexOf(t.branch);
const label = (t) => t.course.toUpperCase() + ' · T' + t.num;
const link = (id, text, cls = '') => '<a class="' + cls + '" href="#' + id + '">' + esc(text) + '</a>';
const note = (id, anchor, text) =>
  '<button type="button" class="note" data-note="' +
  id +
  '" data-anchor="' +
  anchor +
  '">' +
  esc(text) +
  ' ↗</button>';

function resolveTheme() {
  const pref = progress.theme || readSharedTheme();
  if (pref === 'light' || pref === 'dark') return pref;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function themeLabel(mode) {
  return (mode === 'dark' ? '☀' : '☾') + ' <span class="theme-label">' + (mode === 'dark' ? 'Light' : 'Dark') + '</span>';
}

function theme() {
  const mode = resolveTheme();
  document.documentElement.style.colorScheme = mode;
  document.documentElement.setAttribute('data-theme', mode);
  const btn = document.querySelector('#theme');
  if (btn) {
    btn.innerHTML = themeLabel(mode);
    btn.setAttribute('aria-label', 'Switch to ' + (mode === 'dark' ? 'light' : 'dark') + ' theme');
  }
}

function nav(course, viewId = '') {
  document.body.dataset.course = course || 'ml';
  const isOnline = location.protocol !== 'file:';
  const revisitCount = misses().length + tagged().length;
  const homeIcon =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 7v14"/><path d="M16 12h2"/><path d="M16 8h2"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/><path d="M6 12h2"/><path d="M6 8h2"/></svg>';
  document.querySelector('nav').innerHTML =
    (isOnline ? '<a class="home" href="./">' + homeIcon + '<span class="home-label">Exam Reviewers</span></a>' : '') +
    link('ml', 'ML map', course === 'ml' ? 'active' : '') +
    link('cv', 'CV map', course === 'cv' ? 'active' : '') +
    '<a class="' +
    (viewId === 'review' || viewId === 'quiz-missed' ? 'active' : '') +
    '" href="#review">Revisit <span class="nav-badge">' +
    revisitCount +
    '</span></a>' +
    (isOnline ? '<a href="./practice/' + (course ? '?bank=' + course : '') + '">Practice</a>' : '') +
    '<button id="theme" type="button"></button>';
  theme();
  document.querySelector('#theme').onclick = () => {
    const next = resolveTheme() === 'dark' ? 'light' : 'dark';
    progress.theme = next;
    saveSharedTheme(next);
    save();
    theme();
  };
}

const bigPicture = {
  ml: [
    ['1. Foundations (T01)', 'Define what counts as learning (**Task, Experience, Performance**) and spot **supervised**, **unsupervised**, and **reinforcement** setups.'],
    ['2. Supervised Models (T02, T03, T05)', 'Learn from labelled examples: nudge a line downhill (**gradient descent**), vote by nearest neighbours (**k-NN / CBR**), or draw the widest safe street (**SVM & kernels**).'],
    ['3. Model Development (T04, T06)', 'Stop models from cheating or failing silently: pick honest scores (**Precision, Recall, ROC/PR**), prevent **leakage** in **cross-validation**, and drop noisy columns (**feature selection**).'],
    ['4. Unsupervised & Fairness (T07–T10, T12)', 'Find structure without labels (**hierarchical trees**, **K-means / FCM / GMM**), squash dimensions (**PCA / ICA / MDS / Isomap / SOM**), and audit group errors (**fairness & exposure**).'],
  ],
  cv: [
    ['1. Pixels & Edges (T01, T02)', 'Images are brightness grids (**pixels**). Clean noise with **convolution / Gaussian / median filters**, then turn brightness jumps (**gradients**) into crisp 1-px outlines (**Canny**).'],
    ['2. Handcrafted Features (T03–T05)', 'Match objects across lighting, scale, and rotation using **NCC**, **HOG**, **Harris corners**, **SIFT** (128-d), **Viola–Jones** face cascades, **Eigenfaces/Fisherfaces**, and **Bag of Visual Words**.'],
    ['3. Deep Learning & Attention (T06, T08)', 'Let **CNNs** learn filters automatically with **shared weights** and **cross-entropy**, or let **Vision Transformers (ViT, Swin, DETR)** relate distant patches directly via **self-attention (Q, K, V)**.'],
    ['4. Boxes & Pixel Masks (T07, T09)', 'Predict bounding boxes (**Faster R-CNN, YOLO, SSD**) cleaned by **NMS** and scored with **IoU / mAP**, or label every pixel (**FCN, U-Net, Mask R-CNN, MaskFormer**) scored with **IoU / Dice**.'],
  ],
};

function map(course) {
  const list = topics.filter((t) => t.course === course);
  const known = list.filter((t) => progress.rating[t.id] === 'Ready').length;
  const pctReady = Math.round((known / Math.max(1, list.length)) * 100);
  const last = byId(progress.last);
  const first = list.find((t) => !progress.rating[t.id]) || list[0];
  const next = last?.course === course && !progress.rating[last.id] ? last : first;
  const searchSvg =
    '<svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';
  main.innerHTML = `
    <section class="hero">
      <small class="eyebrow">Two-day review · ${known} of ${list.length} ready</small>
      <h1>${names[course]}</h1>
      <p class="lead">${course === 'ml' ? 'Start with the task. Follow how the data shapes a model, how you test it and whose mistakes the test might hide.' : 'Follow an image from raw measurements to edges, descriptors and learned features. Then decide whether the answer needs a label, a box or a mask.'}</p>
      <div class="prog-wrap">
        <div class="prog-meta"><span>Course readiness</span><span>${pctReady}%</span></div>
        <div class="prog-track" role="progressbar" aria-label="Course readiness" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pctReady}"><div class="prog-fill" style="width:${pctReady}%"></div></div>
      </div>
      <div class="actions">${link(next.id, (next.id === last?.id ? 'Resume' : 'Study') + ' T' + next.num + ' →', 'primary')}${link('quiz-' + course, 'Mixed practice (10 Qs)', 'pill')}</div>
    </section>
    <details class="plan" open><summary>Two-day study plan · How to use the next two days</summary>
      <div class="plan-grid">
        <div class="plan-card">
          <h3>Day 1 · Build the explanation</h3>
          <p>Alternate courses. Budget about 12 minutes per topic, roughly four hours for all 20 before breaks. Read the example, predict what moving the slider will change, then answer both checks aloud. Mark anything you cannot explain for review.</p>
          <p>Pair ${link('ml04', 'ML 04')} with ${link('cv07', 'CV 07')} for evaluation, ${link('ml08', 'ML 08')} with ${link('cv05', 'CV 05')} for clustering, and ${link('ml09', 'ML 09')} with ${link('cv04', 'CV 04')} for projections. Take a break after each pair.</p>
        </div>
        <div class="plan-card">
          <h3>Day 2 · Practise from memory</h3>
          <p>Start with Revisit. Try a mixed set of ten per course without notes. For each miss, explain why the tempting alternative fails. Follow its lesson link and repeat the calculation. End with a fresh set. Leave time to sleep.</p>
          <p>Ratings and the last result per question are saved separately from Practice Arena ${saved ? 'in this browser.' : 'for this session only.'}</p>
        </div>
      </div>
    </details>
    <details class="big-picture">
      <summary>Big picture · How all ${course.toUpperCase()} topics fit together (plain English)</summary>
      <div class="big-picture-grid">
        ${bigPicture[course]
          .map(
            ([head, copy]) =>
              `<div class="bp-card"><h3>${esc(head)}</h3><p>${prose(copy)}</p></div>`,
          )
          .join('')}
      </div>
    </details>
    <div class="search-wrap">${searchSvg}<input type="search" id="search" aria-label="Find a topic or section" placeholder="Find a topic or section in ${course.toUpperCase()}…"></div>
    <div id="matches"></div>
    <section class="tree"><div class="root">${course === 'ml' ? 'Learning from examples' : 'From pixels to meaning'}</div>
    <div class="branches">${[...new Set(list.map((t) => t.branch))]
      .map((branch) => {
        const group = list.filter((t) => t.branch === branch);
        return `<div class="branch ${color(group[0])}"><h2>${branch}</h2>${group
          .map((t) => {
            const st = progress.rating[t.id];
            const stCls = st === 'Ready' ? 'is-ready' : st === 'Review again' ? 'is-review' : '';
            return `<a class="row" href="#${t.id}"><b class="num-chip">${t.num}</b><span>${t.title}</span><em class="${stCls}">${st || '→'}</em></a>`;
          })
          .join('')}</div>`;
      })
      .join('')}</div></section>
    <div class="actions resource-bar">${note(course + 'ess', '', 'Exam essentials')}${course === 'cv' ? note('cvmath', '', 'Math basics') : note('ml11', '', 'T11 · Reference only')}</div>
    <p class="foot">PDF numbers refer to lecture pages. “Notes” opens the full interactive reviewer module.</p>`;
  const search = document.querySelector('#search');
  search.oninput = () => {
    const query = search.value.toLowerCase().trim();
    const results = list.flatMap((t) => [
      ...(t.title.toLowerCase().includes(query) ? [link(t.id, label(t) + ' · ' + t.title, 'row')] : []),
      ...t.sections
        .filter(([, title]) => title.toLowerCase().includes(query))
        .map(([anchor, title]) => note(t.id, anchor, label(t) + ' · ' + title)),
    ]);
    document.querySelector('#matches').innerHTML = query
      ? results.join('') || '<p class="foot">No matching heading. Try a shorter term.</p>'
      : '';
    document.querySelector('.tree').hidden = !!query;
  };
}

function lesson(t) {
  progress.last = t.id;
  save();
  const next = topics[(topics.indexOf(t) + 1) % topics.length];
  const exampleAfter = { ml06: 1, ml10: 2, cv04: 2, cv02: 3, cv05: 3, cv07: 2 }[t.id] ?? 1;
  const [caption, min, max, value, step, compute] = experiments[t.id];
  main.innerHTML = `
    <div class="lesson-head">
      <small class="eyebrow">${label(t)} · ${t.branch}</small>
      <h1>${t.title}</h1><p class="lead">${prose(t.intro)}</p>
    </div>
    <div class="flow">${t.flow.map((f, i) => `<span class="flow-step"><b class="flow-num">${i + 1}</b>${esc(f)}</span>`).join('<span class="flow-arrow" aria-hidden="true">→</span>')}</div>
    ${
      t.terms?.length
        ? `<section class="terms-card"><small class="eyebrow">Key terms in plain English</small>
      <dl class="terms-grid">${t.terms
        .map(([term, def]) => `<div class="term-item"><dt>${esc(term)}</dt><dd>${prose(def)}</dd></div>`)
        .join('')}</dl></section>`
        : ''
    }
    ${t.steps
      .map(
        (s, i) => `<section class="step"><span class="pdf-badge">0${i + 1} · PDF ${s.pages}</span>
      <h2>${s.heading}</h2><p>${prose(s.body)}</p>${note(t.id, s.anchor, 'Explore this section')}</section>
      ${
        i === exampleAfter
          ? `<section class="experiment panel"><small class="eyebrow">Try a prediction</small>
      ${t.hint ? `<p class="slider-hint">${prose(t.hint)}</p>` : ''}
      <label for="slider"><span>${caption}</span><output id="value"></output></label>
      <input id="slider" type="range" min="${min}" max="${max}" step="${step}" value="${value}">
      <div id="result" aria-live="polite"></div></section>`
          : ''
      }`,
      )
      .join('')}
    <details class="index"><summary>Full topic index · ${t.sections.length} sections</summary>
      <div class="index-list">${t.sections.map(([anchor, title]) => note(t.id, anchor, title)).join('')}</div></details>
    <section class="panel recall-panel"><small class="eyebrow">Recall without looking</small>
    ${t.checks.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${prose(a)}</p></details>`).join('')}
    <div class="actions">${link('quiz-' + t.id, 'Practise this topic →', 'primary')}${note(t.id, '', 'Full notes & labs')}</div></section>
    <div class="bridge"><small class="eyebrow">Connect it to ${label(byId(t.related))}</small>${link(t.related, t.bridge + ' →')}</div>
    <h3>Can you explain it unaided?</h3>
    <div class="actions">${['Review again', 'Ready'].map((r) => `<button type="button" class="pill" data-rate="${r}" aria-pressed="${progress.rating[t.id] === r}">${r}</button>`).join('')}</div>
    <div class="actions end">${link(t.course, '← Course map', 'pill')}${link(next.id, 'Next · ' + label(next) + ' →', 'pill')}</div>`;
  const input = document.querySelector('#slider');
  input.oninput = () => {
    document.querySelector('#value').textContent = input.value;
    const [explanation, bars, scale, unit = ''] = compute(+input.value);
    const svg = diagram(t.id, +input.value);
    const barsHtml =
      '<div class="bars">' +
      Object.entries(bars)
        .map(([name, n]) => {
          const pctW = Math.max(0, Math.min(100, (n / Math.max(1e-9, scale)) * 100));
          return `<div class="bar-row"><span>${esc(name)}</span><div class="bar-track" role="progressbar" aria-label="${esc(name)}" aria-valuemin="0" aria-valuemax="${scale}" aria-valuenow="${round(n)}"><div class="bar-fill" style="width:${pctW}%"></div></div><b>${round(n)}${unit}</b></div>`;
        })
        .join('') +
      '</div>';
    document.querySelector('#result').innerHTML =
      (svg ? '<div class="diagram-frame">' + svg + '</div>' : '') +
      barsHtml +
      '<p>' +
      esc(explanation) +
      '</p>';
  };
  input.oninput();
  main.querySelectorAll('[data-rate]').forEach(
    (button) =>
      (button.onclick = () => {
        progress.rating[t.id] = button.dataset.rate;
        save();
        nav(t.course);
        main
          .querySelectorAll('[data-rate]')
          .forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      }),
  );
}

function review() {
  const weak = tagged();
  const missed = misses();
  main.innerHTML = `<small class="eyebrow">Day 2 · Recall</small><h1>Revisit</h1>
    <p class="lead">${weak.length} lessons marked for review · ${missed.length} questions missed on your latest attempt in this guide.</p>
    <div class="actions">${missed.length ? link('quiz-missed', 'Retry missed questions', 'primary') : ''}${link('quiz-ml', 'Mixed ML (10 Qs)', 'pill')}${link('quiz-cv', 'Mixed CV (10 Qs)', 'pill')}</div>
    <div class="branches">${topics
      .filter((t) => weak.includes(t) || missed.some((q) => q.topic === t.id))
      .map((t) => `<a class="row" href="#${t.id}" style="background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px 16px;margin:0"><b class="num-chip">${t.num}</b><span>${esc(label(t) + ' · ' + t.title)}</span><em>→</em></a>`)
      .join('')}</div>
    <p class="foot">Mark a lesson Ready to remove its review flag. Correct retries clear missed questions. Practice Arena has its own history.</p>`;
}

function quiz(filter) {
  const pool =
    filter === 'missed'
      ? misses()
      : allQuestions.filter((q) => q.topic === filter || q.topic.slice(0, 2) === filter);
  const course = byId(filter)?.course || filter;
  if (!pool.length) return review();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  if (names[filter]) pool.splice(10);
  const views = arrangeChoices(pool);
  let index = 0,
    score = 0;
  const back = filter === 'missed' ? 'review' : filter;
  function show() {
    window.scrollTo(0, 0);
    if (index === pool.length) {
      main.innerHTML = `<section class="panel"><small class="eyebrow">Set complete</small><h1>${score} / ${pool.length} correct</h1>
        <p class="lead">Review any missed topics in Day 2 recall or continue to the next module.</p>
        <div class="actions">${link('review', 'Revisit mistakes', 'primary')}${link(back, 'Back', 'pill')}</div></section>`;
      return;
    }
    const { order, letters, explanation } = views[index];
    const q = pool[index],
      multiple = q.multi || q.answer.length > 1;
    const pctQuiz = Math.round(((index + 1) / pool.length) * 100);
    const table = q.table
      ? '<div class="scroll"><table>' +
        [q.table.headers, ...q.table.rows]
          .map((row) => '<tr>' + row.map((x) => '<td>' + esc(x) + '</td>').join('') + '</tr>')
          .join('') +
        '</table></div>'
      : '';
    main.innerHTML = `<div class="quiz-prog" role="progressbar" aria-label="Quiz progress" aria-valuemin="0" aria-valuemax="${pool.length}" aria-valuenow="${index + 1}"><div class="quiz-prog-fill" style="width:${pctQuiz}%"></div></div>
      <small class="eyebrow">${label(byId(q.topic))} · Question ${index + 1} of ${pool.length}</small>
      <h2>${esc(q.question)}</h2>${table}
      <p class="foot">${multiple ? 'Choose all that apply' : 'Choose one answer'} · ${esc(q.source)}</p>
      <form>${order.map((source, i) => `<label class="choice"><input name="answer" type="${multiple ? 'checkbox' : 'radio'}" value="${source}"><span class="choice-letter">${String.fromCharCode(65 + i)}</span><span class="choice-text">${esc(q.options[source])}</span></label>`).join('')}
      <div id="feedback" aria-live="polite"></div><div class="actions"><button class="primary" disabled>Check answer</button>${link(back, 'Exit set', 'pill')}</div></form>`;
    const form = main.querySelector('form');
    const submit = form.querySelector('button');
    let checked = false;
    form.onchange = () => (submit.disabled = !form.querySelector(':checked'));
    form.onsubmit = (e) => {
      e.preventDefault();
      if (checked) {
        index++;
        show();
        return;
      }
      checked = true;
      const correct = order.every((source, i) => form.elements[i].checked === q.answer.includes(source));
      if (correct) score++;
      progress.attempts[q.id] = correct;
      save();
      nav(course, filter === 'missed' ? 'quiz-missed' : '');
      form.querySelectorAll('input').forEach((el, i) => {
        el.disabled = true;
        if (q.answer.includes(order[i])) el.parentNode.classList.add('right');
        else if (el.checked) el.parentNode.classList.add('wrong');
      });
      document.querySelector('#feedback').innerHTML =
        `<h3>${correct ? 'Correct' : 'Review this one'} · ${letters}</h3><p>${esc(explanation)}</p>${link(q.topic, 'Read the lesson →')}`;
      submit.textContent = index + 1 === pool.length ? 'See result' : 'Next question →';
      submit.scrollIntoView({ block: 'nearest' });
    };
  }
  show();
}

function openNotes(id, anchor) {
  const course = id.slice(0, 2);
  const slug = byId(id) ? 't' + id.slice(2) : id.slice(2);
  const html = modules[course]?.[slug];
  if (!html) return;
  dialog.querySelector('strong').textContent =
    course.toUpperCase() + ' · ' + slug.toUpperCase() + ' / Notes & labs';
  if (!dialog.open) dialog.showModal();
  frame.onload = () => {
    const doc = frame.contentDocument;
    if (!doc) return;
    doc.documentElement.dataset.theme = resolveTheme();
    const style = doc.createElement('style');
    style.textContent =
      'section p,article p,main p,section li,article li{font-size:max(16px,1em);line-height:1.75} section[id],article[id],h2[id]{scroll-margin-top:85px} header .seg[aria-label="Theme"], .themectl { display: none !important; }';
    doc.head.appendChild(style);
    doc.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented) return;
      e.preventDefault();
      doc.getElementById(a.getAttribute('href').slice(1))?.scrollIntoView();
    });
    const target = doc.getElementById(anchor);
    if (target) {
      for (let el = target; el; el = el.parentElement) if (el.tagName === 'DETAILS') el.open = true;
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  };
  frame.srcdoc = html;
}

dialog.querySelector('button').onclick = () => dialog.close();
dialog.onclose = () => {
  frame.onload = null;
  frame.removeAttribute('srcdoc');
};
main.onclick = (e) => {
  const button = e.target.closest('[data-note]');
  if (button) openNotes(button.dataset.note, button.dataset.anchor);
};
window.addEventListener('message', (e) => {
  if (e.source !== frame.contentWindow) return;
  const d = e.data;
  if (d?.mega === 'go' || (d?.course === 'cv' && d?.action === 'go')) {
    const id = (d.mega === 'go' ? 'ml' : 'cv') + String(d.id).replace(/^t(?=\d)/, '');
    openNotes(id, String(d.anchor || '').replace(/^#/, ''));
  }
});

function render() {
  if (dialog.open) dialog.close();
  const id = location.hash.slice(1) || 'ml',
    t = byId(id);
  const course = t?.course || (id === 'cv' || id.startsWith('quiz-cv') ? 'cv' : id === 'review' || id === 'quiz-missed' ? '' : 'ml');
  nav(course, id);
  main.className = t ? color(t) : '';
  document.title =
    (t?.title || (id === 'review' ? 'Revisit' : id.startsWith('quiz-') ? 'Practice' : names[course])) +
    ' · Two-day review';
  if (t) lesson(t);
  else if (id === 'review') review();
  else if (id.startsWith('quiz-')) quiz(id.slice(5));
  else map(course);
  window.scrollTo(0, 0);
}
theme();
window.addEventListener('hashchange', render);
render();

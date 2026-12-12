const { topics, modules, bank } = JSON.parse(document.querySelector('#data').textContent);
const main = document.querySelector('main');
const dialog = document.querySelector('dialog');
const frame = dialog.querySelector('iframe');
const names = { ml: 'Machine Learning', cv: 'Computer Vision' };
const byId = (id) => topics.find((t) => t.id === id);
const allQuestions = Object.values(bank);
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const prose = (s) => esc(s).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
const key = 'mai-study-v1';
let progress = { rating: {}, attempts: {} };
let saved = true;
try {
  Object.assign(progress, JSON.parse(localStorage.getItem(key)));
} catch {
  saved = false;
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(progress));
  } catch {
    saved = false;
  }
}
const tagged = () => topics.filter((t) => progress.rating[t.id] === 'Review again');
const misses = () => allQuestions.filter((q) => progress.attempts[q.id] === false);
const branches = [...new Set(topics.map((t) => t.branch))];
const color = (t) => 'c' + branches.indexOf(t.branch);
const label = (t) => t.course.toUpperCase() + ' · T' + t.num;
const link = (id, text, cls = '') => '<a class="' + cls + '" href="#' + id + '">' + esc(text) + '</a>';
const note = (id, anchor, text) =>
  '<button class="note" data-note="' +
  id +
  '" data-anchor="' +
  anchor +
  '">' +
  esc(text) +
  ' ↗</button>';
function nav(course) {
  document.body.dataset.course = course;
  document.querySelector('nav').innerHTML =
    (location.protocol === 'file:' ? '' : '<a class="home" href="./">Course hub</a>') +
    link('ml', 'ML map', course === 'ml' ? 'active' : '') +
    link('cv', 'CV map', course === 'cv' ? 'active' : '') +
    link('review', 'Revisit · ' + (misses().length + tagged().length)) +
    '<button id="theme" aria-label="Toggle colour theme">◐</button>';
  document.querySelector('#theme').onclick = () => {
    progress.theme = getComputedStyle(document.body).colorScheme === 'dark' ? 'light' : 'dark';
    theme();
    save();
  };
}
function theme() {
  document.documentElement.style.colorScheme =
    progress.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
}
function map(course) {
  const list = topics.filter((t) => t.course === course);
  const known = list.filter((t) => progress.rating[t.id] === 'Ready').length;
  const last = byId(progress.last);
  const first = list.find((t) => !progress.rating[t.id]) || list[0];
  const next = last?.course === course && !progress.rating[last.id] ? last : first;
  main.innerHTML = `
    <small>Two-day review &nbsp; / &nbsp; ${known} of ${list.length} marked ready</small>
    <h1>${names[course]}</h1>
    <p class="lead">${course === 'ml' ? 'Start with the task. Follow how the data shapes a model, how you test it and whose mistakes the test might hide.' : 'Follow an image from raw measurements to edges, descriptors and learned features. Then decide whether the answer needs a label, a box or a mask.'}</p>
    <div class="actions">${link(next.id, (next.id === last?.id ? 'Resume' : 'Study') + ' T' + next.num + ' →', 'primary')}${link('quiz-' + course, 'Mixed practice', 'pill')}</div>
    <details class="plan"><summary>How to use the next two days</summary>
    <h3>Day 1 · Build the explanation</h3>
    <p>Alternate courses. Budget about 12 minutes per topic, roughly four hours for all 20 before breaks. Read the example, predict what moving the slider will change, then answer both checks aloud. Mark anything you cannot explain for review.</p>
    <p>Pair ${link('ml04', 'ML 04')} with ${link('cv07', 'CV 07')} for evaluation, ${link('ml08', 'ML 08')} with ${link('cv05', 'CV 05')} for clustering, and ${link('ml09', 'ML 09')} with ${link('cv04', 'CV 04')} for projections. Take a break after each pair of study blocks.</p>
    <h3>Day 2 · Practise from memory</h3>
    <p>Start with Revisit. Try a mixed set of ten per course without notes. For each miss, explain why the tempting alternative fails. Follow its lesson link and repeat the calculation. End with a fresh set. Leave time to sleep.</p>
    <p>Ratings and the last result per question are saved separately from Practice Arena ${saved ? 'in this browser.' : 'for this session only.'}</p></details>
    <input type="search" id="search" aria-label="Find a topic or section" placeholder="Find a topic or section in ${course.toUpperCase()}…">
    <div id="matches"></div>
    <section class="tree"><div class="root">${course === 'ml' ? 'Learning from examples' : 'From pixels to meaning'}</div>
    ${[...new Set(list.map((t) => t.branch))]
      .map((branch) => {
        const group = list.filter((t) => t.branch === branch);
        return `<div class="branch ${color(group[0])}"><h2>${branch}</h2>${group
          .map(
            (t) =>
              `<a class="row" href="#${t.id}"><b>${t.num}</b><span>${t.title}</span><em>${progress.rating[t.id] || '→'}</em></a>`,
          )
          .join('')}</div>`;
      })
      .join('')}</section>
    <div class="actions">${note(course + 'ess', '', 'Exam essentials')}${course === 'cv' ? note('cvmath', '', 'Math basics') : note('ml11', '', 'T11 · Reference only')}</div>
    <p class="foot">The two-day plan above replaces the longer schedule for this study session. PDF numbers refer to lecture pages. “Notes” includes additional material from the original reviewers.</p>`;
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
      ? results.join('') || '<p>No matching heading. Try a shorter term.</p>'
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
    <small>${label(t)} &nbsp; / &nbsp; ${t.branch}</small>
    <h1>${t.title}</h1><p class="lead">${prose(t.intro)}</p>
    <div class="flow">${t.flow.map(esc).join('<span>→</span>')}</div>
    ${t.steps
      .map(
        (s, i) => `<section class="step"><small>0${i + 1} &nbsp; / &nbsp; PDF ${s.pages}</small>
      <h2>${s.heading}</h2><p>${prose(s.body)}</p>${note(t.id, s.anchor, 'Explore this section')}</section>
      ${
        i === exampleAfter
          ? `<section class="experiment panel"><small>Try a prediction</small>
      <label for="slider">${caption} <output id="value"></output></label>
      <input id="slider" type="range" min="${min}" max="${max}" step="${step}" value="${value}">
      <div id="result" aria-live="polite"></div></section>`
          : ''
      }`,
      )
      .join('')}
    <details class="index"><summary>Full topic index · ${t.sections.length} sections</summary>
      ${t.sections.map(([anchor, title]) => note(t.id, anchor, title)).join('')}</details>
    <section class="panel"><small>Recall without looking</small>
    ${t.checks.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
    <div class="actions">${link('quiz-' + t.id, 'Practise this topic →', 'primary')}${note(t.id, '', 'Full notes & labs')}</div></section>
    <p class="bridge"><small>Connect it to ${label(byId(t.related))}</small>${link(t.related, t.bridge + ' →')}</p>
    <h3>Can you explain it unaided?</h3>
    <div class="actions">${['Review again', 'Ready'].map((r) => `<button class="pill" data-rate="${r}" aria-pressed="${progress.rating[t.id] === r}">${r}</button>`).join('')}</div>
    <div class="actions end">${link(t.course, '← Course map')}${link(next.id, 'Next · ' + label(next) + ' →')}</div>`;
  const input = document.querySelector('#slider');
  input.oninput = () => {
    document.querySelector('#value').textContent = input.value;
    const [explanation, bars, scale, unit = ''] = compute(+input.value);
    document.querySelector('#result').innerHTML =
      diagram(t.id, +input.value) +
      Object.entries(bars)
        .map(
          ([name, n]) =>
            `<div class="meter"><span>${name}</span><meter min="0" max="${scale}" value="${n}" aria-label="${name}"></meter><b>${round(n)}${unit}</b></div>`,
        )
        .join('') +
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
  main.innerHTML = `<small>Day 2 · Recall</small><h1>Revisit</h1>
    <p>${weak.length} lessons marked for review · ${missed.length} questions missed on your latest attempt in this guide.</p>
    <div class="actions">${missed.length ? link('quiz-missed', 'Retry missed questions', 'primary') : ''}${link('quiz-ml', 'Mixed ML', 'pill')}${link('quiz-cv', 'Mixed CV', 'pill')}</div>
    ${topics
      .filter((t) => weak.includes(t) || missed.some((q) => q.topic === t.id))
      .map((t) => link(t.id, label(t) + ' · ' + t.title, 'row'))
      .join('')}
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
      main.innerHTML = `<small>Set complete</small><h1>${score} / ${pool.length} correct</h1>
        <div class="actions">${link('review', 'Revisit mistakes', 'primary')}${link(back, 'Back', 'pill')}</div>`;
      return;
    }
    const { order, letters, explanation } = views[index];
    const q = pool[index],
      multiple = q.multi || q.answer.length > 1;
    const table = q.table
      ? '<div class="scroll"><table>' +
        [q.table.headers, ...q.table.rows]
          .map((row) => '<tr>' + row.map((x) => '<td>' + esc(x) + '</td>').join('') + '</tr>')
          .join('') +
        '</table></div>'
      : '';
    main.innerHTML = `<small>${label(byId(q.topic))} · Question ${index + 1} of ${pool.length}</small>
      <h2>${esc(q.question)}</h2>${table}
      <p class="foot">${multiple ? 'Choose all that apply' : 'Choose one answer'} · ${esc(q.source)}</p>
      <form>${order.map((source, i) => `<label class="choice"><input name="answer" type="${multiple ? 'checkbox' : 'radio'}" value="${source}"><span>${String.fromCharCode(65 + i)}. ${esc(q.options[source])}</span></label>`).join('')}
      <div id="feedback" aria-live="polite"></div><div class="actions"><button class="primary" disabled>Check answer</button>${link(back, 'Exit set')}</div></form>`;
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
      nav(course);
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
    doc.documentElement.dataset.theme = getComputedStyle(document.body).colorScheme;
    const style = doc.createElement('style');
    style.textContent =
      'section p,article p,main p,section li,article li{font-size:max(16px,1em);line-height:1.75} section[id],article[id],h2[id]{scroll-margin-top:85px}';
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
  const course = t?.course || (id === 'cv' || id.startsWith('quiz-cv') ? 'cv' : 'ml');
  nav(id === 'review' || id === 'quiz-missed' ? '' : course);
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

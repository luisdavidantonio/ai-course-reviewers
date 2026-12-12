import { arrangeChoices } from '../src/lib/choices.mjs';
import fs from 'node:fs';
import { strict as assert } from 'node:assert';

const read = (file) => fs.readFileSync(new URL('../src/study/' + file, import.meta.url), 'utf8');

function lessons(course, modules) {
  return read(course + '.txt')
    .trim()
    .split(/\n\s*\n/)
    .map((block) => {
      const [header, intro, ...lines] = block.split('\n');
      const [num, branch, title, ...flow] = header.split('|');
      const [related, bridge] = lines.pop().slice(1).split('|');
      const checks = lines.splice(-2).map((line) => line.slice(1).split('|'));
      const terms = [];
      let hint = '';
      const stepLines = [];
      for (const line of lines) {
        if (line.startsWith('~')) terms.push(line.slice(1).split('|'));
        else if (line.startsWith('!')) hint = line.slice(1);
        else stepLines.push(line);
      }
      const steps = [];
      while (stepLines.length) {
        const [anchor, pages, heading] = stepLines.shift().split('|');
        const body = stepLines.shift();
        assert(
          body && heading && modules['t' + num].includes('id="' + anchor + '"'),
          course + num + ' ' + anchor,
        );
        steps.push({ anchor, pages, heading, body });
      }
      return {
        id: course + num,
        course,
        num,
        branch,
        title,
        flow,
        intro,
        terms,
        hint,
        steps,
        checks,
        related,
        bridge,
      };
    });
}

export function buildStudy(root, mlMcq, cvMcq, searchIndex) {
  const modules = {};
  const topics = [];
  for (const course of ['ml', 'cv']) {
    const dir = root + '/public/modules/' + course + '/';
    modules[course] = Object.fromEntries(
      fs
        .readdirSync(dir)
        .filter((f) => f.endsWith('.html'))
        .map((f) => [f.slice(0, -5), fs.readFileSync(dir + f, 'utf8')]),
    );
    topics.push(...lessons(course, modules[course]));
  }
  const bank = {};
  for (const t of topics) {
    assert(topics.some((x) => x.id === t.related));
    t.sections = searchIndex
      .filter((x) => x.kind === 'section' && x.course === t.course && x.slug === 't' + t.num)
      .map((x) => [x.href.split('#')[1], x.title]);
    for (const [anchor] of t.sections)
      assert(modules[t.course]['t' + t.num].includes('id="' + anchor + '"'), anchor);
    // The source groups T01 and T02 together. Split its questions using stable source IDs.
    const key = [null, 'filters', 'filters', 'features', 'faces', 'bow', 'cnn', 'det', 'trans', 'seg'][
      +t.num
    ];
    const questions =
      t.course === 'ml'
        ? mlMcq.filter((q) => q.topicKey === 't' + t.num)
        : cvMcq.filter(
            (q) =>
              q.topicKey === key &&
              (key !== 'filters' ||
                [20, 21, 22, 75, 76, 77, 78, 79, 80, 81].includes(q.idx) === (t.num === '01')),
          );
    assert(questions.length, t.id);
    for (const q of questions) {
      const id = t.course + '-' + q.idx;
      bank[id] = { ...q, topic: t.id, id, answer: [q.answer].flat() };
    }
  }
  assert.equal(Object.keys(bank).length, mlMcq.length + cvMcq.length);
  const payload = JSON.stringify({ topics, modules, bank }).replaceAll('<', '\\u003c');
  const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Two-day review · ML &amp; CV</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;800&family=Overpass:ital,wght@0,400;0,600;0,800;1,400&display=swap" rel="stylesheet">
<style>${read('study.css')}</style>
<body><header><nav></nav></header><main></main>
<dialog aria-label="Full notes and interactive labs"><div class="bar"><strong></strong><button type="button">Close ×</button></div><iframe title="Full notes and labs"></iframe></dialog>
<script type="application/json" id="data">${payload}</script>
<script>${arrangeChoices.toString()}\n${read('examples.js')}\n${read('study.js')}</script></body></html>`;
  fs.writeFileSync(root + '/public/study.html', html);
}

import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const html = fs.readFileSync(new URL('../public/study.html', import.meta.url), 'utf8');
const { topics, bank, modules } = JSON.parse(html.match(/id="data">([\s\S]*?)<\/script>/)[1]);
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(script);
const { experiments, diagram } = vm.runInNewContext(
  fs.readFileSync(new URL('../src/study/examples.js', import.meta.url), 'utf8') +
    '\n;({experiments,diagram})',
);
assert.equal(topics.length, 20);
assert.equal(Object.keys(bank).length, 331);
assert(!topics.some((t) => t.id === 'ml11'));
assert(modules.ml.t11);
let tested = 0;
for (const t of topics) {
  assert.equal(t.checks.length, 2);
  assert(t.checks.every(([q, a]) => q.endsWith('?') && a));
  assert(t.sections.length && t.steps.every((s) => s.pages && s.body));
  const [, min, max, value, step, compute] = experiments[t.id];
  assert(min <= value && value <= max);
  for (let i = 0; i <= Math.round((max - min) / step); i++) {
    const x = Number((min + i * step).toFixed(5));
    const [explanation, bars, scale] = compute(x);
    assert(!/NaN|undefined|Infinity/.test(explanation + diagram(t.id, x)));
    assert(
      Object.values(bars).every((v) => Number.isFinite(v) && v >= 0 && v <= scale),
      t.id,
    );
    tested++;
  }
}
for (const q of Object.values(bank)) {
  assert(
    q.explanation && q.answer.length && q.answer.every((i) => Number.isInteger(i) && q.options[i]),
    q.id,
  );
  if (q.table) assert(q.table.rows.every((r) => r.length === q.table.headers.length));
}
console.log(
  'Verified',
  topics.length,
  'lessons,',
  tested,
  'slider positions and',
  Object.keys(bank).length,
  'question structures',
);

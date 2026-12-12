import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { arrangeChoices } from '../src/lib/choices.mjs';
const read = (file) => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const { mlMcq, cvMcq, mlT11 } = JSON.parse(read('src/data/questions.json'));

function testPool(pool) {
  const layouts = arrangeChoices(pool);
  const counts = new Map();
  for (const [i, q] of pool.entries()) {
    const { order, letters, explanation } = layouts[i];
    assert.deepEqual(
      [...order].sort(),
      q.options.map((_, j) => j),
    );
    const hits = order.flatMap((id, pos) => (q.answer.includes(id) ? [pos] : []));
    assert.equal(letters, hits.map((p) => String.fromCharCode(65 + p)).join(', '));
    assert(!explanation.includes('{choice:'));
    const match = explanation.match(/^The correct answer is ([A-D])\b/);
    if (match) assert.equal(match[1], letters);
    if (q.answer.length !== 1) continue;
    for (const group of ['all', q.topicKey]) {
      const key = group + '-' + order.length;
      if (!counts.has(key))
        counts.set(
          key,
          order.map(() => 0),
        );
      counts.get(key)[hits[0]]++;
    }
  }
  for (const dist of counts.values()) assert(Math.max(...dist) - Math.min(...dist) <= 1, dist.join());
  return counts.get('all-4');
}
for (const [name, bank] of Object.entries({ mlMcq, cvMcq, mlT11 })) {
  const pool = bank.map((q) => ({ ...q, answer: [q.answer].flat() }));
  for (const q of pool) {
    for (const measure of [(s) => s.length, (s) => s.trim().split(/\s+/).length]) {
      const lengths = q.options.map(measure);
      for (const correct of q.answer)
        assert(
          lengths.some((len, i) => i !== correct && len >= lengths[correct]),
          name + q.idx,
        );
    }
    assert(!q.options.some((o) => /of the above|both A and B/i.test(o)));
  }
  const seen = new Set();
  for (let i = 0; i < 100; i++) {
    testPool(pool);
    const start = i % pool.length;
    for (const size of [10, 20, 30]) testPool(pool.concat(pool).slice(start, start + size));
    seen.add(arrangeChoices(pool)[0].letters);
  }
  assert(seen.size > 1);
  console.log(name, bank.length, 'questions checked, four-way single-answer counts', testPool(pool));
}
for (const file of ['cv/mcq', 'ml/t04', 'ml/t11']) {
  const html = read('public/modules/' + file + '.html');
  for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(match[1]);
}

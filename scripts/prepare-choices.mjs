import fs from 'node:fs';
import assert from 'node:assert/strict';
import { arrangeChoices } from '../src/lib/choices.mjs';

const edits = JSON.parse(
  fs.readFileSync(new URL('../src/data/choice-edits.json', import.meta.url), 'utf8'),
);

// Explicitly distinguish answer references from model names, class labels,
// variables and articles. Dots mark letters that must stay unchanged.
const mixedRefs = {
  22: 'B.',
  23: 'C.',
  26: 'C.BDA',
  28: 'A......',
  30: 'ABCA....BCD',
  87: '..........',
  91: 'ABDAB.DC',
  92: 'ABDABDC.',
  95: 'C..',
  100: 'A.',
  101: 'D.',
  104: 'B.......',
  120: 'D' + '.'.repeat(18) + 'AB',
  127: 'B..',
  134: 'C..',
  136: '.ABCD',
  140: 'D.',
  150: 'ABCA.B.CD',
  161: 'C.',
  162: 'ABD.ABDC',
  165: 'D.',
  171: 'B..',
  174: 'B..',
};
const corrections = {
  4: 'Market direction and road-user type are discrete labels. Price and remaining time are continuous targets, so both call for regression.',
  7: 'Samuel described machine learning in 1959. A single linear threshold cannot separate XOR. Mitchell measures improvement on a task with experience. Symbolic reasoning and search also exist outside machine learning.',
  34: 'Every query uses the same 200 neighbours. Class A always wins by 120 votes to 80, so the classifier ignores the query location and underfits.',
  86: 'Precision = 18/20 = 90%. Recall = 18/24 = 75%. Specificity = 74/76 ≈ 97.4%. F1 is the harmonic mean, 36/44 ≈ 0.818. The arithmetic mean would give 0.825.',
  111: 'Feature selection keeps the original units of the selected assays. Unselected assays can be dropped. A PCA score combines measurements, so every assay with a nonzero loading is still needed.',
  125: 'Vector B = 10·A has the same direction as A. Their cosine is 50/(√5 × √500) = 1 despite a Euclidean distance of √405. Vector C has norm zero, so cosine similarity with C is undefined.',
};
function markReferences(q) {
  if (corrections[q.idx]) return corrections[q.idx];
  const pattern = mixedRefs[q.idx];
  let index = 0;
  const text = q.explanation.replace(/\b[A-D]\b/g, (letter) => {
    const ref = pattern ? pattern[index++] : letter;
    if (ref === '.') return letter;
    assert.equal(ref, letter, 'Stale answer reference in ML ' + q.idx);
    return '{choice:' + (letter.charCodeAt(0) - 65) + '}';
  });
  if (pattern) assert.equal(index, pattern.length, 'Reference count in ML ' + q.idx);
  return text;
}

export function prepareChoices(root, cv, ml, drill, reference) {
  for (const [course, bank] of [
    ['cv', cv],
    ['ml', ml],
    ['ref', reference],
  ])
    for (const q of bank) {
      const patch = edits[course + q.idx];
      if (patch) {
        assert(q.question.startsWith(patch.stem), 'Stale choice edit ' + course + q.idx);
        Object.assign(q.options, patch.options);
      }
      if (course === 'cv') {
        q.options = q.options.map((s) => s.replace(/None of the above\.?/i, 'None of these'));
        if (q.idx === 25)
          q.question = 'Which of Roberts, Sobel and Prewitt are finite-difference filters?';
      } else if (q.storageKind === 'mlExtra') {
        q.explanation = markReferences(q);
      }
    }
  const path = root + '/public/modules/';
  const cvPath = path + 'cv/mcq.html';
  const cvHtml = fs
    .readFileSync(cvPath, 'utf8')
    .replace(
      /<p class="lede">143 questions.*?<\/p>/,
      '<p class="lede">143 questions adapted from past exams, quizzes and practice material. Choices are shuffled. Select all applicable answers where indicated. Scoring is +0.5 correct, −0.2 incorrect and 0 skipped.</p>',
    )
    .replace(/(<script id="mcq"[^>]*>)(.*?)(<\/script>)/s, (_, start, payload, end) => {
      const data = JSON.parse(payload);
      data.Q.forEach((q, i) => {
        q.o = cv[i].options;
        q.q = cv[i].question;
      });
      return start + JSON.stringify(data).replaceAll('<', '\\u003c') + end;
    })
    .replace(
      'function render(){',
      () =>
        `const views=(${arrangeChoices.toString()})(Q.map(q=>({topicKey:q.t,answer:keyset(q),options:q.o,explanation:q.w||''})));\nfunction render(){`,
    )
    .replace("q.o.forEach((o,j)=>{let c='';", "views[i].order.forEach((j,p)=>{const o=q.o[j];let c='';")
    .replace('${L[j]}', '${L[p]}')
    .replace("K.map(j=>L[j]).join(', ')", 'views[i].letters');
  assert(cvHtml.includes('views[i].order.forEach') && cvHtml.includes('ansTxt=views[i].letters'));
  fs.writeFileSync(cvPath, cvHtml);
  // T04 already deals balanced positions, using original indices for storage.
  const mlPath = path + 'ml/t04.html';
  const rows = drill.map((q) => [q.topic, q.question, q.options, q.answer, q.explanation]);
  const mlHtml = fs
    .readFileSync(mlPath, 'utf8')
    .replace(
      /const Q=\[.*?\];\s*const tags=/s,
      () => 'const Q=' + JSON.stringify(rows).replaceAll('<', '\\u003c') + ';\nconst tags=',
    );
  assert(mlHtml.includes('const Q=[['));
  fs.writeFileSync(mlPath, mlHtml);
  const refPath = path + 'ml/t11.html';
  const refHtml = fs
    .readFileSync(refPath, 'utf8')
    .replace(
      /const Q=\[.*?\];\s*const TOPIC=/s,
      () =>
        'const Q=' +
        JSON.stringify(
          reference.map((q) => ({
            n: q.num,
            t: q.tag,
            q: q.question,
            o: q.options,
            a: q.answer,
            multi: q.multi,
            e: q.explanation,
          })),
        ).replaceAll('<', '\\u003c') +
        ';\nconst TOPIC=',
    );
  assert(refHtml.includes('const Q=[{'));
  fs.writeFileSync(refPath, refHtml);
}

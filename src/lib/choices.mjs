// Display positions point back to the original option IDs, including on retries.
// This function is also embedded in the offline guide and the CV drill.
export function arrangeChoices(questions) {
  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
  const views = [];
  const groups = new Map();
  questions.forEach((q, i) => {
    const count = q.options.length;
    const key = count + '-' + (q.answer.length === 1 ? 'single' : 'multi');
    if (!groups.has(key)) groups.set(key, new Map());
    const topics = groups.get(key);
    const topic = q.topicKey || 'mixed';
    if (!topics.has(topic)) topics.set(topic, []);
    topics.get(topic).push(i);
  });
  for (const topics of groups.values()) {
    const n = questions[topics.values().next().value[0]].options.length;
    const positions = Array.from({ length: n }, (_, i) => i);
    const totals = positions.map(() => 0);
    for (const indices of topics.values()) {
      const local = positions.map(() => 0);
      for (const i of shuffle(indices)) {
        const q = questions[i];
        // Spread correct slots across the topic first, then the whole set.
        // Ties are random, as is the assignment to individual questions.
        const ranked = shuffle([...positions]).sort(
          (a, b) => local[a] - local[b] || totals[a] - totals[b],
        );
        const hits = ranked.slice(0, q.answer.length);
        for (const pos of hits) {
          local[pos]++;
          totals[pos]++;
        }
        const right = shuffle([...q.answer]);
        const wrong = shuffle(positions.filter((j) => !right.includes(j)));
        const order = positions.map((j) => (hits.includes(j) ? right.pop() : wrong.pop()));
        const letters = hits
          .sort((a, b) => a - b)
          .map((j) => String.fromCharCode(65 + j))
          .join(', ');
        const explanation = q.explanation.replace(/\{choice:(\d+)\}/g, (_, j) =>
          String.fromCharCode(65 + order.indexOf(Number(j))),
        );
        views[i] = { order, letters, explanation };
      }
    }
  }
  return views;
}

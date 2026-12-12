// Each experiment returns a calculation and bars on a shared scale.
const pct = (n) => Math.round(n * 1000) / 10 + '%';
const round = (n) => Number(n.toFixed(3));
const experiments = {
  ml01: [
    'Spam messages caught out of 20',
    0,
    20,
    16,
    1,
    (n) => [
      'With 100 actual spam messages, catching the same fraction would mean ' +
        5 * n +
        ' caught. Recall alone says nothing about false alarms.',
      { Caught: n, Missed: 20 - n },
      20,
    ],
  ],
  ml02: [
    'Learning rate',
    0,
    0.6,
    0.1,
    0.05,
    (r) => {
      const w = 1 + 5 * r,
        loss = 2.5 * (w - 2) ** 2;
      return [
        'w = 1 + 5 × ' +
          r +
          ' = ' +
          round(w) +
          '. New loss = ' +
          round(loss) +
          '. ' +
          (r === 0.2
            ? 'One step reaches the minimum.'
            : r > 0.4
              ? 'The step overshoots and increases loss.'
              : 'Compare the distance from w = 2 before and after.'),
        { 'Old loss': 2.5, 'New loss': loss },
        10,
      ];
    },
  ],
  ml03: [
    'Distance to A · B stays at 3 and 4',
    0.5,
    3,
    1,
    0.25,
    (d) => [
      'A gets 1/' +
        d +
        ' = ' +
        round(1 / d) +
        '. B gets 1/3 + 1/4. ' +
        (1 / d > 7 / 12 ? 'A' : 'B') +
        ' wins the weighted vote. B always wins the ordinary vote.',
      { 'A weight': 1 / d, 'B weight': 7 / 12 },
      2,
    ],
  ],
  ml04: [
    'False alarms · 4 true alerts, 1 miss',
    0,
    95,
    6,
    1,
    (f) => [
      'Precision = 4 / ' +
        (4 + f) +
        ' = ' +
        pct(4 / (4 + f)) +
        '. Recall stays at 4/5 because the number of real hazards caught is fixed.',
      { Precision: 400 / (4 + f), Recall: 80, Accuracy: 99 - f },
      100,
      '%',
    ],
  ],
  ml05: [
    'Score for a positive point',
    -2,
    2,
    0.6,
    0.1,
    (s) => [
      'Distance = |' +
        s +
        '| / 5 = ' +
        round(Math.abs(s) / 5) +
        '. ' +
        (s < 0
          ? 'Wrong side.'
          : s === 0
            ? 'On the boundary.'
            : s < 1
              ? 'Correct side, inside the margin.'
              : 'Margin constraint met.'),
      { Slack: Math.max(0, 1 - s) },
      3,
    ],
  ],
  ml06: [
    'Variables to keep out of ten',
    1,
    10,
    3,
    1,
    (k) => {
      const count = (k * (21 - k)) / 2;
      return [
        count +
          ' candidate subsets × 5 folds = ' +
          count * 5 +
          ' model fits. Each new round has one fewer candidate.',
        { Candidates: count },
        55,
      ];
    },
  ],
  ml07: [
    'Position of the third shop · compare with {0, 2}',
    3,
    8,
    5,
    1,
    (x) => [
      'Cross-distances are ' +
        x +
        ' and ' +
        (x - 2) +
        '. Compare each linkage with the remaining gap of ' +
        (9 - x) +
        ' to shop 9, assuming {0, 2} is already formed.',
      { Single: x - 2, Average: x - 1, Complete: x, Gap: 9 - x },
      9,
    ],
  ],
  ml08: [
    'Distance to centre A · B stays at 2',
    0.5,
    5,
    1,
    0.25,
    (d) => {
      const a = 4 / (4 + d * d);
      return [
        'With m = 2, membership in A is 4 / (4 + ' +
          d +
          '²) = ' +
          round(a) +
          '. Its centre update uses weight ' +
          round(a * a) +
          '.',
        { A: 100 * a, B: 100 * (1 - a) },
        100,
        '%',
      ];
    },
  ],
  ml09: [
    'Components kept · spectrum 8, 1, 1',
    1,
    3,
    1,
    1,
    (k) => [
      7 + k + ' of 10 variance units retained. Each extra axis adds its eigenvalue.',
      { Retained: 10 * (7 + k), Discarded: 10 * (3 - k) },
      100,
      '%',
    ],
  ],
  ml10: [
    'Neighbourhood weight · learning rate 0.5',
    0,
    1,
    0.2,
    0.1,
    (h) => [
      'Neighbour moves from 6 to 6 + 0.5 × ' +
        h +
        ' × (10 − 6) = ' +
        round(6 + 2 * h) +
        '. The winner has neighbourhood weight 1.',
      { Winner: 7, Neighbour: 6 + 2 * h, Input: 10 },
      10,
    ],
  ],
  ml12: [
    'Qualified people selected in B · 30 total selected',
    0,
    20,
    15,
    1,
    (b) => [
      'Both groups still select 30%. B selects ' +
        b +
        ' of 20 qualified and ' +
        (30 - b) +
        ' of 80 unqualified. Compare the rates separately.',
      { 'A · TPR': 50, 'B · TPR': 5 * b, 'A · FPR': 100 / 6, 'B · FPR': (100 * (30 - b)) / 80 },
      100,
      '%',
    ],
  ],
  cv01: [
    'Right neighbour in [10, 10, x]',
    0,
    255,
    70,
    1,
    (x) => [
      'Weighted centre = 2.5 + 5 + ' +
        x +
        '/4 = ' +
        (7.5 + x / 4) +
        '. Two of the three inputs stay at ten, so the median stays there.',
      { Weighted: 7.5 + x / 4, Median: 10 },
      72,
    ],
  ],
  cv02: [
    'High threshold · low stays at 4',
    5,
    14,
    9,
    1,
    (h) => [
      'For a thinned chain 12 → 6 → 5 and an isolated 8, ' +
        (h > 12
          ? 'no pixel seeds a contour.'
          : h > 8
            ? '12 seeds the whole chain. The isolated 8 is lost.'
            : 'both 12 and 8 are strong.'),
      { 'Kept pixels': h > 12 ? 0 : h > 8 ? 3 : 4 },
      4,
    ],
  ],
  cv03: [
    'Block stride in cells',
    1,
    4,
    1,
    1,
    (s) => {
      const w = Math.floor(6 / s) + 1,
        h = Math.floor(14 / s) + 1;
      return [
        w +
          ' × ' +
          h +
          ' block positions × 36 entries = ' +
          w * h * 36 +
          '. The descriptor shrinks as blocks overlap less.',
        { Entries: w * h * 36 },
        3780,
      ];
    },
  ],
  cv04: [
    'Cascade stages',
    1,
    8,
    2,
    1,
    (n) => [
      'After ' +
        n +
        ' stages, 0.99ⁿ of faces and 0.30ⁿ of background survive. The face losses accumulate too.',
      { Faces: 100 * 0.99 ** n, Background: 100 * 0.3 ** n },
      100,
      '%',
    ],
  ],
  cv05: [
    'Vocabulary size',
    50,
    500,
    100,
    50,
    (k) => [
      'The three pyramid levels contribute ' +
        k +
        ', ' +
        4 * k +
        ' and ' +
        16 * k +
        ' bins. Concatenation gives ' +
        21 * k +
        ' features.',
      { Global: k, Pyramid: 21 * k },
      10500,
    ],
  ],
  cv06: [
    'Stride · 32 × 32 RGB input',
    1,
    4,
    2,
    1,
    (s) => {
      const w = Math.floor(31 / s) + 1;
      return [
        'Output side = floor(31/' +
          s +
          ') + 1 = ' +
          w +
          '. Multiply ' +
          w +
          '² by 16 channels. The same 448 parameters serve every position.',
        { Activations: w * w * 16 },
        16384,
      ];
    },
  ],
  cv07: [
    'Horizontal offset of two 10 × 10 boxes',
    0,
    10,
    4,
    1,
    (d) => {
      const a = 100 - 10 * d;
      return [
        'IoU = ' +
          a +
          ' / ' +
          (200 - a) +
          ' = ' +
          round(a / (200 - a)) +
          '. ' +
          (a / (200 - a) > 0.5 ? 'Suppress' : 'Keep') +
          ' the lower-scoring same-class box at NMS threshold 0.5.',
        { Intersection: a, Union: 200 - a },
        200,
      ];
    },
  ],
  cv08: [
    'Second exponential weight · first stays at 1',
    1,
    9,
    3,
    1,
    (w) => [
      'Weighted value = (2 + ' +
        w +
        ' × 10) / ' +
        (1 + w) +
        ' = ' +
        round((2 + 10 * w) / (1 + w)) +
        '. A larger weight pulls the result toward 10.',
      { 'Token 1': 100 / (1 + w), 'Token 2': (100 * w) / (1 + w) },
      100,
      '%',
    ],
  ],
  cv09: [
    'Shared pixels · mask sizes 50 and 40',
    0,
    40,
    30,
    1,
    (a) => [
      'Union = 90 − ' +
        a +
        ' = ' +
        (90 - a) +
        '. Dice counts the intersection twice in its numerator and uses the sum of mask sizes below.',
      { IoU: (100 * a) / (90 - a), Dice: (200 * a) / 90 },
      100,
      '%',
    ],
  ],
};

// Small spatial examples use the same input as their numeric readout.
function diagram(id, x) {
  const box = (a, b, w, h, fill = 'var(--accent)') =>
    `<rect x="${a}" y="${b}" width="${w}" height="${h}" fill="${fill}" fill-opacity=".17" stroke="${fill}" stroke-width="1.5"/>`;
  const dot = (a, b) => `<circle cx="${a}" cy="${b}" r="5" fill="var(--accent)" stroke="var(--panel)"/>`;
  const text = (a, b, s) =>
    `<text x="${a}" y="${b}" fill="currentColor" text-anchor="middle" font-size="12">${s}</text>`;
  const line = (a, b, c, d) => `<path d="M${a} ${b} L${c} ${d}" stroke="currentColor" opacity=".5"/>`;
  let svg = '';
  if (id === 'cv07') {
    svg =
      box(80, 10, 80, 80) +
      box(80 + 8 * x, 10, 80, 80, '#db8143') +
      text(160, 109, 'Darker overlap = intersection');
  } else if (id === 'ml07') {
    svg =
      line(25, 57, 295, 57) +
      [0, 2, x, 9]
        .map((n, i) => dot(25 + n * 30, 57) + text(25 + n * 30, i === 2 ? 37 : 80, n + ' km'))
        .join('');
  } else if (id === 'ml02') {
    const w = 1 + 5 * x;
    svg =
      '<path d="M20 10 Q160 170 300 10" fill="none" stroke="currentColor" stroke-width="2"/>' +
      line(20, 90, 300, 90) +
      dot(20 + 70 * w, 90 - 20 * (w - 2) ** 2) +
      text(160, 107, 'Minimum at w = 2') +
      text(160, 15, 'Loss J(w)');
  } else if (id === 'ml05') {
    const pos = 160 + x * 64;
    svg =
      box(96, 8, 128, 76) +
      line(160, 8, 160, 84) +
      dot(pos, 47) +
      text(160, 106, '0') +
      text(96, 106, '−1') +
      text(224, 106, '+1') +
      text(48, 27, 'Negative') +
      text(272, 27, 'Positive');
  } else if (id === 'cv01') {
    svg =
      [10, 10, x, 7.5 + x / 4]
        .map((v, i) => {
          const a = i === 3 ? 239 : 25 + i * 54;
          return (
            `<rect x="${a}" y="22" width="50" height="50" rx="4" stroke="var(--line)" fill="rgb(${v},${v},${v})"/>` +
            text(a + 25, 94, v)
          );
        })
        .join('') + text(210, 52, '→');
  } else if (id === 'cv02') {
    svg = [12, 6, 5, 8]
      .map((v, i) => {
        const a = i === 3 ? 245 : 22 + i * 52;
        const keep = i === 3 ? x <= 8 : x <= 12;
        return (
          box(a, 20, 52, 48, keep ? 'var(--accent)' : 'var(--soft)') +
          text(a + 26, 48, v) +
          text(a + 26, 88, keep ? 'Keep' : 'Drop')
        );
      })
      .join('');
  } else if (id === 'cv05') {
    for (let i = 0; i < 3; i++) {
      const n = 2 ** i;
      for (let j = 0; j < n * n; j++)
        svg += box(18 + i * 103 + ((j % n) * 76) / n, 7 + (Math.floor(j / n) * 76) / n, 76 / n, 76 / n);
      svg += text(56 + i * 103, 104, n * n * x + ' bins');
    }
  }
  return svg ? '<svg class="diagram" aria-hidden="true" viewBox="0 0 320 116">' + svg + '</svg>' : '';
}

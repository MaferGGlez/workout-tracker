// The pose guide: the cat in every pose of the Ashtanga primary series. Original artwork, drawn from joints.
(function (root) {
  'use strict';
  const INK = '#15120f';
  const FAR = '#6d6a4d'; // the arm and leg on the far side
  const TOP = '#f6a88f';
  const FLOOR = 141;

  // ---------- drawing ----------
  // A pose is a few points; the floor is at y = 141 and side views face right.
  //   s shoulder, p hip, m a point the back curves through, h head [x, y, turn]
  //   a, b near and far arm; l, r near and far leg
  //   arm  [handX, handY, bend] or [elbowX, elbowY, handX, handY]
  //   leg  [ankleX, ankleY, toes, bend] or [kneeX, kneeY, ankleX, ankleY, toes]   (toes: degrees, 0 right, 90 down)
  //   front: seen from the front, so no limb is further away. S, P: the other shoulder and hip.
  function joint(from, to, half, bend) {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const d = Math.hypot(dx, dy) || 1;
    const out = bend ? Math.sqrt(Math.max(0, half * half - (d * d) / 4)) * bend : 0; // no bend given means straight
    return [(from[0] + to[0]) / 2 - (dy / d) * out, (from[1] + to[1]) / 2 + (dx / d) * out];
  }
  const armPoints = (from, a) => (a.length === 4 ? [from, [a[0], a[1]], [a[2], a[3]]] : [from, joint(from, a, 23, a[2]), [a[0], a[1]]]);
  function legPoints(from, l) {
    const [knee, ankle, toes] = l.length === 5 ? [[l[0], l[1]], [l[2], l[3]], l[4]] : [joint(from, l, 34, l[3]), [l[0], l[1]], l[2]];
    const t = (toes * Math.PI) / 180;
    return [from, knee, ankle, [ankle[0] + 10 * Math.cos(t), ankle[1] + 10 * Math.sin(t)]];
  }
  const n = (v) => Math.round(v * 10) / 10;
  const path = (pts) => pts.map((q, i) => `${i ? 'L' : 'M'}${n(q[0])} ${n(q[1])}`).join('');
  const line = (d, w, colour) => `<path d="${d}" stroke="${colour}" stroke-width="${w}"/>`;
  // Every limb gets a rim in the background colour, so crossed limbs stay readable.
  const limb = (pts, w, colour) => `<path class="rim" d="${path(pts)}" stroke-width="${w + 5}"/>${line(path(pts), w, colour)}`;

  const eye = (x) => `<path d="M${x - 15} 90Q${x} 104 ${x + 15} 90" fill="none" stroke="#fff8e6" stroke-width="8" stroke-linecap="round"/>`;
  const HEAD = `<path class="rim" d="M36 94C34 70 36 42 41 21C43 11 51 9 58 16L82 38C94 35 106 35 118 38L142 16C149 9 157 11 159 21C164 42 166 70 164 94C162 126 136 142 100 142C64 142 38 126 36 94Z" stroke-width="18"/><path d="M36 94C34 70 36 42 41 21C43 11 51 9 58 16L82 38C94 35 106 35 118 38L142 16C149 9 157 11 159 21C164 42 166 70 164 94C162 126 136 142 100 142C64 142 38 126 36 94Z" fill="${INK}"/>
    <path d="M37 60Q100 38 163 60L164.500 80Q100 58 35.500 80Z" fill="${TOP}"/>${eye(70)}${eye(130)}<ellipse cx="100" cy="112" rx="7" ry="5" fill="#f2a0bd"/>`;

  function draw(id) {
    const q = ART[id];
    const { s, p } = q;
    const S = q.S || s;
    const P = q.P || p;
    const c = [(s[0] + S[0]) / 2, (s[1] + S[1]) / 2];
    const from = q.m || [(p[0] + P[0]) / 2, (p[1] + P[1]) / 2];
    const d = Math.hypot(c[0] - from[0], c[1] - from[1]) || 1;
    const h = q.h || [c[0] + ((c[0] - from[0]) / d) * 23, c[1] + ((c[1] - from[1]) / d) * 23];
    const turn = h[2] == null ? (Math.atan2(h[0] - c[0], c[1] - h[1]) * 180) / Math.PI : h[2];
    const far = q.front ? INK : FAR;
    const arm = (at, a, colour) => (a ? limb(armPoints(at, a), 8.5, colour) : '');
    const leg = (at, l, colour) => (l ? limb(legPoints(at, l), 12, colour) : '');
    const hip = [(p[0] + P[0]) / 2, (p[1] + P[1]) / 2];
    const back = q.m ? `M${hip.map(n).join(' ')}Q${n(2 * q.m[0] - (hip[0] + c[0]) / 2)} ${n(2 * q.m[1] - (hip[1] + c[1]) / 2)} ${c.map(n).join(' ')}` : path([hip, c]);
    const parts = {
      b: arm(S, q.b, far), r: leg(P, q.r, far), l: leg(p, q.l, INK), a: arm(s, q.a, INK),
      t: `<path class="rim" d="${back}" stroke-width="27"/>${line(back, 22, INK)}${line(back, 16, TOP)}`,
      h: `<g transform="translate(${n(h[0])} ${n(h[1])}) rotate(${n(turn)}) scale(.235) translate(-100 -84)">${HEAD}</g>`,
    };
    const pts = [c, hip, ...(q.m ? [q.m] : []), [h[0] - 17, h[1] - 17], [h[0] + 17, h[1] + 17], ...(q.a ? armPoints(s, q.a) : []), ...(q.b ? armPoints(S, q.b) : []), ...(q.l ? legPoints(p, q.l) : []), ...(q.r ? legPoints(P, q.r) : [])];
    if (q.wall) pts.push([q.wall - 4, 60]);
    const xs = pts.map((t) => t[0]);
    const top = Math.min(...pts.map((t) => t[1])) - 12;
    const w = Math.max(132, Math.max(...xs) - Math.min(...xs) + 26);
    const x = (Math.max(...xs) + Math.min(...xs)) / 2 - w / 2;
    const y = Math.min(top, 58);
    const holder = document.createElement('div');
    holder.innerHTML = `<svg class="pose" xmlns="http://www.w3.org/2000/svg" viewBox="${n(x)} ${n(y)} ${n(w)} ${n(FLOOR + 7 - y)}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M${n(x + 6)} ${FLOOR + 4}H${n(x + w - 6)}" stroke="${INK}" stroke-width="1.500" opacity=".35"/>${q.wall ? `<path d="M${q.wall} ${n(y + 4)}V${FLOOR + 4}" stroke="${INK}" stroke-width="1.500" opacity=".35"/>` : ''}${[...(q.order || 'brltha')].map((k) => parts[k]).join('')}</svg>`;
    return holder.firstChild;
  }

  const stand = [100, 137, 0];
  const lotus = { l: [134, 131, 90, 128, 170], r: [66, 131, 110, 128, 10] };
  const ART = {
    // Skating, turning left: the near leg and arm are the right ones. Mirrored for turning right.
    skateLand: { s: [92, 60], p: [84, 98], h: [98, 37, 6], a: [126, 82], b: [56, 74], l: [90, 137, 0, -1], r: [28, 116, 160], order: 'brtlha' },
    skateLand2: { s: [94, 66], p: [80, 100], h: [100, 43, 4], a: [128, 78], b: [124, 74], l: [90, 137, 0, -1], r: [86, 137, 0, -1], order: 'brltha' },
    skatePrep: { front: 1, s: [92, 58], S: [108, 58], p: [96, 97], P: [104, 97], h: [100, 34, 0], a: [52, 66], b: [120, 78, 96, 74], l: [82, 116, 92, 137, 150], r: [118, 116, 108, 137, 30], order: 'rltabh' },
    skateAir: { front: 1, s: [92, 46], S: [108, 46], p: [97, 84], P: [103, 84], h: [100, 22, 0], a: [76, 64, 92, 62], b: [118, 68, 90, 70], l: [96, 124, 95], r: [104, 104, 92, 122, 100], order: 'lrtabh' },
    skateStep: { s: [100, 50], p: [94, 88], h: [106, 27, 6], a: [140, 40], b: [134, 34], l: [122, 78, 124, 108, 20], r: [90, 137, 0, 0], order: 'brtlha' },
    // Dance turns, turning right and standing on the left leg. Mirrored for turning left.
    turnPlie: { front: 1, s: [92, 48], S: [108, 48], p: [97, 90], P: [103, 90], h: [100, 24, 0], a: [72, 62, 84, 82], b: [128, 62, 116, 82], l: [68, 112, 92, 134, 165], r: [132, 112, 108, 134, 15], order: 'rltabh' },
    turnRise: { front: 1, s: [92, 21], S: [108, 21], p: [97, 63], P: [103, 63], h: [100, -3, 0], a: [72, 34, 91, 48], b: [128, 34, 109, 48], l: [96, 128, 95], r: [104, 128, 85], order: 'rltabh' },
    turnStep: { front: 1, s: [92, 21], S: [108, 21], p: [97, 63], P: [103, 63], h: [100, -3, 0], a: [72, 34, 91, 48], b: [128, 34, 109, 48], l: [86, 128, 95], r: [114, 128, 85], order: 'rltabh' },
    turnPasse: { front: 1, s: [92, 21], S: [108, 21], p: [97, 63], P: [103, 63], h: [100, -3, 0], a: [72, 34, 91, 48], b: [128, 34, 109, 48], l: [67, 80, 95, 96, 50], r: [103, 128, 88], order: 'rltabh' },
    turnPrep: { front: 1, s: [92, 52], S: [108, 52], p: [96, 93], P: [104, 93], h: [100, 28, 0], a: [72, 64, 94, 72], b: [152, 58], l: [76, 118, 78, 134, 130], r: [118, 114, 110, 137, 40], order: 'lrtabh' },
    turnSpot: { s: [100, 30], p: [100, 72], h: [100, 6, 0], a: [116, 48, 136, 40], b: [114, 44, 134, 36], l: [106, 137, 0], r: [92, 137, 0], order: 'brltha' },
    // Flexibility tricks, standing on the right leg. Mirrored for the left.
    trickBalance: { s: [100, 30], p: [100, 72], a: [84, 52, 98, 66], b: [118, 48, 104, 64], l: stand, r: [130, 62, 126, 95, 40], order: 'brltha' },
    trickFront: { s: [97, 30], p: [100, 73], h: [96, 7, -3], a: [82, 52, 98, 66], l: stand, r: [165, 60, -45], order: 'rltha' },
    trickArab: { s: [112, 37], p: [99, 77], h: [121, 15, 10], a: [154, 58], b: [152, 54], l: [99, 137, 0], r: [37, 78, 175], order: 'brltha' },
    trickHeel: { s: [96, 31], p: [100, 73], h: [92, 8, -5], a: [58, 14], b: [118, 36, 135, 22], l: stand, r: [133, 15, -65], order: 'brltha' },
    trickChest: { s: [136, 118], p: [98, 132], m: [118, 130], h: [155, 104, 28], a: [120, 104, 140, 98], l: [32, 134, 180], r: [30, 134, 180], order: 'rltha' },
    trickSplit: { s: [125, 104], p: [100, 72], h: [124, 121, 176], a: [118, 138], b: [128, 138], l: stand, r: [82, 8, -100], order: 'brltha' },
    trickScale: { s: [137, 62], p: [98, 75], h: [158, 50, 28], a: [176, 38], b: [112, 26], l: [98, 137, 0], r: [40, 45, 208], order: 'brltha' },
    trickLunge: { s: [94, 66], p: [96, 107], m: [101, 87], h: [98, 43, -4], a: [76, 78, 60, 94], b: [128, 100], l: [66, 128, 58, 98, -80], r: [128, 108, 128, 137, 0], order: 'brltah' },
    trickScorpion: { s: [114, 40], p: [98, 78], m: [111, 60], h: [128, 21, 14], a: [106, 16, 86, 22], b: [102, 14, 84, 20], l: [98, 137, 0], r: [66, 64, 82, 32, -40], order: 'brltha' },
    trickNeedle: { s: [117, 44], p: [98, 80], m: [112, 65], h: [132, 27, 18], a: [112, 20, 91, 12], b: [108, 17, 88, 8], l: [98, 137, 0], r: [82, 15, -95], order: 'brltha' },
    // Handstands. wall: where the wall is.
    handWrist: { s: [124, 97], p: [82, 98], h: [146, 88, 20], a: [122, 138], b: [127, 138], l: [82, 132, 50, 137, 180], r: [86, 132, 54, 137, 180] },
    handPlank: { s: [142, 97], p: [101, 108], h: [164, 90, 40], a: [140, 138], b: [145, 138], l: [36, 131, 80], r: [33, 131, 80] },
    handHollow: { s: [68, 124], p: [108, 132], h: [50, 110, -50], a: [26, 104], b: [28, 100], l: [173, 116, -35], r: [174, 112, -35], order: 'brlhta' },
    handCrow: { s: [114, 97], p: [80, 88], h: [136, 90, 40], a: [100, 114, 114, 138], b: [104, 116, 119, 138], l: [106, 109, 74, 118, 160], r: [110, 106, 78, 113, 160], order: 'brtalh' },
    handLow: { wall: 34, s: [120, 94], p: [102, 56], h: [140, 111, 162], a: [122, 138], b: [127, 138], l: [44, 86, 150], r: [44, 82, 150], order: 'brltah' },
    handWall: { wall: 80, s: [102, 93], p: [99, 51], h: [121, 110, 164], a: [104, 138], b: [108, 138], l: [91, -15, -115], r: [93, -15, -115], order: 'brltah' },
    handPull: { wall: 80, s: [102, 93], p: [100, 51], h: [121, 110, 164], a: [104, 138], b: [108, 138], l: [100, -16, -90], r: [90, -14, -115], order: 'brltah' },
    handCart: { front: 1, s: [92, 93], S: [108, 93], p: [97, 52], P: [103, 52], h: [100, 116, 180], a: [70, 134], b: [130, 134], l: [44, 11, -140], r: [156, 11, -40], order: 'rltabh' },
    handKick: { s: [122, 95], p: [102, 58], h: [143, 111, 160], a: [126, 138], b: [131, 138], l: [72, 76, 52, 100, 150], r: [82, -6, -105], order: 'brltah' },
    handFree: { s: [100, 93], p: [100, 51], h: [119, 110, 164], a: [101, 138], b: [105, 138], l: [100, -16, -90], r: [103, -16, -90], order: 'brltah' },
    samasthiti: { s: [100, 30], p: [100, 72], a: [104, 76], b: [97, 76], l: stand, r: [97, 137, 0] },
    armsUp: { s: [102, 30], p: [100, 72], h: [93, 8, -6], a: [116, -14], b: [111, -15], l: stand, r: [97, 137, 0], order: 'brltha' },
    foldA: { s: [125, 105], p: [100, 72], h: [124, 122, 176], a: [118, 138], b: [122, 138], l: stand, r: [97, 137, 0], order: 'brlath' },
    foldB: { s: [137, 92], p: [101, 72], h: [158, 82, 55], a: [132, 137], b: [137, 137], l: stand, r: [97, 137, 0] },
    chaturanga: { s: [150, 116], p: [107, 121], a: [128, 114, 131, 138], b: [132, 116, 136, 138], l: [40, 132, 80], r: [36, 132, 80] },
    upDog: { s: [122, 90], p: [92, 123], m: [111, 114], h: [122, 66, -8], a: [126, 138], b: [131, 137], l: [26, 134, 175], r: [30, 132, 175] },
    downDog: { s: [126, 103], p: [96, 73], h: [128, 124, 160], a: [159, 138], b: [164, 137], l: [68, 136, 8], r: [63, 136, 8], order: 'brltah' },
    chair: { s: [97, 53], p: [78, 92], h: [95, 30, -4], a: [126, 16], b: [122, 13], l: [100, 137, 0, -1], r: [96, 137, 0, -1], order: 'brltha' },
    warrior1: { s: [92, 50], p: [92, 93], h: [84, 28, -8], a: [105, 5], b: [101, 4], l: [128, 137, 0, -1], r: [39, 135, 25], order: 'brltha' },
    toes: { s: [125, 104], p: [100, 72], h: [122, 120, 178], a: [145, 121, 114, 137], b: [142, 118, 116, 137], l: stand, r: [97, 137, 0] },
    underFeet: { s: [122, 105], p: [100, 72], h: [118, 121, 184], a: [142, 126, 108, 141], b: [138, 122, 106, 141], l: stand, r: [97, 137, 0], order: 'brlath' },
    triangle: { front: 1, s: [140, 78], p: [100, 92], h: [161, 69, 72], a: [147, 124], b: [140, 31], l: [150, 137, 0], r: [50, 137, 150] },
    triangleTwist: { front: 1, s: [140, 84], p: [100, 92], h: [161, 78, 80], a: [162, 124, 163, 138], b: [134, 37], l: [146, 137, 0], r: [48, 137, 130], order: 'bralth' },
    sideAngle: { front: 1, s: [142, 89], p: [105, 108], h: [165, 91, 82], a: [152, 138], b: [180, 60], l: [146, 137, 0, -1], r: [40, 136, 150], order: 'rltbha' },
    sideAngleTwist: { front: 1, s: [140, 92], p: [103, 108], h: [164, 93, 86], a: [168, 116, 164, 139], b: [178, 62], l: [146, 137, 0, -1], r: [40, 136, 130], order: 'ratblh' },
    wideA: { front: 1, s: [89, 112], S: [111, 112], p: [97, 92], P: [103, 92], h: [100, 126, 180], a: [74, 122, 82, 139], b: [126, 122, 118, 139], l: [48, 137, 150], r: [152, 137, 30], order: 'rltbah' },
    wideB: { front: 1, s: [89, 112], S: [111, 112], p: [97, 92], P: [103, 92], h: [100, 126, 180], a: [68, 110, 88, 94], b: [132, 110, 112, 94], l: [48, 137, 150], r: [152, 137, 30], order: 'rltbah' },
    wideC: { s: [114, 109], p: [96, 71], h: [109, 126, 176], a: [154, 126], b: [156, 122], l: [84, 137, 0], r: [110, 137, 0] },
    wideD: { front: 1, s: [89, 112], S: [111, 112], p: [97, 92], P: [103, 92], h: [100, 126, 180], a: [66, 118, 51, 135], b: [134, 118, 149, 135], l: [48, 137, 150], r: [152, 137, 30], order: 'rltbah' },
    pyramid: { s: [125, 105], p: [96, 76], h: [130, 124, 160], a: [121, 84, 105, 82], l: [124, 137, 0], r: [66, 136, 20], order: 'rltah' },
    bigToeStand: { s: [97, 30], p: [100, 73], a: [149, 26], b: [78, 50, 93, 64], l: [150, 30, -60], r: [100, 137, 0], order: 'brltah' },
    halfLotusFold: { s: [125, 105], p: [100, 72], h: [123, 121, 176], a: [136, 138], l: [92, 108, 112, 88, -20], r: [100, 137, 0], order: 'rtlah' },
    warrior2: { front: 1, s: [93, 62], S: [107, 62], p: [101, 105], h: [100, 38, 0], a: [46, 62], b: [154, 62], l: [148, 137, 0, -1], r: [37, 136, 150] },
    staff: { s: [70, 87], p: [70, 129], a: [64, 134, 1], b: [76, 134, 1], l: [138, 132, -80], r: [140, 130, -80] },
    seatedFold: { s: [109, 113], p: [70, 128], h: [129, 114, 90], a: [147, 126, 1], b: [148, 122, 1], l: [138, 133, -80], r: [140, 131, -80] },
    reversePlank: { s: [57, 98], p: [97, 112], h: [36, 97, -105], a: [54, 138], b: [59, 138], l: [161, 136, 25], r: [164, 135, 25] },
    halfLotusSeat: { s: [108, 111], p: [70, 128], h: [128, 112, 90], a: [147, 126, 1], b: [90, 90, 84, 108], l: [104, 137, 84, 124, -20], r: [139, 132, -80], order: 'brtlha' },
    heroSeat: { s: [109, 112], p: [70, 128], h: [129, 113, 90], a: [147, 126, 1], b: [148, 122, 1], l: [104, 134, 64, 137, 180], r: [139, 132, -80] },
    headKneeA: { s: [109, 112], p: [70, 128], h: [129, 113, 90], a: [147, 126, 1], b: [148, 122, 1], l: [82, 139, 104, 129, -20], r: [139, 132, -80], order: 'brtlha' },
    headKneeB: { s: [112, 109], p: [74, 122], h: [132, 111, 95], a: [148, 126, 1], b: [149, 122, 1], l: [104, 138, 76, 136, 10], r: [139, 132, -80], order: 'brtlha' },
    headKneeC: { s: [109, 110], p: [70, 128], h: [129, 111, 90], a: [147, 126, 1], b: [148, 122, 1], l: [86, 139, 106, 125, 95], r: [139, 132, -80], order: 'brtlha' },
    sageA: { s: [99, 105], p: [68, 128], h: [120, 106, 80], a: [113, 122, 82, 118], l: [92, 95, 93, 136, 0], r: [139, 132, -80], order: 'rtlha' },
    sageB: { s: [99, 105], p: [68, 128], h: [120, 106, 80], a: [113, 122, 82, 118], l: [92, 95, 93, 136, 0], r: [118, 136, 88, 130, 180], order: 'rtlha' },
    sageC: { s: [68, 86], p: [68, 128], h: [64, 63, -8], a: [104, 104, 82, 118], b: [46, 104, 58, 122], l: [90, 93, 93, 136, 0], r: [139, 132, -80], order: 'brtlah' },
    sageD: { s: [68, 86], p: [68, 128], h: [64, 63, -8], a: [104, 104, 82, 118], b: [46, 104, 58, 122], l: [90, 93, 93, 136, 0], r: [118, 136, 88, 130, 180], order: 'brtlah' },
    boat: { s: [64, 97], p: [92, 129], a: [109, 103], b: [111, 100], l: [144, 86, -40], r: [147, 88, -40] },
    armPressure: { s: [112, 104], p: [78, 114], h: [134, 101, 75], a: [101, 138, -1], b: [106, 138, -1], l: [106, 86, 137, 125, 10], r: [112, 90, 140, 122, 170], order: 'brtalh' },
    turtle: { s: [108, 128], p: [68, 123], h: [130, 126, 96], a: [88, 138, 62, 138], b: [88, 137, 60, 137], l: [104, 108, 140, 134, -50], r: [108, 106, 144, 132, -50], order: 'brtahl' },
    turtleSleep: { s: [108, 126], p: [68, 122], h: [129, 130, 105], a: [90, 138, 76, 112], l: [98, 98, 134, 110, 20], r: [102, 102, 136, 112, 160], order: 'rtahl' },
    embryo: { front: 1, s: [91, 96], S: [109, 96], p: [97, 126], P: [103, 126], h: [100, 74, 0], l: [132, 112, 92, 120, 170], r: [68, 112, 108, 120, 10], a: [76, 112, 87, 86], b: [124, 112, 113, 86], order: 'trlhab' },
    rooster: { front: 1, s: [91, 64], S: [109, 64], p: [97, 100], P: [103, 100], h: [100, 41, 0], l: [131, 106, 86, 113, 170], r: [69, 106, 112, 115, 10], a: [82, 102, 86, 138], b: [118, 102, 114, 138], order: 'trlabh' },
    boundA: { s: [108, 107], p: [72, 128], h: [129, 104, 78], a: [116, 131, 1], b: [118, 130, 1], l: [92, 139, 112, 134, 0], r: [98, 124, 114, 133, 0], order: 'brtlah' },
    boundB: { s: [104, 113], p: [70, 127], m: [82, 107], h: [116, 125, 140], a: [116, 136, 1], l: [90, 139, 112, 135, 0], r: [98, 124, 114, 134, 0], order: 'rtlah' },
    wideSeatA: { front: 1, s: [87, 122], S: [113, 122], p: [94, 112], P: [106, 112], h: [100, 128, 180], a: [44, 133], b: [156, 133], l: [32, 136, -110], r: [168, 136, -70], order: 'rltabh' },
    wideSeatB: { front: 1, s: [90, 90], S: [110, 90], p: [95, 130], P: [105, 130], h: [100, 66, 0], a: [48, 86], b: [152, 86], l: [46, 84, -120], r: [154, 84, -60], order: 'rltabh' },
    wideShoulder: { s: [88, 132], p: [100, 92], h: [66, 129, -80], a: [36, 135], b: [50, 138], l: [30, 130, 120], r: [48, 133, 120], order: 'brltah' },
    recliningToe: { s: [66, 131], p: [108, 131], h: [44, 127, -80], a: [74, 80], b: [94, 137], l: [77, 71, -130], r: [175, 134, -70], order: 'brtlah' },
    bothToes: { s: [76, 92], p: [96, 131], h: [68, 70, -14], a: [128, 72], b: [130, 74], l: [128, 71, -50], r: [131, 73, -50] },
    upFold: { s: [86, 90], p: [92, 131], h: [82, 67, -6], a: [108, 92, 125, 74], b: [104, 88, 128, 76], l: [126, 73, -62], r: [130, 75, -62], order: 'brltha' },
    headBridge: { s: [66, 114], p: [106, 110], m: [86, 100], h: [50, 124, -145], a: [84, 96, 72, 104], l: [168, 137, 20], r: [170, 135, 20], order: 'rlhta' },
    wheel: { s: [78, 95], p: [119, 86], m: [98, 74], h: [82, 118, 176], a: [58, 138], b: [63, 138], l: [142, 137, 0, -1], r: [146, 137, 0, -1], order: 'brlath' },
    shoulderStand: { s: [84, 132], p: [90, 90], h: [61, 128, -82], a: [112, 137, 101, 108], b: [108, 136, 100, 106], l: [92, 22, -90], r: [95, 22, -90], order: 'brlhta' },
    plow: { s: [88, 132], p: [94, 91], h: [67, 130, -82], a: [134, 138], b: [136, 137], l: [30, 126, 115], r: [33, 128, 115], order: 'brltah' },
    earPress: { s: [88, 132], p: [92, 93], h: [66, 128, -82], a: [134, 138], b: [136, 137], l: [60, 104, 40, 136, 180], r: [56, 106, 36, 136, 180], order: 'brhtla' },
    lotusUp: { s: [86, 132], p: [92, 92], h: [63, 128, -82], a: [58, 86], b: [126, 90], l: [58, 82, 96, 74, 20], r: [126, 86, 90, 76, 170], order: 'brhtla' },
    embryoUp: { s: [90, 132], p: [94, 96], h: [67, 128, -82], a: [54, 122, 74, 96], b: [120, 116, 96, 88], l: [58, 104, 88, 90, 20], r: [62, 98, 92, 88, 20], order: 'brhtla' },
    fish: { s: [78, 118], p: [118, 129], m: [98, 108], h: [61, 125, -130], a: [128, 120], l: [152, 137, 124, 126, -20], r: [148, 127, 122, 130, 0], order: 'rhtla' },
    legsLifted: { s: [78, 118], p: [116, 129], m: [97, 108], h: [61, 125, -130], a: [122, 103], b: [124, 101], l: [178, 99, -28], r: [180, 101, -28], order: 'brhtla' },
    headStand: { s: [100, 105], p: [100, 62], h: [100, 126, 180], a: [126, 134, 100, 140], b: [74, 134, 100, 140], l: [100, -5, -90], r: [97, -5, -90], order: 'rltbah' },
    child: { s: [109, 121], p: [70, 117], m: [91, 107], h: [128, 128, 118], a: [154, 137], b: [156, 136], l: [104, 134, 64, 137, 180], r: [106, 132, 66, 136, 180] },
    yogaSeal: { s: [107, 116], p: [72, 128], m: [86, 108], h: [124, 127, 125], a: [84, 96, 74, 114], l: [106, 138, 82, 130, 180], r: [102, 128, 90, 130, 0], order: 'rtlah' },
    lotusSeat: { front: 1, s: [90, 84], S: [110, 84], p: [96, 126], P: [104, 126], h: [100, 60, 0], ...lotus, a: [66, 125], b: [134, 125], order: 'trlabh' },
    lifted: { front: 1, s: [90, 86], S: [110, 86], p: [97, 114], P: [103, 114], h: [100, 63, 0], l: [131, 116, 86, 122, 170], r: [69, 116, 112, 124, 10], a: [76, 138], b: [124, 138], order: 'trlabh' },
    rest: { s: [66, 132], p: [108, 132], h: [43, 128, -85], a: [108, 139, 1], l: [175, 136, -45], r: [174, 134, -70], order: 'rlhta' },
  };

  // ---------- words ----------
  // name: [drawing, English name, how to do it]
  const INFO = {
    'Surya Namaskara A': ['armsUp', 'Sun salutation A', 'One movement for each breath. Stay five breaths in downward dog.'],
    'Surya Namaskara B': ['chair', 'Sun salutation B', 'Like A, with chair pose at both ends and warrior I on each side.'],
    Padangusthasana: ['toes', 'Big toe pose', 'Hold your big toes with two fingers. Elbows out, head towards the shins.'],
    Padahastasana: ['underFeet', 'Hand under foot pose', 'Slide your hands under your feet, palms up, toes to wrists.'],
    'Utthita Trikonasana': ['triangle', 'Extended triangle', 'Legs straight. Reach to the front foot, open the chest and look up.'],
    'Parivrtta Trikonasana': ['triangleTwist', 'Revolved triangle', 'Turn towards the front leg. Opposite hand outside the front foot, other arm up.'],
    'Utthita Parsvakonasana': ['sideAngle', 'Extended side angle', 'Front knee bent. Hand down outside the foot, top arm long over your ear.'],
    'Parivrtta Parsvakonasana': ['sideAngleTwist', 'Revolved side angle', 'Front knee bent. Hook the opposite arm outside the knee and look up.'],
    'Prasarita Padottanasana A': ['wideA', 'Wide leg forward fold A', 'Hands on the floor between your feet, crown of the head down.'],
    'Prasarita Padottanasana B': ['wideB', 'Wide leg forward fold B', 'Hands on your waist the whole time.'],
    'Prasarita Padottanasana C': ['wideC', 'Wide leg forward fold C', 'Clasp your hands behind your back and let them fall overhead.'],
    'Prasarita Padottanasana D': ['wideD', 'Wide leg forward fold D', 'Hold your big toes, elbows bent out to the sides.'],
    Parsvottanasana: ['pyramid', 'Intense side stretch', 'Prayer hands behind your back. Fold over a straight front leg.'],
    'Utthita Hasta Padangusthasana': ['bigToeStand', 'Standing hand to big toe', 'Hold the big toe and lift the leg to the front, then open it to the side.'],
    'Ardha Baddha Padmottanasana': ['halfLotusFold', 'Half lotus standing fold', 'Foot high on the opposite thigh. Bind it from behind, then fold.'],
    Utkatasana: ['chair', 'Chair pose', 'Sit back with your knees together, arms up, eyes on your thumbs.'],
    'Virabhadrasana I': ['warrior1', 'Warrior I', 'Front knee bent, back heel down, palms together overhead.'],
    'Virabhadrasana II': ['warrior2', 'Warrior II', 'Open to the side, arms wide, eyes over the front hand. This one starts on the left.'],
    Dandasana: ['staff', 'Staff pose', 'Sit tall, legs straight, hands pressing beside your hips.'],
    Paschimottanasana: ['seatedFold', 'Seated forward fold', 'Long spine first, then fold over straight legs and hold your feet.'],
    Purvottanasana: ['reversePlank', 'Upward plank', 'Hands behind you, fingers towards your feet. Lift the hips and press the toes down.'],
    'Ardha Baddha Padma Paschimottanasana': ['halfLotusSeat', 'Half lotus seated fold', 'Foot in half lotus. Bind it from behind and fold over the straight leg.'],
    'Triang Mukha Eka Pada Paschimottanasana': ['heroSeat', 'Three-limbed forward fold', 'One leg folded back beside your hip. Fold over the straight one.'],
    'Janu Sirsasana A': ['headKneeA', 'Head to knee A', 'Sole of the foot against the inner thigh, knee out to the side.'],
    'Janu Sirsasana B': ['headKneeB', 'Head to knee B', 'Lift up and sit on your heel, then fold.'],
    'Janu Sirsasana C': ['headKneeC', 'Head to knee C', 'Toes down and heel up, foot upright by the thigh. Go gently on the knee.'],
    'Marichyasana A': ['sageA', 'Sage Marichi A', 'One knee up, the other leg straight. Wrap the arm around the shin, bind and fold.'],
    'Marichyasana B': ['sageB', 'Sage Marichi B', 'One knee up, the other leg in half lotus. Wrap, bind and fold.'],
    'Marichyasana C': ['sageC', 'Sage Marichi C', 'One knee up, the other leg straight. Twist towards the bent knee and bind.'],
    'Marichyasana D': ['sageD', 'Sage Marichi D', 'One knee up, the other leg in half lotus. Twist towards the raised knee and bind.'],
    Navasana: ['boat', 'Boat pose', 'Legs and chest lifted, arms level with the floor. Five times, lifting up in between.'],
    Bhujapidasana: ['armPressure', 'Shoulder pressing pose', 'Legs around your upper arms, ankles crossed, chin or crown towards the floor.'],
    Kurmasana: ['turtle', 'Turtle pose', 'Arms under your legs and out to the sides, chest down, legs straight.'],
    'Supta Kurmasana': ['turtleSleep', 'Sleeping turtle', 'Hands bound behind your back, ankles crossed behind your head.'],
    'Garbha Pindasana': ['embryo', 'Embryo in the womb', 'In lotus, thread your arms through and hold your face. Roll nine times in a circle.'],
    Kukkutasana: ['rooster', 'Rooster pose', 'Arms still through the lotus. Press your hands down and lift.'],
    'Baddha Konasana A': ['boundA', 'Bound angle A', 'Soles together. Open them like a book and fold with a long back.'],
    'Baddha Konasana B': ['boundB', 'Bound angle B', 'Same feet, but round your back and bring your head to your feet.'],
    'Upavistha Konasana A': ['wideSeatA', 'Seated wide angle A', 'Legs wide. Hold the outside of your feet and lay your chest down.'],
    'Upavistha Konasana B': ['wideSeatB', 'Seated wide angle B', 'Hold your feet, lift the legs and balance, eyes up.'],
    'Supta Konasana': ['wideShoulder', 'Reclining angle', 'On your shoulders, legs wide overhead, holding your big toes.'],
    'Supta Padangusthasana': ['recliningToe', 'Reclining big toe pose', 'On your back, lift one leg and bring your head to the knee, then open it to the side.'],
    'Ubhaya Padangusthasana': ['bothToes', 'Both big toes pose', 'Hold both big toes and balance, arms and legs straight.'],
    'Urdhva Mukha Paschimottanasana': ['upFold', 'Upward facing forward fold', 'Hold your heels and balance, drawing chest and legs together.'],
    'Setu Bandhasana': ['headBridge', 'Bridge pose', 'Heels together, feet turned out, arms crossed. This loads the neck, so learn it with a teacher.'],
    'Urdhva Dhanurasana': ['wheel', 'Upward bow, or wheel', 'Press hands and feet down and lift. Three times.'],
    'Salamba Sarvangasana': ['shoulderStand', 'Supported shoulderstand', 'Hands on your back, legs straight up, weight on the shoulders.'],
    Halasana: ['plow', 'Plow pose', 'Toes to the floor behind your head, hands clasped the other way.'],
    Karnapidasana: ['earPress', 'Ear pressure pose', 'From plow, bend your knees down beside your ears.'],
    'Urdhva Padmasana': ['lotusUp', 'Upward lotus', 'Lotus legs in shoulderstand, a hand under each knee.'],
    Pindasana: ['embryoUp', 'Embryo pose', 'Fold the lotus to your chest and wrap your arms around it.'],
    Matsyasana: ['fish', 'Fish pose', 'Lotus legs down, chest lifted, crown of the head resting, holding your feet.'],
    'Uttana Padasana': ['legsLifted', 'Raised leg pose', 'Keep the arch. Lift straight legs and arms at the same angle.'],
    Sirsasana: ['headStand', 'Headstand', 'Forearms carry the weight, hands clasped behind the head, legs straight up.'],
    Balasana: ['child', "Child's pose", 'Rest. Forehead down, breath slow.'],
    'Yoga Mudra': ['yogaSeal', 'Yoga seal', 'In lotus, hold your feet from behind and fold forward.'],
    Padmasana: ['lotusSeat', 'Lotus pose', 'Sit tall, hands on your knees, long slow breaths.'],
    Utpluthih: ['lifted', 'Uprooting', 'In lotus, press your hands down and lift everything off the floor.'],
    Savasana: ['rest', 'Corpse pose', 'Lie back and let go of everything. You earned it.'],
  };

  const A = [['armsUp', 'Arms up', 'in'], ['foldA', 'Fold', 'out'], ['foldB', 'Look up', 'in'], ['chaturanga', 'Chaturanga', 'out'], ['upDog', 'Upward dog', 'in'], ['downDog', 'Downward dog', 'out, then stay 5 breaths'], ['foldB', 'Look up', 'in'], ['foldA', 'Fold', 'out'], ['armsUp', 'Arms up', 'in'], ['samasthiti', 'Samasthiti', 'out']];
  const FLOW = (last) => [['chaturanga', 'Chaturanga', 'out'], ['upDog', 'Upward dog', 'in'], ['downDog', 'Downward dog', last ? 'out, then stay 5 breaths' : 'out']];
  const B = [['chair', 'Chair', 'in'], ['foldA', 'Fold', 'out'], ['foldB', 'Look up', 'in'], ...FLOW(), ['warrior1', 'Warrior I, right', 'in'], ...FLOW(), ['warrior1', 'Warrior I, left', 'in'], ...FLOW(true), ['foldB', 'Look up', 'in'], ['foldA', 'Fold', 'out'], ['chair', 'Chair', 'in'], ['samasthiti', 'Samasthiti', 'out']];
  const FLOWS = { 'Surya Namaskara A': A, 'Surya Namaskara B': B };

  const names = Object.keys(INFO);
  const cut = (from, to) => names.slice(names.indexOf(from), names.indexOf(to) + 1);
  const SECTIONS = [['Sun salutations', cut('Surya Namaskara A', 'Surya Namaskara B')], ['Standing', cut('Padangusthasana', 'Virabhadrasana II')], ['Seated', cut('Dandasana', 'Setu Bandhasana')], ['Finishing', cut('Urdhva Dhanurasana', 'Savasana')]];

  // Everyday names people type for the same poses.
  const ALSO = { 'garbha pindasana rolls': 'Garbha Pindasana', trikonasana: 'Utthita Trikonasana', sarvangasana: 'Salamba Sarvangasana', shoulderstand: 'Salamba Sarvangasana', 'paschimottanasana a': 'Paschimottanasana', 'warrior 1': 'Virabhadrasana I', 'warrior 2': 'Virabhadrasana II', triangle: 'Utthita Trikonasana', wheel: 'Urdhva Dhanurasana', 'seated forward fold': 'Paschimottanasana' };
  const KEYS = Object.fromEntries(names.flatMap((k) => [[k.toLowerCase(), k], [INFO[k][1].toLowerCase(), k]]));
  // The pose a move is about, or nothing if the guide doesn't have it.
  function find(name) {
    const t = String(name).split(',')[0].trim().toLowerCase().replace(/\s+/g, ' ');
    return KEYS[t] || ALSO[t] || null;
  }

  root.Poses = { ART: Object.keys(ART), draw, find, names, SECTIONS, FLOWS, info: (k) => ({ name: k, art: INFO[k][0], en: INFO[k][1], how: INFO[k][2] }) };
})(window);

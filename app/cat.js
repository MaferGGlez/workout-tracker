// The black cat. Original artwork, drawn here as vectors.
(function (root) {
  'use strict';
  const INK = '#15120f';
  const CREAM = '#fff8e6';
  const NOSE = '#f2a0bd';
  const two = (a, b, f) => [a, b].map(f).join('');
  const limb = (d, w, colour = INK) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

  // The head sits in a 200 x 150 space, centred on x = 100.
  const SKULL = 'M36 94C34 70 36 42 41 21C43 11 51 9 58 16L82 38C94 35 106 35 118 38L142 16C149 9 157 11 159 21C164 42 166 70 164 94C162 126 136 142 100 142C64 142 38 126 36 94Z';
  const EYES = {
    open: `<g class="blink">${two(70, 130, (x) => `<circle cx="${x}" cy="92" r="17" fill="${CREAM}"/><circle cx="${x}" cy="92" r="10" fill="${INK}"/><circle cx="${x + 4}" cy="88" r="3.400" fill="${CREAM}"/>`)}</g>`,
    up: two(70, 130, (x) => `<circle cx="${x}" cy="92" r="17" fill="${CREAM}"/><circle cx="${x + 3}" cy="84" r="9" fill="${INK}"/>`),
    happy: two(70, 130, (x) => limb(`M${x - 15} 97Q${x} 76 ${x + 15} 97`, 6.5, CREAM)),
    closed: two(70, 130, (x) => limb(`M${x - 15} 90Q${x} 104 ${x + 15} 90`, 5.5, CREAM)),
    focus: two([70, 1], [130, -1], ([x, k]) => `<circle cx="${x}" cy="92" r="17" fill="${CREAM}"/><circle cx="${x + 3 * k}" cy="95" r="8.500" fill="${INK}"/><path d="M${x - 22 * k} 70H${x + 22 * k}V94L${x - 22 * k} 80Z" fill="${INK}"/>`),
    stars: two(70, 130, (x) => `<path d="M${x} 72Q${x + 3} 89 ${x + 20} 92Q${x + 3} 95 ${x} 112Q${x - 3} 95 ${x - 20} 92Q${x - 3} 89 ${x} 72Z" fill="${CREAM}"/>`),
    half: two(70, 130, (x) => `<circle cx="${x}" cy="92" r="17" fill="${CREAM}"/><circle cx="${x}" cy="95" r="10" fill="${INK}"/><path d="M${x - 20} 72H${x + 20}V89H${x - 20}Z" fill="${INK}"/>`),
    sad: `${two([70, 1], [130, -1], ([x, k]) => `<circle cx="${x}" cy="92" r="17" fill="${CREAM}"/><circle cx="${x + 2 * k}" cy="97" r="9" fill="${INK}"/><path d="M${x - 22 * k} 70H${x + 22 * k}V74L${x - 22 * k} 96Z" fill="${INK}"/>`)}<path d="M52 106C46 115 45 124 52 124C59 124 58 115 52 106Z" fill="#bccff4"/>`,
    wink: `<circle cx="70" cy="92" r="17" fill="${CREAM}"/><circle cx="70" cy="92" r="10" fill="${INK}"/><circle cx="74" cy="88" r="3.400" fill="${CREAM}"/>${limb('M144 82L122 92L144 101', 6, CREAM)}`,
  };
  const SMILE = limb('M89 117Q94.500 123 100 117Q105.500 123 111 117', 3, CREAM);
  const MOUTH = {
    smile: SMILE,
    yay: `<path d="M90 116H110Q109 131 100 131Q91 131 90 116Z" fill="${NOSE}"/>`,
    flat: limb('M89 120H111', 4, CREAM),
    frown: limb('M88 126Q100 113 112 126', 4, CREAM),
    calm: limb('M94 118Q100 122 106 118', 3, CREAM),
  };
  const BAND = (c) => (c ? `<path d="M37 64Q100 42 163 64L164.500 78Q100 56 35.500 78Z" fill="${c}"/>` : '');
  const head = (eyes, mouth, band) => `
    <path d="${SKULL}" fill="${INK}"/>
    ${two(54, 146, (x) => `<ellipse cx="${x}" cy="114" rx="8" ry="4.500" fill="${NOSE}" opacity="0.850"/>`)}
    ${EYES[eyes]}${BAND(band)}
    <path d="M94.500 108.500Q100 105.500 105.500 108.500Q103.500 113.500 100 113.500Q96.500 113.500 94.500 108.500Z" fill="${NOSE}"/>
    ${MOUTH[mouth]}`;

  const BODY = `<path d="M100 118C62 122 50 168 47 212Q46 234 64 234H136Q154 234 153 212C150 168 138 122 100 118Z" fill="${INK}"/>`;
  const TAIL = `<g class="tail">${limb('M140 222C186 224 194 190 180 160', 17)}</g>`;
  const FEET = two(86, 114, (x) => limb(`M${x} 233V214`, 2.5, CREAM));
  const sit = (eyes, mouth, band) => `${TAIL}${BODY}${FEET}${head(eyes, mouth, band)}`;
  const pads = (x, y) => `<ellipse cx="${x}" cy="${y + 3}" rx="5" ry="4" fill="${NOSE}"/>${[-6, 0, 6].map((d) => `<circle cx="${x + d}" cy="${y - 4 - (d ? 0 : 2)}" r="2.200" fill="${NOSE}"/>`).join('')}`;
  const plate = (x, c) => `<rect x="${x}" y="-32" width="15" height="58" rx="6" fill="${c}" stroke="${INK}" stroke-width="4"/>`;
  const zz = `<g class="zz">${limb('M176 14H190L176 30H190', 4.5)}${limb('M200 -10H211L200 3H211', 4)}</g>`;

  const POSES = {
    face: ['28 2 144 146', (b) => head('open', 'smile', b)],
    happy: ['28 2 144 146', (b) => head('happy', 'yay', b)],
    content: ['28 2 144 146', (b) => head('happy', 'smile', b)],
    meh: ['28 2 144 146', (b) => head('half', 'flat', b)],
    sad: ['28 2 144 146', (b) => head('sad', 'frown', b)],
    wink: ['28 2 144 146', (b) => head('wink', 'smile', b)],
    sit: ['30 4 172 234', (b) => sit('open', 'smile', b)],
    look: ['30 4 172 234', (b) => sit('up', 'smile', b)],
    focus: ['30 4 172 234', (b) => sit('focus', 'calm', b)],
    peek: ['6 4 188 126', (b) => `${head('open', 'smile', b)}${two(32, 168, (x) => `<ellipse cx="${x}" cy="126" rx="21" ry="15" fill="${INK}" stroke="${CREAM}" stroke-width="3"/>${limb(`M${x - 6} 122V130M${x + 6} 122V130`, 2.5, CREAM)}`)}`],
    cheer: ['0 -4 204 242', (b) => `${TAIL}${two('M66 164C34 150 20 120 19 78', 'M134 164C166 150 180 120 181 78', (d) => limb(d, 23))}${pads(19, 76)}${pads(181, 76)}${BODY}${FEET}${head('happy', 'yay', b)}`],
    record: ['0 -4 204 242', (b) => `${TAIL}${two('M66 164C34 150 20 120 19 78', 'M134 164C166 150 180 120 181 78', (d) => limb(d, 23))}${pads(19, 76)}${pads(181, 76)}${BODY}${FEET}${head('stars', 'yay', b)}`],
    lift: ['-38 -38 276 276', (b) => `${TAIL}<g class="press">${two('M66 164C16 142 6 70 14 0', 'M134 164C184 142 194 70 186 0', (d) => limb(d, 21))}${limb('M-28 -3H228', 6)}${plate(-34, b || CREAM)}${plate(219, b || CREAM)}${two(14, 186, (x) => `<circle cx="${x}" cy="-3" r="13" fill="${INK}"/>${limb(`M${x - 4} -13V-6M${x + 4} -13V-6`, 2.2, CREAM)}`)}</g>${BODY}${FEET}${head('focus', 'calm', b)}`],
    twirl: ['-14 -20 232 268', (b) => `<g class="hopup" transform="rotate(7 100 120)">${TAIL}${two('M66 164C34 150 20 120 19 78', 'M134 164C166 150 180 120 181 78', (d) => limb(d, 23))}${pads(19, 76)}${pads(181, 76)}${BODY}${FEET}${head('happy', 'yay', b)}</g>${limb('M8 176C-4 206 60 226 128 218', 5)}${limb('M196 158C214 178 208 192 190 202', 5)}<ellipse cx="96" cy="243" rx="46" ry="4" fill="${INK}" opacity="0.200"/>`],
    flip: ['-10 -14 220 270', (b) => `<g class="hopup" transform="rotate(180 100 118)">${TAIL}${two('M66 164C34 150 14 90 26 -6', 'M134 164C166 150 186 90 174 -6', (d) => limb(d, 23))}${BODY}${two(80, 120, (x) => `<ellipse cx="${x}" cy="232" rx="17" ry="11" fill="${INK}"/>`)}${head('happy', 'yay', b)}</g><ellipse cx="100" cy="250" rx="86" ry="4" fill="${INK}" opacity="0.200"/>`],
    zen: ['4 4 200 246', (b) => `${TAIL}${BODY}<ellipse cx="100" cy="224" rx="88" ry="22" fill="${INK}"/>${limb('M52 226C76 214 122 214 150 232', 3, CREAM)}${two('M64 160C40 168 28 186 30 208', 'M136 160C160 168 172 186 170 208', (d) => limb(d, 19))}${two('M44 182C40 192 40 202 42 210', 'M156 182C160 192 160 202 158 210', (d) => limb(d, 2.5, CREAM))}<g class="breathe">${head('closed', 'calm', b)}</g>`],
    bow: ['0 0 262 196', (b) => `<g class="tail">${limb('M196 82C224 78 236 48 222 18', 15)}</g>${limb('M92 146C122 142 142 92 186 90', 58)}${limb('M196 100C202 130 194 150 200 178', 24)}${limb('M176 110C176 140 170 156 172 180', 22)}${limb('M88 158C60 172 44 180 18 182', 20)}${limb('M100 162C80 178 66 184 46 185', 18)}${limb('M186 128C184 146 183 160 185 178', 2.5, CREAM)}<g transform="translate(12 60) scale(.72)">${head('happy', 'smile', b)}</g>`],
    run: ['0 0 278 196', (b) => `<g class="tail">${limb('M64 92C34 88 34 50 10 48', 15)}</g><g class="gallop">${limb('M84 116C66 132 52 134 34 158', 21)}${limb('M92 122C84 144 82 154 62 174', 20)}${limb('M164 124C176 146 182 158 204 170', 20)}${limb('M172 116C200 132 214 138 236 144', 21)}</g>${limb('M86 104C112 92 140 98 166 104', 56)}<g transform="translate(118 6) scale(.78)">${b ? `<path d="M38 70L4 58L14 76L2 88L38 78Z" fill="${b}"/>` : ''}${head('open', 'yay', b)}</g>`],
    nap: ['0 -16 244 166', () => `<g class="breathe"><path d="M70 139C40 78 92 46 148 48C206 50 238 92 230 130Q228 144 212 144H84Q72 144 70 139Z" fill="${INK}"/></g>${limb('M222 128C196 146 160 140 128 138', 24, CREAM)}${limb('M224 126C196 146 160 140 128 138', 17)}<g transform="translate(-8 40) scale(.7)">${head('closed', 'calm')}</g>${zz}`],
  };

  root.Cat = {
    POSES: Object.keys(POSES),
    // Decorative: the words next to it always say the same thing.
    draw(pose, band = '') {
      const [box, art] = POSES[pose] || POSES.face;
      const holder = document.createElement('div');
      holder.innerHTML = `<svg class="cat cat-${pose}" xmlns="http://www.w3.org/2000/svg" viewBox="${box}" aria-hidden="true">${art(band)}</svg>`;
      return holder.firstChild;
    },
    icon: () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="100%" height="100%"><rect width="200" height="200" fill="#f4dc78"/><g transform="translate(0 24)">${head('open', 'smile', '#f0a0d8')}</g></svg>`,
  };
})(window);

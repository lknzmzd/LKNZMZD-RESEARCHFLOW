'use strict';
// Local UI symbols and seeded, decorative bookplate illustrations. No remote images.
const glyphs = {
  library: 'M4 4v16 M8 4v16 M12 7v13 M15 4l5 15',
  star: 'M12 2.8l2.86 5.85 6.46.94-4.67 4.55 1.1 6.42L12 17.53l-5.75 3.03 1.1-6.42-4.67-4.55 6.46-.94z',
  quote:
    'M10 6H5a2 2 0 0 0-2 2v5h5q0 4-4 5m6-12v7q0 5-6 6M21 6h-5a2 2 0 0 0-2 2v5h5q0 4-4 5m6-12v7q0 5-6 6',
  note: 'M15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10l6-6V5a2 2 0 0 0-2-2h-4 M15 21v-6h6 M7.5 8h9 M7.5 12h5',
  book: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  paper: 'M13.5 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9.5z M13 3v7h7 M8 13h8 M8 17h6',
  article: 'M5 5h16v13a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9h3v9a2 2 0 0 1-2 2M9 9h8 M9 13h8 M9 16h4',
  website: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18 M12 3c-5.5 4-5.5 14 0 18 5.5-4 5.5-14 0-18',
  reference: 'M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5z',
  folder: 'M2.5 7V5.5a2 2 0 0 1 2-2h5l2 2.5h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z M2.5 9h19',
  add: 'M12 5v14M5 12h14',
  x: 'M5 5l14 14M19 5L5 19',
  minus: 'M5 12h14',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  list: 'M4 6h.5M4 12h.5M4 18h.5M9 6h12M9 12h12M9 18h12',
  sort: 'M7 20V4L3.5 7.5 M7 4l3.5 3.5M17 4v16l3.5-3.5M17 20l-3.5-3.5',
  down: 'M6 9l6 6 6-6',
  right: 'M9 6l6 6-6 6',
  settings:
    'M9 3.6l.6-1.1h4.8l.6 2.4 2 .9 2.3-1.2 2.3 4.2-1.9 1.7v3l1.9 1.7-2.3 4.2-2.3-1.2-2 .9-.6 2.4H9.6L9 19.1l-2-.9-2.3 1.2-2.3-4.2 1.9-1.7v-3L2.4 8.8l2.3-4.2L7 5.8l2-.9z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  brain:
    'M12 6a3.5 3.5 0 0 0-7 0v1a4 4 0 0 0-2 6 4 4 0 0 0 2 5 3.5 3.5 0 0 0 7 0zM12 6a3.5 3.5 0 0 1 7 0v1a4 4 0 0 1 2 6 4 4 0 0 1-2 5 3.5 3.5 0 0 1-7 0M8 11a4 4 0 0 0 4-4m4 8a4 4 0 0 1-4-4M5 18q0-3 3-3m11-8q0 3-3 3',
  send: 'M21 3L3 10l8 3 3 8zM21 3 11 13',
  external: 'M13 4h7v7 M20 4l-10 10M9 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  trash: 'M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7m4-7v7',
  copy: 'M9 9h11v12H9z M15 6V3H4v12h2',
  edit: 'M16 4l4 4M4 16 17 3a1.5 1.5 0 0 1 2 0l2 2a1.5 1.5 0 0 1 0 2L8 20l-5 1z',
  download: 'M4 16v4h16v-4 M12 3v12l5-5 M12 15l-5-5',
  upload: 'M4 16v4h16v-4M12 15V3L7 8M12 3l5 5',
  check: 'M4 12l5 5L20 6',
  menu: 'M3 6h18M3 12h18M3 18h18',
  filter:
    'M3 7h3m4 0h11 M3 17h11m4 0h3 M10 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M18 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  link: 'M10 13a4.5 4.5 0 0 0 6 0l4-4a4.25 4.25 0 0 0-6-6l-2 2 M14 11a4.5 4.5 0 0 0-6 0l-4 4a4.25 4.25 0 0 0 6 6l2-2',
  lock: 'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3',
  dots: 'M5 12h.1M12 12h.1M19 12h.1',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
};
function icon(name, size = 18, fill = 'none') {
  return (
    '<svg aria-hidden="true" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="' +
    fill +
    '" stroke="currentColor" stroke-width="' +
    (name === 'dots' ? 3.3 : 1.75) +
    '" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    glyphs[name] +
    '"/></svg>'
  );
}
const mark =
  '<svg aria-hidden="true" width="36" height="36" viewBox="0 0 40 40"><rect x="1" y="1" width="38" height="38" rx="11" fill="#6554df"/><path d="M8 13L18 17V32L8 27Z" fill="#e2deff"/><path d="M20 17L31 12V27L20 32Z" fill="#fff"/><path d="M10 9L20 13L29 9V12L20 16L10 12Z" fill="#c6bcff"/><path d="M19 12L23 7L28 6L23 11Z" fill="#fff"/></svg>';
const brand = mark + '<span>ResearchFlow</span>';
const pigments = ['#7864df', '#e47e42', '#169876', '#4384d9', '#d9638e', '#b88126', '#008caa', '#7e879c'];
const covers = new Map();
function bookplate(id) {
  if (covers.has(id)) return covers.get(id);
  const c = document.createElement('canvas');
  c.width = 900;
  c.height = 360;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.scale(2, 2);
  let seed = id + 187;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const rect = (color, x = 0, y = 0, w = 450, h = 180) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  const circle = (color, x, y, r) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  const path = (color, d, stroke) => {
    const a = new Path2D(d);
    if (stroke) {
      g.lineWidth = stroke;
      g.strokeStyle = color;
      g.stroke(a);
    } else {
      g.fillStyle = color;
      g.fill(a);
    }
  };
  const grad = (a, b, x = 0, y = 0, w = 0, h = 180) => {
    const z = g.createLinearGradient(x, y, w, h);
    z.addColorStop(0, a);
    z.addColorStop(1, b);
    return z;
  };
  const alt = id >= 6;
  switch (id % 6) {
    case 0: {
      const cols = alt
        ? ['#a2d4d7', '#fae6b5', '#91b8b2', '#659d9b', '#407680', '#245968', '#143a54']
        : ['#a99bfa', '#fce0e7', '#aca1eb', '#887ad8', '#6553bf', '#4938a0', '#291e69'];
      rect(grad(cols[0], cols[1], 0, -35, 0, 125));
      circle('#fff3d4', 282, 62, 32);
      for (let j = 0; j < 5; j++) {
        g.beginPath();
        g.moveTo(-2, 200);
        let drift = 0;
        for (let x = -2; x <= 454; x++) {
          drift = drift * 0.93 + (rand() - 0.5) * 2;
          const yy =
            84 +
            19 * j +
            Math.sin(x * 0.018 + j * 2) * 16 +
            Math.sin(x * 0.045 + 2 * j) * 4 +
            drift -
            Math.pow(Math.abs(x - 233) / 220, 2) * 34;
          g.lineTo(x, yy);
          if (j === 4 || j === 3) {
            let h = rand() ** 3 * ((j === 4 ? 10 : 4) + Math.abs(x - 210) * 0.1);
            g.lineTo(x + 0.8, yy - h);
            g.lineTo(x + 2, yy - 3);
          }
        }
        g.lineTo(454, 200);
        g.fillStyle = grad(cols[j + 2], cols[j + 1], 0, 62 + j * 20, 0, 180 + j * 9);
        g.fill();
      }
      for (const [x, y, s] of [
        [135, 48, 1],
        [158, 38, 0.68],
        [168, 53, 0.54],
        [112, 56, 0.48],
        [180, 34, 0.4],
      ]) {
        g.save();
        g.translate(x, y);
        g.scale(s, s);
        path('#40376e', 'M-10 -3Q-3 -3 0 0Q1 -4 9 -5Q2 -3 0 3Q-5 -2 -10 -3');
        g.restore();
      }
      break;
    }
    case 1: {
      const a = alt
        ? ['#9cbbf8', '#fbf3e7', '#4267c7', '#142973', '#88a9f3', '#b7d5ff']
        : ['#ffd19d', '#fff3ce', '#de7241', '#8d3926', '#ee9758', '#ffc389'];
      rect(grad(a[0], a[1]));
      circle(a[1], 121, 54, 34);
      rect(grad(a[4], a[2]), -1, 96, 460);
      path(a[2], 'M216 48L328 -4V187H216Z');
      path(a[3], 'M328 -4L468 39V190H328Z');
      path(a[3], 'M246 179V89A29 38 0 0 1 304 89V182Z');
      path(a[0], 'M266 182V95Q266 65 291 57Q304 67 304 89V182Z');
      path(a[4], 'M266 140L304 127V182H266Z');
      path(a[5], 'M216 48L328 -4L328 1L216 53Z');
      path(a[3], 'M-10 89L62 116V183H-10Z');
      path(a[5], 'M-10 79L62 106V117L-10 91Z');
      for (let i = 0; i < 10; i++) {
        const x = 58 + i * 15.8,
          y = 172 - 11.2 * i;
        rect(a[3], x, y, 17, 200 - y);
        rect(a[5], x, y, 16, 2);
        path(a[4], 'M' + x + ' ' + y + 'l-42 14v80h42Z');
        path(a[1], 'M' + x + ' ' + y + 'l-42 14h16l42 -14Z');
      }
      path(a[2], 'M310 185L410 90L470 90V185Z');
      for (let i = 0; i < 13; i++) rect(a[5], 316 + i * 10, 180 - i * 7, 88, 2);
      break;
    }
    case 2: {
      const a = alt
        ? ['#ffdaa0', '#fff0c1', '#e9a03b', '#b75720', '#653431', '#ffe9b0']
        : ['#8cd4c2', '#f1f3bb', '#4aaa8e', '#146e68', '#093f4a', '#c8ebbb'];
      rect(grad(a[0], a[1], 0, 0, 370, 180));
      circle('#fff7cf', 249, 69, 44);
      function leaf(x, y, angle, len, w, color, detail) {
        g.save();
        g.translate(x, y);
        g.rotate(angle);
        g.scale(w / 50, len / 100);
        path(color, 'M0 0C-35 -12 -30 -56 0 -100C33 -52 35 -24 0 0');
        path('#ffffff20', 'M0 0C-35 -12 -30 -56 0 -100C-6 -65 -4 -28 0 0');
        if (detail) {
          path(a[5] + 'bb', 'M0 1Q-9 -51 0 -97', 0.75);
          for (let j = 1; j < 12; j++) {
            let y = -j * 6 - 1;
            path(
              a[5] + '80',
              'M-3 ' +
                y +
                'q8 -3 ' +
                (23 - j * 0.9) +
                ' -17M-3 ' +
                y +
                'q-9 -9 ' +
                (-18 + j * 0.6) +
                ' -18',
              0.45,
            );
          }
        }
        g.restore();
      }
      for (let i = 0; i < 30; i++)
        leaf(rand() * 470, 216, rand() * 1.7 - 0.85, 45 + rand() * 83, 38 + rand() * 62, a[2] + '99');
      for (const [x, ang, size] of [
        [115, -0.45, 1.27],
        [364, 0.48, 1.32],
        [247, -1, 0.88],
        [293, 0.65, 1.05],
        [58, 0.64, 1.2],
        [176, -0.04, 1.13],
        [390, -0.25, 1.2],
        [447, -0.82, 0.94],
        [35, -0.3, 1.32],
      ]) {
        g.save();
        g.translate(x, 218);
        g.scale(size, size);
        g.rotate(ang);
        const col = rand() > 0.51 ? a[3] : a[4];
        path(col, 'M0 0 Q-24 -58 5 -118', 2.2);
        leaf(1, -105, 0.24, 61, 23, col, true);
        for (let j = 0; j < 4; j++) {
          leaf(-6, -33 - j * 18, -1.13 + j * 0.12, 87 - j * 7, 34 - j * 2, col, true);
          leaf(-5, -28 - j * 20, 1.18 - j * 0.12, 87 - j * 5, 35 - j * 2, col, true);
        }
        g.restore();
      }
      break;
    }
    case 3: {
      const a = alt
        ? ['#683866', '#ed92a2', '#ffdec0', '#a34663', '#582553']
        : ['#163b80', '#729fe7', '#b8e4ff', '#4987d9', '#123877'];
      rect(grad(a[0], a[1], 30, -25, 300, 222));
      for (let i = 0; i < 335; i++)
        circle('#ffffffa0', rand() * 450, rand() * 180, rand() ** 3 * 1.27 + 0.2);
      const planet = g.createRadialGradient(195, 34, 8, 232, 86, 80);
      planet.addColorStop(0, '#fffae7');
      planet.addColorStop(0.4, a[2]);
      planet.addColorStop(0.81, a[3]);
      planet.addColorStop(1, a[4]);
      for (let i = 0; i < 8; i++) {
        g.beginPath();
        g.ellipse(232, 88, 138 + i * 13, 31 + i * 6, -0.32, 0, Math.PI * 2);
        g.strokeStyle = '#e7f2ffb5';
        g.lineWidth = i === 3 ? 1.6 : 0.6;
        g.stroke();
      }
      circle(planet, 232, 88, 66);
      for (let i = 0; i < 8; i++) {
        g.beginPath();
        g.ellipse(232, 88, 138 + i * 13, 31 + i * 6, -0.32, 0, Math.PI);
        g.strokeStyle = '#e7f2ffb5';
        g.lineWidth = i === 3 ? 1.6 : 0.6;
        g.stroke();
      }
      circle('#ffce8b', 97, 65, 13);
      circle(a[2], 377, 119, 9);
      circle('#fff', 321, 28, 5);
      break;
    }
    case 4: {
      const a = alt
        ? ['#c5e5e3', '#258081', '#074051', '#3ac8b9']
        : ['#ffdbd6', '#e0555a', '#a72d56', '#ff9171'];
      rect(grad(a[0], '#fff4dd'));
      circle(grad(a[3], a[1], 0, 12, 0, 115), 274, 64, 43);
      for (let j = 0; j < 85; j++) {
        const y = 30 + j * 2.15;
        path(
          j < 34 ? a[1] : a[2],
          'M-10 ' +
            y +
            'C120 ' +
            (y + 166 - j * 3) +
            ' 145 ' +
            (y - 177 + j * 4) +
            ' 249 ' +
            (y - 9) +
            ' S400 ' +
            (y - 11 - j * 3) +
            ' 470 ' +
            (y + 14),
          1.2,
        );
      }
      break;
    }
    case 5: {
      const a = alt
        ? ['#e3ceff', '#fbecff', '#997bd4', '#654abc', '#322574']
        : ['#f5c46b', '#fff0b9', '#d69033', '#bf6228', '#743520'];
      rect(grad(a[0], a[1]));
      circle(a[1], 154, 66, 43);
      for (let j = 0; j < 5; j++) {
        const y = 79 + j * 21;
        path(
          a[2 + (j % 3)],
          'M-10 ' + y + 'Q42 ' + (y - 51) + ' 154 ' + (y + 3) + 'T460 ' + (y - 31) + 'V200H-10Z',
        );
        for (let i = 0; i < 11; i++)
          path(
            a[1] + '80',
            'M-10 ' +
              (y + i * 3) +
              'Q42 ' +
              (y - 51 + i * 3) +
              ' 154 ' +
              (y + 3 + i * 3) +
              'T460 ' +
              (y - 31 + i * 3),
            0.65,
          );
      }
      break;
    }
  }
  const pixels = g.getImageData(0, 0, c.width, c.height),
    p = pixels.data;
  for (let i = 0; i < p.length; i += 4) {
    const d = (rand() + rand() - 1) * 24;
    p[i] += d;
    p[i + 1] += d;
    p[i + 2] += d;
  }
  g.putImageData(pixels, 0, 0);
  const url = c.toDataURL('image/webp', 0.94);
  covers.set(id, url);
  return url;
}

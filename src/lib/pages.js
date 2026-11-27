/**
 * Draws a menu page onto a canvas so the 3D book can use it as real paper.
 * Everything here is vector type, so the book stays sharp at any distance.
 */

import { brand, sections, houseRules } from '../data/site.js';

const INK = '#17281f';
const INK_SOFT = '#4a5a4d';
const GOLD = '#b08b3e';
const PAPER = '#f6eeda';
const PAPER_DEEP = '#ece0c4';

const SERIF = '"Cormorant Garamond", Georgia, serif';
const MONO = '"IBM Plex Mono", monospace';
const SANS = '"Jost", system-ui, sans-serif';

export const PAGE_RATIO = 1120 / 820;

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function grain(ctx, w, h, seed) {
  const rnd = seeded(seed);
  ctx.save();
  ctx.globalAlpha = 0.055;
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = rnd() * 1.6 + 0.2;
    ctx.fillStyle = rnd() > 0.5 ? '#8a7b58' : '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // soft age stains
  const g1 = ctx.createRadialGradient(w * 0.15, h * 0.1, 10, w * 0.15, h * 0.1, w * 0.7);
  g1.addColorStop(0, 'rgba(190,160,100,0.10)');
  g1.addColorStop(1, 'rgba(190,160,100,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);
}

function paper(ctx, w, h, seed = 7) {
  const g = ctx.createLinearGradient(0, 0, w * 0.4, h);
  g.addColorStop(0, PAPER);
  g.addColorStop(0.55, '#f8f1df');
  g.addColorStop(1, PAPER_DEEP);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // spine shadow down the inner edge
  const inner = ctx.createLinearGradient(w * 0.82, 0, w, 0);
  inner.addColorStop(0, 'rgba(120,100,60,0)');
  inner.addColorStop(1, 'rgba(90,72,40,0.20)');
  ctx.fillStyle = inner;
  ctx.fillRect(w * 0.82, 0, w * 0.18, h);

  grain(ctx, w, h, seed);

  // double rule border
  ctx.strokeStyle = 'rgba(176,139,62,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(w * 0.055, h * 0.04, w * 0.89, h * 0.92);
  ctx.strokeStyle = 'rgba(176,139,62,0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(w * 0.075, h * 0.052, w * 0.85, h * 0.896);
}

function diamond(ctx, x, y, s, color = GOLD) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = color;
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.restore();
}

function rule(ctx, cx, y, width) {
  ctx.strokeStyle = 'rgba(176,139,62,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - width / 2, y);
  ctx.lineTo(cx - 14, y);
  ctx.moveTo(cx + 14, y);
  ctx.lineTo(cx + width / 2, y);
  ctx.stroke();
  diamond(ctx, cx, y, 6);
}

function leaf(ctx, x, y, flip = 1, scale = 1, color = 'rgba(176,139,62,0.42)') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip * scale, scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(34, -26, 74, -26, 96, -2);
  ctx.stroke();
  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    const px = t * 92;
    const py = -2 - Math.sin(t * Math.PI) * 16;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + 7, py - 13, px + 15, py - 15);
    ctx.stroke();
  }
  ctx.restore();
}

function fitFont(ctx, text, maxWidth, start, family, weight = '400') {
  let size = start;
  do {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  } while (size > 18);
  return size;
}

function wrap(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  words.forEach((word) => {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  });
  if (line) lines.push(line);
  return lines;
}

function header(ctx, w, kicker, title, top = 0.115) {
  const cx = w / 2;
  ctx.save();
  ctx.textAlign = 'center';

  ctx.fillStyle = GOLD;
  ctx.font = `400 ${w * 0.0228}px ${MONO}`;
  ctx.letterSpacing = `${w * 0.006}px`;
  ctx.fillText(kicker.toUpperCase(), cx, w * top);

  const size = fitFont(ctx, title, w * 0.74, w * 0.082, SERIF, '500');
  ctx.fillStyle = INK;
  ctx.font = `500 ${size}px ${SERIF}`;
  ctx.letterSpacing = '0px';
  ctx.fillText(title, cx, w * (top + 0.082));

  rule(ctx, cx, w * (top + 0.108), w * 0.52);
  ctx.restore();
}

function pageNumber(ctx, w, h, n) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(74,90,77,0.65)';
  ctx.font = `400 ${w * 0.021}px ${MONO}`;
  ctx.letterSpacing = `${w * 0.005}px`;
  ctx.fillText(String(n).padStart(2, '0'), w / 2, h * 0.945);
  ctx.font = `400 ${w * 0.0165}px ${SANS}`;
  ctx.letterSpacing = `${w * 0.0035}px`;
  ctx.fillStyle = 'rgba(74,90,77,0.45)';
  ctx.fillText('ART DU RENDEZ-VOUS', w / 2, h * 0.967);
  ctx.restore();
}

function sectionPage(ctx, w, h, section, pageNo) {
  paper(ctx, w, h, section.id.length * 31 + 11);
  header(ctx, w, section.kicker, section.title);

  const cx = w / 2;
  const noteTop = w * 0.245;
  if (section.note) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = INK_SOFT;
    ctx.font = `italic 400 ${w * 0.0245}px ${SERIF}`;
    const lines = wrap(ctx, section.note, w * 0.68);
    lines.forEach((line, i) => ctx.fillText(line, cx, noteTop + i * w * 0.032));
    ctx.restore();
  }

  const count = section.items.length;
  const listTop = noteTop + (section.note ? wrap(ctx, section.note, w * 0.68).length * w * 0.032 : 0) + w * 0.055;
  const listBottom = h * 0.885;
  const rowH = Math.min(w * 0.072, (listBottom - listTop) / Math.max(count, 1));
  const left = w * 0.135;
  const right = w * 0.865;

  section.items.forEach((item, i) => {
    const y = listTop + i * rowH + rowH * 0.52;

    ctx.save();
    ctx.textBaseline = 'alphabetic';

    const nameSize = Math.min(w * 0.036, rowH * 0.52);
    ctx.font = `500 ${nameSize}px ${SERIF}`;
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    const nameW = ctx.measureText(item.name).width;
    ctx.fillText(item.name, left, y);

    if (item.desc) {
      ctx.font = `italic 400 ${w * 0.0225}px ${SERIF}`;
      ctx.fillStyle = INK_SOFT;
      ctx.fillText(item.desc, left + nameW + w * 0.016, y);
    }

    // dotted leader
    const descW = item.desc ? ctx.measureText(item.desc).width + w * 0.016 : 0;
    const priceW = w * 0.075 + w * 0.012;
    const startX = left + nameW + descW + w * 0.012;
    const endX = right - priceW;
    if (endX > startX) {
      ctx.strokeStyle = 'rgba(90,105,90,0.32)';
      ctx.lineWidth = 1;
      ctx.setLineDash([1.5, w * 0.008]);
      ctx.beginPath();
      ctx.moveTo(startX, y - nameSize * 0.24);
      ctx.lineTo(endX, y - nameSize * 0.24);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.font = `400 ${Math.min(w * 0.030, rowH * 0.44)}px ${MONO}`;
    ctx.fillStyle = INK;
    ctx.textAlign = 'right';
    ctx.fillText(`${item.price} €`, right, y);
    ctx.restore();
  });

  if (count > 8) {
    ctx.save();
    ctx.strokeStyle = 'rgba(176,139,62,0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, listTop);
    ctx.lineTo(right, listTop);
    ctx.stroke();
    ctx.restore();
  }

  pageNumber(ctx, w, h, pageNo);
}

function titlePage(ctx, w, h, pageNo) {
  paper(ctx, w, h, 3);
  const cx = w / 2;
  ctx.save();
  ctx.textAlign = 'center';

  // small crest
  ctx.save();
  ctx.translate(cx, h * 0.175);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -w * 0.062);
  ctx.bezierCurveTo(w * 0.05, -w * 0.035, w * 0.085, -w * 0.028, w * 0.088, -w * 0.024);
  ctx.lineTo(w * 0.088, w * 0.016);
  ctx.bezierCurveTo(w * 0.085, w * 0.062, w * 0.05, w * 0.086, 0, w * 0.1);
  ctx.bezierCurveTo(-w * 0.05, w * 0.086, -w * 0.085, w * 0.062, -w * 0.088, w * 0.016);
  ctx.lineTo(-w * 0.088, -w * 0.024);
  ctx.bezierCurveTo(-w * 0.085, -w * 0.028, -w * 0.05, -w * 0.035, 0, -w * 0.062);
  ctx.stroke();

  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-w * 0.034, w * 0.002);
  ctx.lineTo(w * 0.034, w * 0.002);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, w * 0.028, w * 0.022, 0, Math.PI, false);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w * 0.028, w * 0.03, w * 0.012, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = INK;
  ctx.font = `300 ${w * 0.115}px ${SERIF}`;
  ctx.fillText('La Carte', cx, h * 0.42);

  ctx.fillStyle = GOLD;
  ctx.font = `400 ${w * 0.0225}px ${MONO}`;
  ctx.letterSpacing = `${w * 0.0075}px`;
  ctx.fillText('CAFÉ · BAR · MAISON', cx, h * 0.462);
  ctx.letterSpacing = '0px';

  rule(ctx, cx, h * 0.505, w * 0.46);

  ctx.fillStyle = INK_SOFT;
  ctx.font = `italic 400 ${w * 0.028}px ${SERIF}`;
  const lines = [
    'Tout commence par un café.',
    'Le reste, c’est le rendez-vous.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, cx, h * 0.568 + i * w * 0.04));

  // circular stamp
  ctx.save();
  ctx.translate(cx, h * 0.735);
  ctx.strokeStyle = 'rgba(176,139,62,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.088, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.076, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(176,139,62,0.7)';
  ctx.font = `400 ${w * 0.0205}px ${MONO}`;
  ctx.fillText('DEPUIS', 0, -w * 0.018);
  ctx.font = `500 ${w * 0.048}px ${SERIF}`;
  ctx.fillText(brand.founded, 0, w * 0.026);
  ctx.restore();

  leaf(ctx, w * 0.145, h * 0.87, 1, 0.75);
  leaf(ctx, w * 0.855, h * 0.87, -1, 0.75);

  ctx.restore();
  pageNumber(ctx, w, h, pageNo);
}

function closingPage(ctx, w, h, rules, pageNo) {
  paper(ctx, w, h, 23);
  header(ctx, w, 'La maison', 'À bientôt');

  const left = w * 0.145;
  const maxW = w * 0.71;
  ctx.save();
  ctx.fillStyle = INK_SOFT;
  ctx.font = `italic 400 ${w * 0.027}px ${SERIF}`;
  const intro = wrap(ctx, 'Quatre petites choses que nous demandons, et rien de plus.', maxW);
  intro.forEach((line, i) => ctx.fillText(line, left, w * 0.36 + i * w * 0.036));

  ctx.fillStyle = INK;
  ctx.font = `400 ${w * 0.0235}px ${SANS}`;
  let y = w * 0.46;
  rules.forEach((rule, i) => {
    ctx.fillStyle = 'rgba(176,139,62,0.85)';
    ctx.font = `400 ${w * 0.019}px ${MONO}`;
    ctx.fillText(`0${i + 1}`, left, y);
    ctx.fillStyle = INK_SOFT;
    ctx.font = `300 ${w * 0.0245}px ${SANS}`;
    const lines = wrap(ctx, rule, maxW - w * 0.06);
    lines.forEach((line, j) => ctx.fillText(line, left + w * 0.055, y + j * w * 0.033));
    y += lines.length * w * 0.033 + w * 0.05;
  });

  // quote
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(23,40,31,0.9)';
  ctx.font = `italic 400 ${w * 0.036}px ${SERIF}`;
  const quote = wrap(ctx, '« Un café, un livre, une heure — personne ne vous presse. »', w * 0.66);
  quote.forEach((line, i) => ctx.fillText(line, w / 2, h * 0.70 + i * w * 0.048));

  ctx.fillStyle = GOLD;
  ctx.font = `400 ${w * 0.0185}px ${MONO}`;
  ctx.letterSpacing = `${w * 0.005}px`;
  ctx.fillText('ART DU RENDEZ-VOUS', w / 2, h * 0.79);
  ctx.restore();

  leaf(ctx, w * 0.5, h * 0.835, 1, 0.55);
  pageNumber(ctx, w, h, pageNo);
}

function backPage(ctx, w, h, brandInfo, pageNo) {
  paper(ctx, w, h, 41);
  const cx = w / 2;
  ctx.save();
  ctx.textAlign = 'center';

  ctx.fillStyle = INK;
  ctx.font = `300 ${w * 0.075}px ${SERIF}`;
  ctx.fillText('Art du', cx, h * 0.28);
  ctx.fillText('Rendez-Vous', cx, h * 0.355);

  ctx.fillStyle = GOLD;
  ctx.font = `400 ${w * 0.021}px ${MONO}`;
  ctx.letterSpacing = `${w * 0.007}px`;
  ctx.fillText('CAFÉ · BAR · MAISON', cx, h * 0.395);
  ctx.letterSpacing = '0px';

  rule(ctx, cx, h * 0.435, w * 0.44);

  ctx.fillStyle = INK_SOFT;
  ctx.font = `300 ${w * 0.026}px ${SANS}`;
  const rows = [
    [brandInfo.address, ''],
    [brandInfo.city, ''],
    ['', ''],
    ['Tous les jours', '07:30 — 22:00'],
    ['Vendredi · Samedi', 'jusqu’à 00:00'],
    ['Dimanche', '08:00 — 20:00'],
    ['', ''],
    [brandInfo.phone, ''],
    [brandInfo.email, ''],
  ];
  rows.forEach(([a, b], i) => {
    const y = h * 0.50 + i * w * 0.042;
    if (b) {
      ctx.textAlign = 'left';
      ctx.fillText(a, w * 0.19, y);
      ctx.textAlign = 'right';
      ctx.font = `400 ${w * 0.023}px ${MONO}`;
      ctx.fillText(b, w * 0.81, y);
      ctx.font = `300 ${w * 0.026}px ${SANS}`;
    } else {
      ctx.textAlign = 'center';
      ctx.fillText(a, cx, y);
    }
  });

  // barcode-ish ornament
  ctx.save();
  ctx.strokeStyle = 'rgba(176,139,62,0.5)';
  const bw = w * 0.24;
  const bx = cx - bw / 2;
  for (let i = 0; i < 26; i++) {
    const x = bx + (i / 26) * bw;
    ctx.lineWidth = i % 3 === 0 ? 2.4 : 1;
    ctx.beginPath();
    ctx.moveTo(x, h * 0.845);
    ctx.lineTo(x, h * 0.885);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(74,90,77,0.55)';
  ctx.font = `400 ${w * 0.017}px ${MONO}`;
  ctx.letterSpacing = `${w * 0.004}px`;
  ctx.fillText('IMPRIMÉ POUR LA MAISON · 2026', cx, h * 0.915);
  ctx.restore();

  pageNumber(ctx, w, h, pageNo);
}

export async function loadFonts() {
  if (!document.fonts || !document.fonts.load) return;
  try {
    await Promise.all([
      document.fonts.load('500 40px "Cormorant Garamond"'),
      document.fonts.load('italic 400 40px "Cormorant Garamond"'),
      document.fonts.load('300 40px "Jost"'),
      document.fonts.load('400 20px "IBM Plex Mono"'),
    ]);
  } catch (e) {
    /* fonts fall back to serif/mono — the page still draws */
  }
}

/**
 * @param {{type:string,id?:string}} spec
 */
export function drawPage(spec, { width = 860, pageNo = 3 } = {}) {
  const w = width;
  const h = Math.round(w * PAGE_RATIO);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.textBaseline = 'alphabetic';

  if (spec.type === 'section') {
    const section = sections[spec.id];
    if (section) sectionPage(ctx, w, h, section, pageNo);
    else paper(ctx, w, h);
  } else if (spec.type === 'title') {
    titlePage(ctx, w, h, pageNo);
  } else if (spec.type === 'closing') {
    closingPage(ctx, w, h, houseRules, pageNo);
  } else {
    backPage(ctx, w, h, brand, pageNo);
  }

  return canvas;
}

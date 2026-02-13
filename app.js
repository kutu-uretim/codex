const form = document.getElementById('templateForm');
const svg = document.getElementById('preview');
const summary = document.getElementById('summary');
const downloadBtn = document.getElementById('downloadBtn');

let currentSVG = '';

function mm(n) {
  return Number(n || 0);
}

function line(x1, y1, x2, y2, cls) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" />`;
}

function rect(x, y, w, h, cls) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}" />`;
}

function style() {
  return `<style>
  .cut { stroke: #df2e38; stroke-width: 1; fill: none; }
  .fold { stroke: #2160ff; stroke-width: .8; stroke-dasharray: 5 3; fill: none; }
  .bleed { stroke: #0d8b5f; stroke-width: .7; stroke-dasharray: 2 2; fill: none; }
  .label { font: 6px sans-serif; fill: #444; }
  </style>`;
}

function generateTuck({ width, depth, height, thickness, glue, bleed, straight }) {
  const w = width + thickness;
  const d = depth + thickness;
  const h = height + thickness;

  const flap = Math.max(0.6 * d, 14);
  const dust = d * 0.8;
  const topY = flap;
  const bodyY = topY;
  const bodyH = h;
  const bottomY = bodyY + bodyH;

  const x0 = glue;
  const p1 = x0 + d;
  const p2 = p1 + w;
  const p3 = p2 + d;
  const p4 = p3 + w;

  const totalW = p4 + bleed * 2;
  const totalH = flap + h + flap + bleed * 2;

  let out = style();

  out += rect(bleed, bleed, p4, flap + h + flap, 'cut');

  [x0, p1, p2, p3, p4].forEach((x) => {
    if (x > x0 && x < p4) out += line(bleed + x, bleed + bodyY, bleed + x, bleed + bottomY, 'fold');
  });

  out += line(bleed + x0, bleed + topY, bleed + p4, bleed + topY, 'fold');
  out += line(bleed + x0, bleed + bottomY, bleed + p4, bleed + bottomY, 'fold');

  const frontX = straight ? p3 : p1;
  const backX = straight ? p1 : p3;

  out += rect(bleed + frontX, bleed, w, flap, 'cut');
  out += rect(bleed + backX, bleed + bottomY, w, flap, 'cut');

  out += rect(bleed + p1, bleed + topY, dust, flap, 'cut');
  out += rect(bleed + p3 - dust, bleed + topY, dust, flap, 'cut');
  out += rect(bleed + p1, bleed + bottomY - flap, dust, flap, 'cut');
  out += rect(bleed + p3 - dust, bleed + bottomY - flap, dust, flap, 'cut');

  if (bleed > 0) {
    out += rect(0, 0, p4 + bleed * 2, flap + h + flap + bleed * 2, 'bleed');
  }

  out += `<text x="${bleed + p2}" y="${bleed + bodyY + h / 2}" class="label">Ön panel</text>`;

  return {
    width: totalW,
    height: totalH,
    markup: out,
    flatW: p4,
    flatH: flap + h + flap,
  };
}

function generateMailer({ width, depth, height, thickness, glue, bleed }) {
  const w = width + thickness * 2;
  const d = depth + thickness * 2;
  const h = height + thickness;

  const lid = d + h;
  const frontLid = h * 1.25;
  const x = bleed;
  const y = bleed;

  const flatW = w + (h * 2);
  const flatH = lid + d + frontLid + glue;

  const bx = x + h;
  const by = y + lid;

  let out = style();
  out += rect(x, y, flatW, flatH, 'cut');

  out += line(bx, by, bx + w, by, 'fold');
  out += line(bx, by + d, bx + w, by + d, 'fold');
  out += line(bx, by, bx, by + d, 'fold');
  out += line(bx + w, by, bx + w, by + d, 'fold');

  out += line(x + h, y + lid, x + h, y + lid + d, 'fold');
  out += line(x + h + w, y + lid, x + h + w, y + lid + d, 'fold');

  out += line(x, y + lid, x + flatW, y + lid, 'fold');
  out += line(x, y + lid + d, x + flatW, y + lid + d, 'fold');
  out += line(x, y + lid + d + frontLid, x + flatW, y + lid + d + frontLid, 'fold');

  if (bleed > 0) {
    out += rect(0, 0, flatW + bleed * 2, flatH + bleed * 2, 'bleed');
  }

  out += `<text x="${bx + w / 2 - 20}" y="${by + d / 2}" class="label">Taban</text>`;

  return {
    width: flatW + bleed * 2,
    height: flatH + bleed * 2,
    markup: out,
    flatW,
    flatH,
  };
}

function buildTemplate(values) {
  if (values.boxType === 'mailer') return generateMailer(values);
  return generateTuck({ ...values, straight: values.boxType === 'ste' });
}

function render(result, values) {
  const vb = `0 0 ${result.width} ${result.height}`;
  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${result.width}mm" height="${result.height}mm">${result.markup}</svg>`;
  svg.setAttribute('viewBox', vb);
  svg.innerHTML = result.markup;
  currentSVG = svgMarkup;

  const area = (result.flatW * result.flatH) / 1_000_000;
  summary.innerHTML = `
    <strong>Hesap Özeti</strong><br>
    Kutu tipi: ${values.boxType.toUpperCase()}<br>
    Net alan (yaklaşık): ${area.toFixed(3)} m²<br>
    Açınım ölçüsü: ${result.flatW.toFixed(1)} × ${result.flatH.toFixed(1)} mm<br>
    Kalıp dış ölçüsü (bleed dahil): ${result.width.toFixed(1)} × ${result.height.toFixed(1)} mm
  `;
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const values = {
    boxType: document.getElementById('boxType').value,
    width: mm(document.getElementById('width').value),
    depth: mm(document.getElementById('depth').value),
    height: mm(document.getElementById('height').value),
    thickness: mm(document.getElementById('thickness').value),
    glue: mm(document.getElementById('glue').value),
    bleed: document.getElementById('showBleed').checked ? mm(document.getElementById('bleed').value) : 0,
  };

  const result = buildTemplate(values);
  render(result, values);
});

downloadBtn.addEventListener('click', () => {
  if (!currentSVG) return;
  const blob = new Blob([currentSVG], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'diecut-template.svg';
  a.click();
  URL.revokeObjectURL(url);
});

form.requestSubmit();

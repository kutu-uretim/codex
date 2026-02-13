const MM_PER_UNIT = {
  mm: 1,
  cm: 10,
  in: 25.4,
};

const form = document.getElementById('templateForm');
const preview = document.getElementById('preview');
const summary = document.getElementById('summary');
const downloadBtn = document.getElementById('downloadBtn');

let currentModel = null;

function toMm(value, unit) {
  return Number(value) * MM_PER_UNIT[unit];
}

function fromMm(value, unit) {
  return value / MM_PER_UNIT[unit];
}

function round(value, digits = 2) {
  return Number(value.toFixed(digits));
}

function createModel({ boxType, length, width, height, thickness, glueTab, bleed }) {
  const L = length + thickness;
  const W = width + thickness;
  const H = height + thickness;

  if (boxType === 'mailer') {
    const panelW = L + 2 * H;
    const panelH = W + 3 * H;
    return {
      boxType,
      L,
      W,
      H,
      glueTab: 0,
      bleed,
      flatWidth: panelW,
      flatHeight: panelH,
      foldsX: [H, H + L, H + L + H],
      foldsY: [H, H + W, H + W + H, H + W + 2 * H],
      cutRects: [{ x: 0, y: 0, w: panelW, h: panelH }],
      note: 'Mailer modeli tek parça katlamalı kapak yapısı kullanır.',
    };
  }

  const topFlap = boxType === 'rte' ? W * 0.65 : W * 0.6;
  const bottomFlap = boxType === 'rte' ? W * 0.6 : W * 0.65;
  const bodyWidth = glueTab + L + W + L + W;
  const bodyHeight = H + topFlap + bottomFlap;

  return {
    boxType,
    L,
    W,
    H,
    glueTab,
    bleed,
    topFlap,
    bottomFlap,
    flatWidth: bodyWidth,
    flatHeight: bodyHeight,
    foldsX: [glueTab, glueTab + L, glueTab + L + W, glueTab + L + W + L],
    foldsY: [topFlap, topFlap + H],
    cutRects: [{ x: 0, y: 0, w: bodyWidth, h: bodyHeight }],
    note: boxType === 'rte'
      ? 'RTE modelinde üst/alt kapak yönleri ters sıradadır.'
      : 'STE modelinde üst/alt kapak yönleri paraleldir.',
  };
}

function line(x1, y1, x2, y2, className) {
  return `<line class="${className}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`;
}

function rect(x, y, w, h, className) {
  return `<rect class="${className}" x="${x}" y="${y}" width="${w}" height="${h}" />`;
}

function renderSvg(model) {
  const pad = 30;
  const vbW = model.flatWidth + pad * 2;
  const vbH = model.flatHeight + pad * 2;
  preview.setAttribute('viewBox', `0 0 ${vbW} ${vbH}`);

  const cutShapes = model.cutRects
    .map((r) => rect(r.x + pad, r.y + pad, r.w, r.h, 'cut'))
    .join('');

  const foldX = model.foldsX
    .map((x) => line(x + pad, pad, x + pad, model.flatHeight + pad, 'fold'))
    .join('');

  const foldY = model.foldsY
    .map((y) => line(pad, y + pad, model.flatWidth + pad, y + pad, 'fold'))
    .join('');

  const bleedRect = rect(
    pad - model.bleed,
    pad - model.bleed,
    model.flatWidth + model.bleed * 2,
    model.flatHeight + model.bleed * 2,
    'bleed',
  );

  preview.innerHTML = `${bleedRect}${cutShapes}${foldX}${foldY}`;
}

function renderSummary(model, unit) {
  const items = [
    ['Kutu tipi', model.boxType.toUpperCase()],
    ['Flat genişlik', `${round(fromMm(model.flatWidth, unit))} ${unit}`],
    ['Flat yükseklik', `${round(fromMm(model.flatHeight, unit))} ${unit}`],
    ['Net alan', `${round(fromMm(model.flatWidth * model.flatHeight, unit) / MM_PER_UNIT[unit], 3)} ${unit}²`],
    ['Bleed dahil genişlik', `${round(fromMm(model.flatWidth + 2 * model.bleed, unit))} ${unit}`],
    ['Bleed dahil yükseklik', `${round(fromMm(model.flatHeight + 2 * model.bleed, unit))} ${unit}`],
    ['Açıklama', model.note],
  ];

  summary.innerHTML = items
    .map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`)
    .join('');
}

function getFormData() {
  const raw = new FormData(form);
  const unit = raw.get('unit');

  return {
    boxType: raw.get('boxType'),
    length: toMm(raw.get('length'), unit),
    width: toMm(raw.get('width'), unit),
    height: toMm(raw.get('height'), unit),
    thickness: toMm(raw.get('thickness'), unit),
    glueTab: toMm(raw.get('glueTab'), unit),
    bleed: toMm(raw.get('bleed'), unit),
    unit,
  };
}

function generate() {
  const data = getFormData();
  currentModel = createModel(data);
  renderSummary(currentModel, data.unit);
  renderSvg(currentModel);
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  generate();
});

downloadBtn.addEventListener('click', () => {
  if (!currentModel) generate();
  const blob = new Blob([preview.outerHTML], { type: 'image/svg+xml;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `dieline-${Date.now()}.svg`;
  a.click();
  URL.revokeObjectURL(a.href);
});

generate();

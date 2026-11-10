// 统一视觉风格的 SVG 矢量绘图辅助库（DeskMate OK 团队第二次作业）
// 所有坐标与文字排版均由脚本精确计算，避免截断与重叠。

export const PALETTE = {
  bg: '#ffffff',
  ink: '#1e2b24',
  secondary: '#4c5c52',
  muted: '#6c7a70',
  green: '#315d46',
  greenDark: '#214231',
  greenSoft: '#eef4ef',
  greenBorder: '#799c87',
  blue: '#2f5872',
  blueSoft: '#edf3f7',
  blueBorder: '#6f93aa',
  amber: '#9c5a14',
  amberSoft: '#fff5e8',
  amberBorder: '#d69f5c',
  purple: '#56477d',
  purpleSoft: '#f2eff9',
  purpleBorder: '#9d8ec4',
  rose: '#8c3943',
  roseSoft: '#fdf0f1',
  roseBorder: '#cf828b',
  line: '#495a50',
  lineLight: '#c8d2ca',
  card: '#fafbf9',
};

export function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function svgDoc({ width, height, title, subtitle = '', body, defs = '' }) {
  const headerH = title ? (subtitle ? 74 : 52) : 0;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <style>
      text { font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", -apple-system, sans-serif; }
      .mono { font-family: "SFMono-Regular", Menlo, Consolas, monospace; }
    </style>
    <filter id="cardShadow" x="-4%" y="-4%" width="108%" height="112%">
      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#1b2d23" flood-opacity="0.06"/>
    </filter>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="${PALETTE.line}"/>
    </marker>
    <marker id="arrowGreen" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="${PALETTE.green}"/>
    </marker>
    <marker id="arrowBlue" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="${PALETTE.blue}"/>
    </marker>
    <marker id="arrowAmber" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="${PALETTE.amber}"/>
    </marker>
    <marker id="openArrow" viewBox="0 0 12 10" refX="11" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M 1 1.5 L 11 5 L 1 8.5" fill="none" stroke="${PALETTE.line}" stroke-width="1.6"/>
    </marker>
    <marker id="hollowTri" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="9" markerHeight="9" orient="auto-start-reverse">
      <path d="M 1 1.5 L 11 6 L 1 10.5 z" fill="#ffffff" stroke="${PALETTE.line}" stroke-width="1.5"/>
    </marker>
    <marker id="diamondSolid" viewBox="0 0 14 10" refX="1" refY="5" markerWidth="10" markerHeight="8" orient="auto">
      <path d="M 1 5 L 7 1.5 L 13 5 L 7 8.5 z" fill="${PALETTE.line}"/>
    </marker>
    <marker id="diamondHollow" viewBox="0 0 14 10" refX="1" refY="5" markerWidth="10" markerHeight="8" orient="auto">
      <path d="M 1 5 L 7 1.5 L 13 5 L 7 8.5 z" fill="#ffffff" stroke="${PALETTE.line}" stroke-width="1.4"/>
    </marker>
    ${defs}
  </defs>
  <rect width="${width}" height="${height}" fill="${PALETTE.bg}"/>
  ${title ? `
  <g>
    <rect x="24" y="16" width="5" height="${subtitle ? 44 : 26}" rx="2.5" fill="${PALETTE.green}"/>
    <text x="38" y="37" font-size="20" font-weight="700" fill="${PALETTE.ink}">${esc(title)}</text>
    ${subtitle ? `<text x="38" y="57" font-size="12.5" fill="${PALETTE.muted}">${esc(subtitle)}</text>` : ''}
    <line x1="24" y1="${headerH}" x2="${width - 24}" y2="${headerH}" stroke="${PALETTE.lineLight}" stroke-width="1"/>
  </g>` : ''}
  ${body}
</svg>`;
}

export function box({
  x, y, w, h,
  title = '',
  lines = [],
  fill = '#ffffff',
  stroke = PALETTE.greenBorder,
  strokeWidth = 1.5,
  rx = 10,
  titleColor = PALETTE.ink,
  textColor = PALETTE.secondary,
  titleSize = 14,
  textSize = 12,
  align = 'center',
  dashed = false,
  shadow = true,
  badge = '',
  badgeFill = PALETTE.greenSoft,
  badgeColor = PALETTE.green,
}) {
  const dashAttr = dashed ? 'stroke-dasharray="6 4"' : '';
  const filterAttr = shadow ? 'filter="url(#cardShadow)"' : '';
  const allCount = (title ? 1 : 0) + lines.length;
  const lineH = textSize + 6;
  const totalTextH = (title ? titleSize + 6 : 0) + lines.length * lineH;
  let startY = y + (h - totalTextH) / 2 + (title ? titleSize : textSize) * 0.85;
  if (allCount === 0) startY = y;

  const anchor = align === 'left' ? 'start' : 'middle';
  const tx = align === 'left' ? x + 14 : x + w / 2;

  let textSvg = '';
  if (title) {
    textSvg += `<text x="${tx}" y="${startY}" text-anchor="${anchor}" font-size="${titleSize}" font-weight="700" fill="${titleColor}">${esc(title)}</text>`;
    startY += titleSize + 8;
  }
  for (const line of lines) {
    textSvg += `<text x="${tx}" y="${startY}" text-anchor="${anchor}" font-size="${textSize}" fill="${textColor}">${esc(line)}</text>`;
    startY += lineH;
  }

  let badgeSvg = '';
  if (badge) {
    const bw = Math.max(48, badge.length * 10 + 18);
    badgeSvg = `
      <rect x="${x + w - bw - 10}" y="${y + 8}" width="${bw}" height="20" rx="10" fill="${badgeFill}" stroke="${stroke}" stroke-width="0.8"/>
      <text x="${x + w - bw / 2 - 10}" y="${y + 22}" text-anchor="middle" font-size="10.5" font-weight="600" fill="${badgeColor}">${esc(badge)}</text>
    `;
  }

  return `<g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" ${dashAttr} ${filterAttr}/>
    ${badgeSvg}
    ${textSvg}
  </g>`;
}

export function groupBox({ x, y, w, h, label, fill = PALETTE.card, stroke = PALETTE.lineLight, labelFill = PALETTE.green, dashed = true }) {
  return `<g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="1.4" ${dashed ? 'stroke-dasharray="6 4"' : ''}/>
    <rect x="${x + 12}" y="${y - 11}" width="${Math.max(80, label.length * 12 + 24)}" height="22" rx="6" fill="#ffffff" stroke="${stroke}" stroke-width="1"/>
    <text x="${x + 24}" y="${y + 4}" font-size="12" font-weight="700" fill="${labelFill}">${esc(label)}</text>
  </g>`;
}

export function arrowLine({ points, color = PALETTE.line, width = 1.6, dashed = false, markerEnd = 'url(#arrow)', markerStart = '', label = '', labelX = null, labelY = null, labelBg = '#ffffff' }) {
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ');
  const dash = dashed ? 'stroke-dasharray="5 4"' : '';
  const mEnd = markerEnd ? `marker-end="${markerEnd}"` : '';
  const mStart = markerStart ? `marker-start="${markerStart}"` : '';
  let labelSvg = '';
  if (label) {
    const mid = points[Math.floor(points.length / 2)];
    const prev = points[Math.floor(points.length / 2) - 1] || mid;
    const lx = labelX ?? (mid[0] + prev[0]) / 2;
    const ly = labelY ?? (mid[1] + prev[1]) / 2 - 6;
    const lw = Math.max(40, label.length * 8.5 + 16);
    labelSvg = `
      <rect x="${lx - lw / 2}" y="${ly - 12}" width="${lw}" height="17" rx="4" fill="${labelBg}" fill-opacity="0.92"/>
      <text x="${lx}" y="${ly}" text-anchor="middle" font-size="11" font-weight="600" fill="${color}">${esc(label)}</text>
    `;
  }
  return `<g><path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" ${dash} ${mEnd} ${mStart}/>${labelSvg}</g>`;
}

export function actor({ x, y, name, role = '', color = PALETTE.green }) {
  return `<g>
    <circle cx="${x}" cy="${y + 12}" r="11" fill="#ffffff" stroke="${color}" stroke-width="2"/>
    <line x1="${x}" y1="${y + 23}" x2="${x}" y2="${y + 47}" stroke="${color}" stroke-width="2"/>
    <line x1="${x - 16}" y1="${y + 32}" x2="${x + 16}" y2="${y + 32}" stroke="${color}" stroke-width="2"/>
    <line x1="${x}" y1="${y + 47}" x2="${x - 12}" y2="${y + 66}" stroke="${color}" stroke-width="2"/>
    <line x1="${x}" y1="${y + 47}" x2="${x + 12}" y2="${y + 66}" stroke="${color}" stroke-width="2"/>
    <text x="${x}" y="${y + 84}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${PALETTE.ink}">${esc(name)}</text>
    ${role ? `<text x="${x}" y="${y + 100}" text-anchor="middle" font-size="10.5" fill="${PALETTE.muted}">${esc(role)}</text>` : ''}
  </g>`;
}

export function useCase({ cx, cy, rx = 86, ry = 25, lines = [], fill = '#ffffff', stroke = PALETTE.green }) {
  const lh = 15;
  const startY = cy - ((lines.length - 1) * lh) / 2 + 4;
  return `<g filter="url(#cardShadow)">
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
    ${lines.map((l, i) => `<text x="${cx}" y="${startY + i * lh}" text-anchor="middle" font-size="12" font-weight="600" fill="${PALETTE.ink}">${esc(l)}</text>`).join('')}
  </g>`;
}

export function umlClass({ x, y, w, title, stereotype = '', attrs = [], methods = [], headerFill = PALETTE.greenSoft, stroke = PALETTE.greenBorder }) {
  const headH = stereotype ? 44 : 30;
  const attrH = attrs.length ? attrs.length * 17 + 12 : 14;
  const methH = methods.length ? methods.length * 17 + 12 : 14;
  const totalH = headH + attrH + methH;
  let svg = `<g filter="url(#cardShadow)">
    <rect x="${x}" y="${y}" width="${w}" height="${totalH}" rx="6" fill="#ffffff" stroke="${stroke}" stroke-width="1.5"/>
    <rect x="${x}" y="${y}" width="${w}" height="${headH}" rx="6" fill="${headerFill}" stroke="${stroke}" stroke-width="1.5"/>
    <rect x="${x}" y="${y + headH - 6}" width="${w}" height="6" fill="${headerFill}"/>
    <line x1="${x}" y1="${y + headH}" x2="${x + w}" y2="${y + headH}" stroke="${stroke}" stroke-width="1.2"/>
  `;
  if (stereotype) {
    svg += `<text x="${x + w / 2}" y="${y + 15}" text-anchor="middle" font-size="10.5" fill="${PALETTE.muted}">${esc(stereotype)}</text>`;
    svg += `<text x="${x + w / 2}" y="${y + 34}" text-anchor="middle" font-size="13" font-weight="700" fill="${PALETTE.ink}">${esc(title)}</text>`;
  } else {
    svg += `<text x="${x + w / 2}" y="${y + 20}" text-anchor="middle" font-size="13" font-weight="700" fill="${PALETTE.ink}">${esc(title)}</text>`;
  }
  let cy = y + headH + 17;
  for (const a of attrs) {
    svg += `<text x="${x + 10}" y="${cy}" class="mono" font-size="10.8" fill="${PALETTE.secondary}">${esc(a)}</text>`;
    cy += 17;
  }
  const sepY = y + headH + attrH;
  svg += `<line x1="${x}" y1="${sepY}" x2="${x + w}" y2="${sepY}" stroke="${stroke}" stroke-width="1"/>`;
  cy = sepY + 17;
  for (const m of methods) {
    svg += `<text x="${x + 10}" y="${cy}" class="mono" font-size="10.8" fill="${PALETTE.ink}">${esc(m)}</text>`;
    cy += 17;
  }
  svg += `</g>`;
  return { svg, h: totalH };
}

export function erEntity({ x, y, w, name, subtitle = '', fields = [], headerFill = PALETTE.green, stroke = PALETTE.greenBorder }) {
  const headH = subtitle ? 40 : 28;
  const rowH = 20;
  const totalH = headH + fields.length * rowH + 8;
  let svg = `<g filter="url(#cardShadow)">
    <rect x="${x}" y="${y}" width="${w}" height="${totalH}" rx="7" fill="#ffffff" stroke="${stroke}" stroke-width="1.5"/>
    <rect x="${x}" y="${y}" width="${w}" height="${headH}" rx="7" fill="${headerFill}"/>
    <rect x="${x}" y="${y + headH - 7}" width="${w}" height="7" fill="${headerFill}"/>
    <text x="${x + 12}" y="${y + 19}" font-size="12.5" font-weight="700" fill="#ffffff">${esc(name)}</text>
    ${subtitle ? `<text x="${x + 12}" y="${y + 34}" font-size="10.5" fill="#dcebe1">${esc(subtitle)}</text>` : ''}
  `;
  let ry = y + headH + 17;
  for (const f of fields) {
    const [keyTag, colName, colType] = f;
    const tagColor = keyTag === 'PK' ? PALETTE.amber : keyTag === 'FK' ? PALETTE.blue : keyTag === 'UK' ? PALETTE.purple : PALETTE.muted;
    if (keyTag) {
      svg += `<rect x="${x + 8}" y="${ry - 11}" width="26" height="14" rx="3" fill="${tagColor}" fill-opacity="0.14"/>`;
      svg += `<text x="${x + 21}" y="${ry - 1}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${tagColor}">${esc(keyTag)}</text>`;
    }
    svg += `<text x="${x + 40}" y="${ry}" class="mono" font-size="11" font-weight="${keyTag ? '700' : '500'}" fill="${PALETTE.ink}">${esc(colName)}</text>`;
    svg += `<text x="${x + w - 10}" y="${ry}" text-anchor="end" class="mono" font-size="10" fill="${PALETTE.muted}">${esc(colType)}</text>`;
    ry += rowH;
  }
  svg += `</g>`;
  return { svg, h: totalH };
}

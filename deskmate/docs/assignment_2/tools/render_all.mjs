// 离线渲染管线：
// 1. 将 figures/*.svg 导出为 2x 高清 PNG（供博客园及墨刀使用）
// 2. 自动截取 prototype/index.html 的 13 张高保真前后台原型截图
// 3. 将《OK_系统设计说明书.md》与《OK_数据库设计说明书.md》排版为国标风格 HTML 并导出正式 PDF
// 4. 将两份最终 PDF 同步复制至 deskmate/ 根目录

import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const toolDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(toolDir, '..');
const deskmateRoot = path.resolve(root, '../..');
const figuresDir = path.join(root, 'figures');
const protoHtml = path.join(root, 'prototype/index.html');
const edgeBin = process.env.EDGE_PATH || process.env.CHROME_PATH || '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';
const tmpBase = await fs.mkdtemp(path.join(os.tmpdir(), 'deskmate-render-'));

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

async function cropPngTop(pngPath, targetW, targetH) {
  const buf = await fs.readFile(pngPath);
  let pos = 8;
  let ihdr = null;
  const idats = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.subarray(pos + 4, pos + 8).toString('ascii');
    const data = buf.subarray(pos + 8, pos + 8 + len);
    pos += 12 + len;
    if (type === 'IHDR') ihdr = Buffer.from(data);
    else if (type === 'IDAT') idats.push(data);
    else if (type === 'IEND') break;
  }
  const w = ihdr.readUInt32BE(0);
  const h = ihdr.readUInt32BE(4);
  const colorType = ihdr[9];
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 4;
  if (w === targetW && h === targetH) return;
  const raw = zlib.inflateSync(Buffer.concat(idats));
  const rowBytes = w * bpp;
  const stride = 1 + rowBytes;
  const outH = Math.min(targetH, h);
  const outW = Math.min(targetW, w);
  const outRowBytes = outW * bpp;
  const outRaw = Buffer.alloc(outH * (1 + outRowBytes));
  let prev = Buffer.alloc(rowBytes);
  const cur = Buffer.alloc(rowBytes);
  for (let y = 0; y < outH; y++) {
    const off = y * stride;
    const f = raw[off];
    for (let x = 0; x < rowBytes; x++) {
      const v = raw[off + 1 + x];
      const a = x >= bpp ? cur[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      let val = v;
      if (f === 1) val = (v + a) & 0xff;
      else if (f === 2) val = (v + b) & 0xff;
      else if (f === 3) val = (v + ((a + b) >> 1)) & 0xff;
      else if (f === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        const pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        val = (v + pr) & 0xff;
      }
      cur[x] = val;
    }
    const outOff = y * (1 + outRowBytes);
    outRaw[outOff] = 0;
    cur.copy(outRaw, outOff + 1, 0, outRowBytes);
    cur.copy(prev);
  }
  ihdr.writeUInt32BE(outW, 0);
  ihdr.writeUInt32BE(outH, 4);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const outBuf = Buffer.concat([
    sig,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', zlib.deflateSync(outRaw)),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
  await fs.writeFile(pngPath, outBuf);
}

function runEdge(args) {
  const userDataDir = path.join(tmpBase, `profile-${Math.random().toString(36).slice(2, 8)}`);
  execFileSync(edgeBin, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--use-gl=swiftshader',
    '--hide-scrollbars',
    `--user-data-dir=${userDataDir}`,
    ...args,
  ], { stdio: 'pipe' });
}

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderInline(text) {
  let out = escHtml(text);
  // 行内代码先占位，避免内部符号被误解析
  const codes = [];
  out = out.replace(/`([^`]+)`/g, (_, c) => {
    const idx = codes.length;
    codes.push(`<code>${c}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => `<a href="${url}">${label}</a>`);
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  out = out.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codes[Number(idx)]);
  return out;
}

function parseMarkdown(mdText, baseDir) {
  const lines = mdText.replace(/\r\n/g, '\n').split('\n');
  let i = 0;
  let html = '';
  const toc = [];
  let h2Count = 0;

  while (i < lines.length) {
    const line = lines[i];

    // 分页符注释
    if (line.trim() === '<!-- pagebreak -->') {
      html += '<div class="page-break"></div>\n';
      i++;
      continue;
    }

    // 水平分割线（若紧邻下一个二级章标题则忽略，避免章前分页产生空白页）
    if (/^---+$/.test(line.trim())) {
      let j = i + 1;
      while (j < lines.length && !lines[j].trim()) j++;
      if (j < lines.length && /^##\s+/.test(lines[j])) {
        i++;
        continue;
      }
      html += '<hr/>\n';
      i++;
      continue;
    }

    // 代码块
    const fenceMatch = line.match(/^```(\w*)/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || 'text';
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      html += `<div class="code-wrap"><div class="code-lang">${escHtml(lang)}</div><pre><code>${escHtml(codeLines.join('\n'))}</code></pre></div>\n`;
      continue;
    }

    // 标题
    const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      const rawTitle = hMatch[2].trim();
      const id = `sec-${toc.length + 1}`;
      if (level === 2 || level === 3) {
        if (level === 2) h2Count++;
        toc.push({ level, title: rawTitle, id });
      }
      const cls = level === 2 && h2Count > 1 ? ' class="chapter-start"' : '';
      html += `<h${level} id="${id}"${cls}>${renderInline(rawTitle)}</h${level}>\n`;
      i++;
      continue;
    }

    // 独立图片行 ![alt](src)
    const imgMatch = line.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const alt = imgMatch[1];
      const src = imgMatch[2];
      let figureInner = '';
      if (src.endsWith('.svg')) {
        // SVG 直接内联或以 img 引入（file URL 同样高清矢量）
        const fileUri = pathToFileURL(path.resolve(baseDir, src)).href;
        figureInner = `<img src="${fileUri}" alt="${escHtml(alt)}"/>`;
      } else {
        const fileUri = pathToFileURL(path.resolve(baseDir, src)).href;
        figureInner = `<img src="${fileUri}" alt="${escHtml(alt)}"/>`;
      }
      html += `<figure>${figureInner}<figcaption>${escHtml(alt)}</figcaption></figure>\n`;
      i++;
      continue;
    }

    // 表格（支持单元格内转义管道符 \| ）
    if (line.trim().startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|/.test(lines[i + 1].trim())) {
      const parseRow = (r) => r
        .replace(/\\\|/g, '\u0000PIPE\u0000')
        .trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map(c => c.replace(/\u0000PIPE\u0000/g, '|').trim());
      const headers = parseRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      html += '<table><thead><tr>' + headers.map(h => `<th>${renderInline(h)}</th>`).join('') + '</tr></thead><tbody>';
      for (const row of rows) {
        html += '<tr>' + row.map(c => `<td>${renderInline(c.replace(/<br\s*\/?>/g, '\n'))}</td>`.replace(/\n/g, '<br/>')).join('') + '</tr>';
      }
      html += '</tbody></table>\n';
      continue;
    }

    // 引用块
    if (line.trim().startsWith('>')) {
      const qLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      html += `<blockquote>${qLines.map(q => `<p>${renderInline(q)}</p>`).join('')}</blockquote>\n`;
      continue;
    }

    // 无序列表
    if (/^[-*]\s+/.test(line.trim())) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      html += '<ul>' + items.map(it => `<li>${renderInline(it)}</li>`).join('') + '</ul>\n';
      continue;
    }

    // 有序列表
    if (/^\d+\.\s+/.test(line.trim())) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      html += '<ol>' + items.map(it => `<li>${renderInline(it)}</li>`).join('') + '</ol>\n';
      continue;
    }

    // 空行
    if (!line.trim()) {
      i++;
      continue;
    }

    // 普通段落
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('|') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('![') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      lines[i].trim() !== '<!-- pagebreak -->'
    ) {
      pLines.push(lines[i].trim());
      i++;
    }
    html += `<p>${renderInline(pLines.join(' '))}</p>\n`;
  }

  return { html, toc };
}

function buildDocHtml({ docTitle, docCode, docSub, mdText, baseDir }) {
  const { html, toc } = parseMarkdown(mdText, baseDir);
  const tocHtml = toc.map(item =>
    `<div class="toc-item toc-l${item.level}"><a href="#${item.id}">${escHtml(item.title)}</a></div>`
  ).join('\n');

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<title>${escHtml(docTitle)}</title>
<style>
  @page {
    size: A4;
    margin: 20mm 16mm 20mm 16mm;
  }
  * { box-sizing: border-box; }
  body {
    font-family: "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif;
    color: #1d2621;
    font-size: 9.8pt;
    line-height: 1.65;
    margin: 0;
  }
  .cover {
    min-height: 248mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 18mm 10mm 10mm;
    border-top: 6px solid #315d46;
    page-break-after: always;
  }
  .cover-top { display: flex; justify-content: space-between; font-size: 9.5pt; color: #58655c; border-bottom: 1px solid #d7e0d9; padding-bottom: 4mm; }
  .cover-main { margin: 22mm 0; }
  .cover-kicker { font-size: 10pt; letter-spacing: 1.5px; color: #315d46; font-weight: 700; margin-bottom: 5mm; }
  .cover-title { font-size: 26pt; font-weight: 800; line-height: 1.3; color: #16221b; margin: 0 0 6mm; }
  .cover-sub { font-size: 12pt; color: #4d5b52; line-height: 1.6; max-width: 150mm; }
  .cover-meta { width: 100%; border-collapse: collapse; font-size: 9.5pt; margin-top: 10mm; }
  .cover-meta th, .cover-meta td { border: 0.6pt solid #cfd8d1; padding: 3mm 4mm; text-align: left; }
  .cover-meta th { background: #eef4ef; width: 32%; color: #214231; font-weight: 700; }
  .cover-foot { text-align: center; font-size: 9pt; color: #6c7a70; border-top: 1px solid #d7e0d9; padding-top: 4mm; }

  .toc-page { page-break-after: always; }
  .toc-title { font-size: 16pt; font-weight: 700; color: #214231; border-bottom: 2px solid #315d46; padding-bottom: 2.5mm; margin: 0 0 5mm; }
  .toc-item { line-height: 1.75; }
  .toc-l2 { font-weight: 700; font-size: 10pt; margin-top: 2mm; color: #1d2621; }
  .toc-l3 { padding-left: 6mm; font-size: 9.2pt; color: #4c5c52; }
  .toc-item a { color: inherit; text-decoration: none; }

  h1 { display: none; }
  h2 {
    font-size: 15pt; font-weight: 700; color: #1c3a2a;
    border-bottom: 1.5pt solid #315d46; padding-bottom: 2mm; margin: 8mm 0 4mm;
    break-after: avoid;
  }
  h2.chapter-start { page-break-before: always; margin-top: 0; }
  h3 { font-size: 12pt; font-weight: 700; color: #244736; margin: 5mm 0 2.5mm; break-after: avoid; }
  h4 { font-size: 10.5pt; font-weight: 700; color: #2f5872; margin: 4mm 0 2mm; break-after: avoid; }
  p { margin: 0 0 2.8mm; orphans: 3; widows: 3; text-align: justify; }
  ul, ol { margin: 1.5mm 0 3.5mm; padding-left: 6.5mm; }
  li { margin-bottom: 1.2mm; }
  blockquote {
    margin: 3mm 0; padding: 2.5mm 4mm; background: #f3f7f4;
    border-left: 3pt solid #315d46; font-size: 9.2pt; color: #36453c; break-inside: avoid;
  }
  blockquote p { margin: 0 0 1mm; }
  table { border-collapse: collapse; width: 100%; font-size: 8.6pt; margin: 3mm 0 5mm; table-layout: auto; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
  th, td { border: 0.5pt solid #cfd8d1; padding: 1.8mm 2.3mm; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
  th { background: #eaf1ec; color: #1c3a2a; font-weight: 700; }
  code { font-family: "SFMono-Regular", Menlo, Consolas, monospace; font-size: 8.4pt; background: #f1f4f1; padding: 0.3mm 1mm; border-radius: 2pt; overflow-wrap: anywhere; }
  .code-wrap { margin: 3mm 0 4.5mm; border: 0.6pt solid #d4ddd6; border-radius: 4pt; overflow: hidden; break-inside: avoid; }
  .code-lang { background: #eef3ef; color: #315d46; font-size: 7.8pt; font-weight: 700; padding: 1mm 3mm; border-bottom: 0.5pt solid #d4ddd6; text-transform: uppercase; }
  pre { margin: 0; padding: 2.8mm 3.2mm; background: #fafbfa; font-family: "SFMono-Regular", Menlo, Consolas, monospace; font-size: 7.8pt; line-height: 1.45; white-space: pre-wrap; overflow-wrap: anywhere; }
  pre code { background: none; padding: 0; }
  figure { margin: 4mm 0 5mm; text-align: center; break-inside: avoid; }
  figure img { max-width: 100%; max-height: 185mm; width: auto; height: auto; border: 0.5pt solid #dce3dd; border-radius: 4pt; background: #fff; }
  figcaption { font-size: 8.8pt; color: #4c5c52; font-weight: 600; margin-top: 2mm; }
  hr { border: none; border-top: 0.6pt solid #dce3dd; margin: 4mm 0; }
  a { color: #2f5872; text-decoration: none; }
  .page-break { page-break-after: always; }
</style>
</head>
<body>
  <section class="cover">
    <div class="cover-top">
      <span>广东工业大学计算机学院 · 2024 级软件工程</span>
      <span>文档编号：${escHtml(docCode)} · 版本 V1.0</span>
    </div>
    <div class="cover-main">
      <div class="cover-kicker">DESKMATE 桌伴智能桌面助手 · GB/T 8567-2006 规范文档</div>
      <h1 style="display:block;" class="cover-title">${escHtml(docTitle)}</h1>
      <p class="cover-sub">${escHtml(docSub)}</p>
      <table class="cover-meta">
        <tr><th>项目名称</th><td>DeskMate 桌伴（Desktop OS Copilot）</td></tr>
        <tr><th>团队名称</th><td>OK 团队</td></tr>
        <tr><th>团队成员</th><td>赵海翔（3124004113 · 硬件与边缘端）<br/>何卓文（3124004132 · 前端与健康算法）<br/>吴与同（3124004108 · 后端平台与多智能体）</td></tr>
        <tr><th>编制依据</th><td>GB/T 8567-2006《计算机软件文档编制规范》、PRD v0.2、ARCHITECTURE v0.2、CONTRACTS v2</td></tr>
        <tr><th>编制日期</th><td>2026 年 11 月 19 日</td></tr>
      </table>
    </div>
    <div class="cover-foot">OK 团队 · 课程项目设计文档 · 仓库地址：github.com/IntZhx2/IntZhx2/tree/main/deskmate</div>
  </section>
  <section class="toc-page">
    <div class="toc-title">目 录</div>
    ${tocHtml}
  </section>
  <article>
    ${html}
  </article>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// 主流程
// ---------------------------------------------------------------------------
try {
  // 1. SVG -> 2x 高清 PNG
  const svgFiles = (await fs.readdir(figuresDir)).filter(n => n.endsWith('.svg')).sort();
  console.log(`[1/4] Rendering ${svgFiles.length} SVG diagrams to high-DPI PNG...`);
  for (const name of svgFiles) {
    const svgPath = path.join(figuresDir, name);
    const svgText = await fs.readFile(svgPath, 'utf8');
    const vbMatch = svgText.match(/viewBox="([^"]+)"/);
    const [, , vw, vh] = (vbMatch ? vbMatch[1] : '0 0 1440 900').split(/[\s,]+/).map(Number);
    const wrapHtml = path.join(tmpBase, name.replace('.svg', '.html'));
    await fs.writeFile(
      wrapHtml,
      `<!doctype html><html><body style="margin:0;padding:0;background:#fff;overflow:hidden;"><img src="${pathToFileURL(svgPath).href}" style="display:block;width:${vw}px;height:${vh}px;"/></body></html>`
    );
    const pngPath = svgPath.replace('.svg', '.png');
    const winW = Math.ceil(vw);
    const winH = Math.ceil(vh);
    runEdge([
      `--screenshot=${pngPath}`,
      `--window-size=${winW},${winH + 80}`,
      '--force-device-scale-factor=2',
      pathToFileURL(wrapHtml).href,
    ]);
    await cropPngTop(pngPath, winW * 2, winH * 2);
    console.log(`  ✓ ${name} -> ${path.basename(pngPath)} (${vw}x${vh} @2x)`);
  }

  // 2. 截取 13 张高保真原型截图
  const protoShots = [
    { view: 'front_login', out: 'proto_front_01_login.png', w: 1440, h: 900 },
    { view: 'front_dashboard', out: 'proto_front_02_dashboard.png', w: 1440, h: 1020 },
    { view: 'front_workspaces', out: 'proto_front_03_workspaces.png', w: 1440, h: 860 },
    { view: 'front_chat', out: 'proto_front_04_chat.png', w: 1440, h: 900 },
    { view: 'front_reports', out: 'proto_front_05_reports.png', w: 1440, h: 880 },
    { view: 'front_demo', out: 'proto_front_06_demo.png', w: 1440, h: 840 },
    { view: 'front_settings', out: 'proto_front_07_settings.png', w: 1440, h: 840 },
    { view: 'front_mobile', out: 'proto_front_08_mobile.png', w: 390, h: 844 },
    { view: 'admin_overview', out: 'proto_admin_01_overview.png', w: 1440, h: 840 },
    { view: 'admin_users', out: 'proto_admin_02_users.png', w: 1440, h: 820 },
    { view: 'admin_devices_tools', out: 'proto_admin_03_devices_tools.png', w: 1440, h: 860 },
    { view: 'admin_voicelog', out: 'proto_admin_04_voicelog.png', w: 1440, h: 780 },
    { view: 'admin_rules', out: 'proto_admin_05_rules.png', w: 1440, h: 820 },
  ];
  console.log(`[2/4] Capturing ${protoShots.length} high-fidelity prototype views...`);
  for (const s of protoShots) {
    const outPng = path.join(figuresDir, s.out);
    const url = `${pathToFileURL(protoHtml).href}?view=${s.view}&capture=1`;
    runEdge([
      `--screenshot=${outPng}`,
      `--window-size=${s.w},${s.h + 80}`,
      '--force-device-scale-factor=2',
      url,
    ]);
    await cropPngTop(outPng, s.w * 2, s.h * 2);
    console.log(`  ✓ ${s.view} -> ${s.out} (${s.w}x${s.h})`);
  }

  // 3. 编译国标说明书 Markdown -> HTML -> PDF
  const docs = [
    {
      md: 'OK_系统设计说明书.md',
      html: 'OK_系统设计说明书.html',
      pdf: 'OK_系统设计说明书.pdf',
      code: 'DM-SDD-001',
      title: 'OK_系统设计说明书',
      sub: 'DeskMate 桌伴桌面智能体系统概要设计与原型架构说明书（含 UML 用例/活动/类/时序/协作建模与接口契约规范）',
    },
    {
      md: 'OK_数据库设计说明书.md',
      html: 'OK_数据库设计说明书.html',
      pdf: 'OK_数据库设计说明书.pdf',
      code: 'DM-DBDD-001',
      title: 'OK_数据库设计说明书',
      sub: 'DeskMate 桌伴系统数据库概念设计（E-R）、逻辑关系模型、SQLite 物理建表与 SQLModel 对象关系映射（ORM）说明书',
    },
  ];
  console.log('[3/4] Compiling GB/T 8567 Markdown specifications to HTML & PDF...');
  for (const d of docs) {
    const mdPath = path.join(root, d.md);
    const exists = await fs.access(mdPath).then(() => true).catch(() => false);
    if (!exists) {
      console.log(`  - Skip missing ${d.md}`);
      continue;
    }
    const mdText = await fs.readFile(mdPath, 'utf8');
    const htmlContent = buildDocHtml({ docTitle: d.title, docCode: d.code, docSub: d.sub, mdText, baseDir: root });
    const htmlOut = path.join(root, d.html);
    const pdfOut = path.join(root, d.pdf);
    await fs.writeFile(htmlOut, htmlContent, 'utf8');
    runEdge([
      `--print-to-pdf=${pdfOut}`,
      '--no-pdf-header-footer',
      '--virtual-time-budget=3000',
      pathToFileURL(htmlOut).href,
    ]);
    // 同步副本到 deskmate/ 根目录（用户确认需求 #2）
    const rootCopy = path.join(deskmateRoot, d.pdf);
    await fs.copyFile(pdfOut, rootCopy);
    const stat = await fs.stat(pdfOut);
    console.log(`  ✓ ${d.pdf} (${(stat.size / 1024 / 1024).toFixed(2)} MB) + copied to deskmate/${d.pdf}`);
  }
  console.log('[4/4] All assets rendered successfully.');
} finally {
  await fs.rm(tmpBase, { recursive: true, force: true });
}

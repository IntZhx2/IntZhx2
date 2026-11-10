import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildFiguresPart1 } from './build_figures_1.mjs';
import { buildFiguresPart2 } from './build_figures_2.mjs';

const toolDir = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(toolDir, '../figures');
await fs.mkdir(outDir, { recursive: true });
await buildFiguresPart1(outDir);
await buildFiguresPart2(outDir);
const files = (await fs.readdir(outDir)).filter(f => f.endsWith('.svg')).sort();
console.log(`Generated ${files.length} SVG diagrams:\n` + files.join('\n'));

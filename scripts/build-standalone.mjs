import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const projectRoot = process.cwd();
const outDir = path.join(projectRoot, 'dist-standalone');
const fileName = 'FitBlueprint-科学健身减脂计划.html';
const localTarget = path.join(outDir, fileName);

const copyToDesktop =
  process.argv.includes('--copy-desktop') || process.env.COPY_TO_DESKTOP === '1';

const files = fs.readdirSync(outDir);
const cssContents = files
  .filter((f) => f.endsWith('.css'))
  .map((f) => fs.readFileSync(path.join(outDir, f), 'utf8'))
  .join('\n');

const jsFile = files.find((f) => f === 'bundle.js') || files.find((f) => f.endsWith('.js'));
if (!jsFile) {
  throw new Error('Standalone JS bundle not found in dist-standalone');
}

const rawJs = fs.readFileSync(path.join(outDir, jsFile), 'utf8');
const safeJs = rawJs.replace(/<\/script>/gi, '<\\/script>');
const safeCss = cssContents.replace(/<\/style>/gi, '<\\/style>');

const html = `<!doctype html>
<html lang="zh-CN" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#000000" />
    <title>FitBlueprint · 全人群科学健身减脂执行引擎</title>
    <meta
      name="description"
      content="基于 2023–2026 运动科学与临床营养共识的全人群减脂、身体重组与科学增肌执行工具。"
    />
    <link
      rel="icon"
      type="image/svg+xml"
      href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%2330D158'/%3E%3Cpath d='M12 34h10l6-14 8 24 6-14h10' fill='none' stroke='%23ffffff' stroke-width='5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"
    />
    <style>
${safeCss}
    </style>
  </head>
  <body class="bg-black text-white antialiased selection:bg-[#30D158]/25 selection:text-white">
    <div id="root"></div>
    <script>
${safeJs}
    </script>
  </body>
</html>
`;

fs.writeFileSync(localTarget, html, 'utf8');

const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Standalone HTML generated (${sizeKb} KB):`);
console.log(` - ${localTarget}`);

if (copyToDesktop) {
  const desktopDir = path.join(os.homedir(), 'Desktop');
  if (fs.existsSync(desktopDir)) {
    const desktopTarget = path.join(desktopDir, fileName);
    fs.writeFileSync(desktopTarget, html, 'utf8');
    console.log(` - ${desktopTarget}`);
  } else {
    console.warn(`Desktop directory not found, skipped copy: ${desktopDir}`);
  }
}

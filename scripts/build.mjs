// Bundles src/ui/main.ts and puts it, with the styles, into one page: dist/index.html.
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { watch } from 'node:fs';
import { createServer } from 'node:http';

async function make() {
  const js = await build({ entryPoints: ['src/ui/main.ts'], bundle: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8', loader: { '.webp': 'dataurl' } });
  const page = await readFile('src/ui/index.html', 'utf8'), css = await readFile('src/ui/style.css', 'utf8');
  const html = page.replace('/*STYLE*/', () => css).replace('/*SCRIPT*/', () => js.outputFiles[0].text.replaceAll('</script', '<\\/script'));
  await mkdir('dist', { recursive: true });
  await writeFile('dist/index.html', html);
  console.log(`dist/index.html ${(html.length / 1024).toFixed(0)} KB`);
}
await make();

if (process.argv.includes('--serve')) {
  let timer;
  watch('src', { recursive: true }, () => { clearTimeout(timer); timer = setTimeout(() => make().catch(e => console.error(e.message)), 80); });
  createServer(async (_, res) => { res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(await readFile('dist/index.html')); })
    .listen(5173, () => console.log('http://localhost:5173 (rebuilds when you save; refresh the page)'));
}

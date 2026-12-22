// Keep the first usable frame independent of secondary requests on GitHub Pages.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = path => readFileSync(path, 'utf8');
const inline = (path, mime) => 'data:' + mime + ';base64,' + readFileSync(path).toString('base64');
const minify = (input, flags) => execFileSync(process.env.ESBUILD || 'esbuild',
  ['--minify', '--charset=utf8', '--target=es2021', ...flags], {input, encoding: 'utf8'});

const posters = Object.fromEntries(['camellia','skull','swallow','alice','paper','bone','brain','hand'].map(key =>
  [key, inline('assets/light/' + key + '-tiny.webp', 'image/webp')]));
const sources = ['projects.js', 'journal.js', 'media.js', 'anatomy/atlas.js', 'site.js'];
const js = minify([
  "import {mountHome} from './garden/home.js';",
  "import {showProfile} from './profile/pages.js';",
  'const previews = ' + JSON.stringify(posters) + ';',
  ...sources.map(read),
  'Object.assign(window, {select, resetBoard, zoomTo, showProcess, state});'
].join('\n'), ['--bundle', '--format=iife', '--sourcefile=portfolio.js']);

const styles = ['style.css', 'journal.css', 'garden/home.css', 'profile/pages.css', 'media.css', 'anatomy/atlas.css'];
let css = styles.map(file => read(file).replaceAll('../assets/', 'assets/')).join('\n');
for (const font of ['title', 'mark']) {
  const path = 'assets/fonts/' + font + '.woff2';
  css = css.replaceAll(path, inline(path, 'font/woff2'));
}
css = minify(css.replaceAll('assets/grain.svg', inline('assets/grain.svg', 'image/svg+xml')), ['--loader=css']);
const html = read('shell.html')
  .replace('<!-- styles -->', () => '<style>' + css + '</style>')
  .replace('<!-- app -->', () => '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>');
writeFileSync('index.html', html);

// Bundle the game logic. Keep the pinned Three.js module separately cacheable.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

execFileSync(process.env.ESBUILD || 'esbuild', [
  'atelier/atelier.js', '--bundle', '--external:three', '--format=esm',
  '--target=es2022', '--charset=utf8', '--minify', '--outfile=game.js'
], {cwd:fileURLToPath(new URL('.', import.meta.url)), stdio:'inherit'});

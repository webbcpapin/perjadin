import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

await build({
  entryPoints: ['scripts/apps-script-rsa.cjs'],
  outfile: 'apps-script-build/EperjadinRsa.gs',
  bundle: true,
  platform: 'browser',
  format: 'iife',
  globalName: 'EperjadinRsa',
  // Forge assumes a browser or Node; Apps Script V8 has neither navigator nor self.
  define: { self: 'globalThis', 'navigator.appName': '"Netscape"' },
  target: 'es2020',
  minify: true,
  legalComments: 'eof',
});

const server = await readFile('Code_ePerjadin_V5_secure.gs', 'utf8');
const verifySignature = await readFile('apps-script-build/EperjadinRsa.gs', 'utf8');
await writeFile('apps-script-build/Code.gs', server.trimEnd() + '\n\n' + verifySignature);
const tabs = runInNewContext(server + '\nINTAKE_SHEETS;');
await writeFile('apps-script-build/Header-Spreadsheet.txt', Object.entries(tabs)
  .map(([name, columns]) => '[' + name + ']\r\n' + columns.join('\t')).join('\r\n\r\n') + '\r\n');

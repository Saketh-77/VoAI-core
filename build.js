// dist/voai-core.js: the whole core, every language and the screen text in one script that defines VoAICore.
// For hosts with a JavaScript engine but no module loader (JavaScriptCore on iOS, embedded engines on Android).
import { build } from 'esbuild';

await build({
  entryPoints: ['src/index.js'], outfile: 'dist/voai-core.js', bundle: true, format: 'iife', globalName: 'VoAICore',
  platform: 'neutral', target: 'es2022', charset: 'utf8', legalComments: 'none', logLevel: 'warning',
});

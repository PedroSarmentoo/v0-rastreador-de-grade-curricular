// Runner de testes sem dependências novas: transpila TS com o `typescript` do projeto
// e executa os arquivos *.test.ts com o runner nativo do Node (node:test).
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const out = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: 'commonjs', target: 'es2019', esModuleInterop: true },
    fileName: filename,
  }).outputText;
  module._compile(out, filename);
};

function achar(dir, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) achar(p, acc);
    else if (e.name.endsWith('.test.ts')) acc.push(p);
  }
  return acc;
}

for (const f of achar(path.join(__dirname, '..', 'src'))) require(f);

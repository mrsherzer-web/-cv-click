#!/usr/bin/env node
// Scope-safe renaming for the recovered (minified-name) modules.
//
//   node tools/recovery/locals.cjs list src/world/Sky.js            # every local binding: id, name, kind, where
//   node tools/recovery/locals.cjs apply src/world/Sky.js map.json  # map.json: { "<id>": "newName", ... }
//
// ids are "line:col" of the binding's declaration in the file as it is NOW (re-run `list` after
// each `apply`, positions move). Renames go through the parser's scope analysis, so a rename can
// never capture or shadow another variable: if the new name is taken in a scope the binding is
// visible in, that entry is skipped and reported. The file is re-formatted with prettier.
const fs = require('fs');
const R = '/home/user/recovery/tools/node_modules/';
const parser = require(R + '@babel/parser');
const traverse = require(R + '@babel/traverse').default;
const generate = require(R + '@babel/generator').default;
const prettier = require(R + 'prettier');
const [cmd, file, mapFile] = process.argv.slice(2);
const code = fs.readFileSync(file, 'utf8');
const ast = parser.parse(code, { sourceType: 'module', attachComment: true });
const lines = code.split('\n');
const all = [];
const seen = new Set();
traverse(ast, {
  Scopable(p) {
    if (p.isProgram()) return;
    let label = '';
    const fn = p.isFunction() ? p : p.getFunctionParent();
    if (fn) {
      const n = fn.node, par = fn.parentPath;
      label = (n.key && (n.key.name || n.key.value)) || (n.id && n.id.name) || (par.isVariableDeclarator() && par.node.id.name) || (par.isObjectProperty() && (par.node.key.name || par.node.key.value)) || (par.isAssignmentExpression() && generate(par.node.left).code) || 'fn';
      const cls = fn.findParent((q) => q.isClassDeclaration() || q.isClassExpression());
      if (cls && cls.node.id) label = cls.node.id.name + '.' + label;
    }
    for (const [name, b] of Object.entries(p.scope.bindings)) {
      if (seen.has(b.identifier) || b.path.isClassDeclaration() || b.path.isClassExpression()) continue;
      seen.add(b.identifier);
      const loc = b.identifier.loc.start;
      all.push({ id: `${loc.line}:${loc.column}`, name, kind: b.kind, scope: p.scope, label, refs: b.referencePaths.length, text: (lines[loc.line - 1] || '').trim().slice(0, 110) });
    }
  },
});
if (cmd === 'list') {
  for (const b of all) console.log(`${b.id}\t${b.name}\t${b.kind}\t${b.label}\trefs=${b.refs}\t| ${b.text}`);
  console.error(`${all.length} local bindings`);
} else if (cmd === 'apply') {
  const map = JSON.parse(fs.readFileSync(mapFile, 'utf8'));
  const RESERVED = new Set(['break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default', 'delete', 'do', 'else', 'export', 'extends', 'finally', 'for', 'function', 'if', 'import', 'in', 'instanceof', 'new', 'return', 'super', 'switch', 'this', 'throw', 'try', 'typeof', 'var', 'void', 'while', 'with', 'yield', 'let', 'static', 'enum', 'await', 'null', 'true', 'false', 'arguments', 'eval', 'undefined']);
  let done = 0; const skipped = [];
  const byId = new Map(all.map((b) => [b.id, b]));
  for (const [id, to] of Object.entries(map)) {
    const b = byId.get(id);
    if (!b) { skipped.push(`${id}: no binding declared there`); continue; }
    if (b.name === to) continue;
    if (!/^[A-Za-z_$][\w$]*$/.test(to) || RESERVED.has(to)) { skipped.push(`${id} ${b.name} -> ${to}: not a usable identifier`); continue; }
    const binding = b.scope.getOwnBinding(b.name);
    if (!binding) { skipped.push(`${id} ${b.name}: binding vanished (renamed twice?)`); continue; }
    // the new name must be free here, in every scope a reference sits in, and must not hide an outer name that those scopes use
    let clash = b.scope.hasBinding(to) || b.scope.hasGlobal(to) || b.scope.hasReference(to);
    for (const rp of [...binding.referencePaths, ...binding.constantViolations]) { let s = rp.scope; while (s && s !== b.scope) { if (s.hasOwnBinding(to)) clash = true; s = s.parent; } }
    // ...and nothing inside may already refer to (or declare) that name; property names don't count
    if (!clash) b.scope.path.traverse({ Identifier(q) { if (q.node.name === to && (q.isReferencedIdentifier() || q.isBindingIdentifier())) clash = true; } });
    if (clash) { skipped.push(`${id} ${b.name} -> ${to}: "${to}" is already used in that scope`); continue; }
    b.scope.rename(b.name, to);
    b.name = to;
    done++;
  }
  prettier.format(generate(ast, { comments: true, retainLines: false, jsescOption: { minimal: true } }).code, { parser: 'babel', singleQuote: true, printWidth: 150, trailingComma: 'all' }).then((out) => {
    fs.writeFileSync(file, out);
    console.log(`renamed ${done}, skipped ${skipped.length}`);
    for (const s of skipped) console.log('  skipped ' + s);
  });
} else { console.log('usage: locals.cjs list <file> | apply <file> <map.json>'); process.exit(2); }

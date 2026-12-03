#!/usr/bin/env node
// Proves that a cleaned-up module still does exactly what the recovered baseline does.
// Both files are normalised (local names -> canonical ids, comments/formatting/number
// spelling dropped, const/let merged, single statements wrapped in blocks, THREE.<constant>
// folded to its value, declarations split) and must then be identical.
//
//   node tools/recovery/alpha-check.cjs src/world/Sky.js            # vs tools/recovery/baseline/world/Sky.js
//   node tools/recovery/alpha-check.cjs a.js b.js                   # any two files
const fs = require('fs');
const path = require('path');
const R = '/home/user/recovery/tools/node_modules/';
const parser = require(R + '@babel/parser');
const traverse = require(R + '@babel/traverse').default;
const generate = require(R + '@babel/generator').default;
const t = require(R + '@babel/types');
let THREE = {};
try { THREE = require(path.resolve(__dirname, '../../node_modules/three/build/three.cjs')); } catch (e) { /* constants stay symbolic */ }

function canon(file) {
  const code = fs.readFileSync(file, 'utf8');
  const ast = parser.parse(code, { sourceType: 'module' });
  let n = 0;
  traverse(ast, {
    // structure first
    VariableDeclaration(p) {
      p.node.kind = 'let';
      if (p.node.declarations.length > 1 && !p.parentPath.isFor()) p.replaceWithMultiple(p.node.declarations.map((d) => t.variableDeclaration('let', [d])));
    },
    'IfStatement|WhileStatement|ForStatement|ForInStatement|ForOfStatement|DoWhileStatement'(p) {
      for (const k of ['consequent', 'alternate', 'body']) { const c = p.node[k]; if (c && !t.isBlockStatement(c) && !(k === 'alternate' && t.isIfStatement(c))) p.node[k] = t.blockStatement([c]); }
    },
    ArrowFunctionExpression(p) { if (!t.isBlockStatement(p.node.body)) p.node.body = t.blockStatement([t.returnStatement(p.node.body)]); },
    TemplateLiteral(p) { if (!p.node.expressions.length && !p.parentPath.isTaggedTemplateExpression() && p.node.quasis[0].value.cooked != null) p.replaceWith(t.stringLiteral(p.node.quasis[0].value.cooked)); },
    MemberExpression(p) {
      const o = p.node.object, pr = p.node.property;
      if (t.isIdentifier(o, { name: 'THREE' }) && t.isIdentifier(pr) && !p.node.computed && !p.scope.getBinding('THREE')?.path.isVariableDeclarator()) {
        const v = THREE[pr.name];
        if (typeof v === 'number') p.replaceWith(t.numericLiteral(v)); else if (typeof v === 'string') p.replaceWith(t.stringLiteral(v));
      }
    },
    ObjectProperty(p) { if (p.node.shorthand) p.node.shorthand = false; if (!p.node.computed && t.isStringLiteral(p.node.key) && /^[A-Za-z_$][\w$]*$/.test(p.node.key.value)) p.node.key = t.identifier(p.node.key.value); },
    ObjectMethod(p) { if (!p.node.computed && t.isStringLiteral(p.node.key) && /^[A-Za-z_$][\w$]*$/.test(p.node.key.value)) p.node.key = t.identifier(p.node.key.value); },
  });
  // re-parse so scopes are fresh after the structural rewrites, then rename every non-top-level binding
  const ast2 = parser.parse(generate(ast, { comments: false }).code, { sourceType: 'module' });
  traverse(ast2, {
    Scopable(p) {
      if (p.isProgram()) return;
      for (const name of Object.keys(p.scope.bindings)) {
        if (/^_c\d+$/.test(name)) continue;
        p.scope.rename(name, '_c' + n++);
      }
    },
  });
  traverse(ast2, { enter(p) { if (p.node.extra) delete p.node.extra.raw; } });
  return generate(ast2, { comments: false, compact: true, jsescOption: { minimal: true } }).code;
}

const a = process.argv[2];
let b = process.argv[3];
if (!b) b = path.join(__dirname, 'baseline', path.relative(path.resolve(__dirname, '../../src'), path.resolve(a)));
let ca, cb;
try { ca = canon(a); } catch (e) { console.log(`FAIL ${a}: does not parse — ${e.message}`); process.exit(2); }
cb = canon(b);
if (ca === cb) { console.log(`OK ${a} — equivalent to the baseline`); process.exit(0); }
let i = 0; while (i < ca.length && ca[i] === cb[i]) i++;
console.log(`FAIL ${a}: differs from the baseline at normalised offset ${i}`);
console.log('  yours   : …' + ca.slice(Math.max(0, i - 160), i) + ' ▶ ' + ca.slice(i, i + 200));
console.log('  baseline: …' + cb.slice(Math.max(0, i - 160), i) + ' ▶ ' + cb.slice(i, i + 200));
process.exit(1);

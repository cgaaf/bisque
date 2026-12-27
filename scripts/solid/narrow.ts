// Puts back what TypeScript loses in the conversion. `if (x) { x.y }` narrows a variable, and `x` is now a call, `x()`:
// where the only complaint is that a value may be missing, this writes the `!` that says ReactiveScript checked it.
//   node scripts/solid/narrow.ts solid/tsconfig.json
import { createRequire } from "node:module";
import path from "node:path";
import type * as TS from "typescript";

const ts = createRequire(import.meta.url)("typescript") as typeof TS;
const config = path.resolve(process.argv[2]);
const parsed = ts.parseJsonConfigFileContent(
  ts.readConfigFile(config, ts.sys.readFile).config,
  ts.sys,
  path.dirname(config),
);
const POSSIBLY = new Set([2531, 2532, 2533, 2538, 2721, 2722, 2723, 18047, 18048, 18049]);
const MISMATCH = new Set([2322, 2345]);

const nodeAt = (file: TS.SourceFile, start: number, length: number) => {
  let found: TS.Node | undefined;
  const visit = (node: TS.Node): void => {
    if (node.getStart(file) === start && node.end === start + length && ts.isExpression(node)) found ??= node;
    if (node.pos <= start && node.end >= start + length) ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
};
/** The value a complaint is about: one about an attribute or a field is reported at its name. */
const valueOf = (node: TS.Node | undefined): TS.Node | undefined => {
  const at = node?.parent;
  if (at && ts.isPropertyAssignment(at) && at.name === node) return at.initializer;
  if (at && ts.isJsxAttribute(at) && at.name === node)
    return at.initializer && ts.isJsxExpression(at.initializer) ? at.initializer.expression : undefined;
  return node;
};
const simple = (node: TS.Node) => ts.isLeftHandSideExpression(node);

/** `x() === undefined ? a : [x()]`: no complaint is made at `x()`, only where the list ends up. Found by the question. */
function checked(file: TS.SourceFile, insert: (at: number) => void) {
  const none = (e: TS.Node) => e.kind === ts.SyntaxKind.NullKeyword || e.getText(file) === "undefined";
  const visit = (node: TS.Node): void => {
    ts.forEachChild(node, visit);
    if (!ts.isConditionalExpression(node)) return;
    let asked: TS.Node = node.condition;
    while (ts.isParenthesizedExpression(asked)) asked = asked.expression;
    if (!ts.isBinaryExpression(asked) || !none(asked.right) || !ts.isCallExpression(asked.left)) return;
    let there: TS.Node =
      asked.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken ? node.whenFalse : node.whenTrue;
    while (ts.isParenthesizedExpression(there)) there = there.expression;
    const same = asked.left.getText(file);
    for (const value of ts.isArrayLiteralExpression(there) ? there.elements : [there])
      if (value.getText(file) === same) insert(value.end);
  };
  visit(file);
}

for (let round = 0; round < 6; round += 1) {
  const program = ts.createProgram(parsed.fileNames, parsed.options);
  const checker = program.getTypeChecker();
  const edits = new Map<string, Map<number, string>>();
  const left: TS.Diagnostic[] = [];
  if (!round) {
    for (const file of program.getSourceFiles()) {
      if (!file.fileName.endsWith(".tsx") || !parsed.fileNames.includes(file.fileName)) continue;
      const at = new Map<number, string>();
      checked(file, (end) => at.set(end, "!"));
      if (at.size) edits.set(file.fileName, at);
    }
  }
  if (!edits.size)
    for (const d of ts.getPreEmitDiagnostics(program)) {
      const node = d.file && valueOf(nodeAt(d.file, d.start!, d.length!));
      let fits = !!node && POSSIBLY.has(d.code);
      if (node && MISMATCH.has(d.code)) {
        const wanted = checker.getContextualType(node);
        fits =
          !!wanted &&
          checker.isTypeAssignableTo(checker.getNonNullableType(checker.getTypeAtLocation(node)), wanted);
      }
      if (!fits || !node || !d.file!.fileName.endsWith(".tsx") || ts.isNonNullExpression(node)) {
        left.push(d);
        continue;
      }
      const at = edits.get(d.file!.fileName) ?? edits.set(d.file!.fileName, new Map()).get(d.file!.fileName)!;
      if (simple(node)) at.set(node.end, "!");
      else {
        at.set(node.getStart(d.file!), "(");
        at.set(node.end, ")!");
      }
    }
  for (const [name, at] of edits) {
    let text = ts.sys.readFile(name)!;
    for (const [pos, insert] of [...at].sort((a, b) => b[0] - a[0]))
      text = text.slice(0, pos) + insert + text.slice(pos);
    ts.sys.writeFile(name, text);
  }
  if (edits.size) continue;
  if (left.length)
    console.log(
      ts.formatDiagnostics(left, {
        getCanonicalFileName: (f) => f,
        getCurrentDirectory: ts.sys.getCurrentDirectory,
        getNewLine: () => "\n",
      }),
    );
  console.log(`${left.length} type errors`);
  process.exitCode = left.length ? 1 : 0;
  break;
}

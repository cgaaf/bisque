// What the SolidJS version needs from TypeScript's own compiler: `!` where the conversion lost a narrowing, and the
// declarations of the result.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const options: ts.CompilerOptions = {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ["lib.esnext.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
  jsx: ts.JsxEmit.Preserve,
  jsxImportSource: "@solidjs/web",
  strict: true,
  skipLibCheck: true,
  allowImportingTsExtensions: true,
  types: ["vite/client"],
  declaration: true,
  emitDeclarationOnly: true,
  noEmitOnError: false,
  rootDir: path.resolve(),
};
/** Every file read, so that checking again after a change to a few parses only those. */
const read = new Map<string, ts.SourceFile | undefined>();
let last: ts.Program | undefined;
/** Solid is the one in `solid`, whichever file asks for it: the shared TypeScript would find the one ReactiveScript needs. */
function programOf(files: string[], solid: string): ts.Program {
  const host = ts.createCompilerHost(options);
  const parse = host.getSourceFile.bind(host);
  host.getSourceFile = (name, ...rest) => {
    if (!read.has(name)) read.set(name, parse(name, ...rest));
    return read.get(name);
  };
  const cache = ts.createModuleResolutionCache(path.resolve(), (name) => name, options);
  host.resolveModuleNameLiterals = (names, file) =>
    names.map(({ text }) => {
      const asSolid =
        /^(solid-js|@solidjs)\b/.test(text) && !/node_modules\/(solid-js|@solidjs)\//.test(file);
      return ts.resolveModuleName(
        text,
        asSolid ? path.resolve(solid, "index.ts") : file,
        options,
        host,
        cache,
      );
    });
  last = ts.createProgram(files, options, host, last);
  return last;
}

const POSSIBLY = new Set([2531, 2532, 2533, 2538, 2721, 2722, 2723, 18047, 18048, 18049]);
const MISMATCH = new Set([2322, 2345]);

const nodeAt = (file: ts.SourceFile, start: number, length: number) => {
  let found: ts.Node | undefined;
  const visit = (node: ts.Node): void => {
    if (node.getStart(file) === start && node.end === start + length && ts.isExpression(node)) found ??= node;
    if (node.pos <= start && node.end >= start + length) ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
};
/** The value a complaint is about: one about an attribute or a field is reported at its name. */
const valueOf = (node: ts.Node | undefined): ts.Node | undefined => {
  const at = node?.parent;
  if (at && ts.isPropertyAssignment(at) && at.name === node) return at.initializer;
  if (at && ts.isJsxOpeningLikeElement(at)) return undefined;
  if (at && ts.isJsxAttribute(at) && at.name === node)
    return at.initializer && ts.isJsxExpression(at.initializer) ? at.initializer.expression : undefined;
  return node;
};
const inside = (node: ts.Expression) => {
  while (ts.isParenthesizedExpression(node)) node = node.expression;
  return node;
};

/** `x() === undefined ? a : [x()]`: no complaint is made at `x()`, only where the list ends up. Found by the question. */
function checked(file: ts.SourceFile, insert: (at: number) => void) {
  const none = (node: ts.Node) =>
    node.kind === ts.SyntaxKind.NullKeyword || node.getText(file) === "undefined";
  const answer = (question: ts.Expression, node: ts.ConditionalExpression) => {
    const asked = inside(question);
    if (!ts.isBinaryExpression(asked)) return;
    const { kind } = asked.operatorToken;
    // `x() !== undefined && x() !== ""`: true only when both are.
    if (kind === ts.SyntaxKind.AmpersandAmpersandToken) return answer(asked.left, node);
    if (!none(asked.right) || !ts.isCallExpression(asked.left)) return;
    const there = inside(
      kind === ts.SyntaxKind.EqualsEqualsEqualsToken && question === node.condition
        ? node.whenFalse
        : node.whenTrue,
    );
    const same = asked.left.getText(file);
    for (const value of ts.isArrayLiteralExpression(there) ? there.elements : [there])
      if (value.getText(file) === same) insert(value.end);
  };
  const visit = (node: ts.Node): void => {
    ts.forEachChild(node, visit);
    if (ts.isConditionalExpression(node)) answer(node.condition, node);
  };
  visit(file);
}

/** Where a `!` goes for each complaint that a value may be missing, and the complaints it doesn't answer. */
function complaints(program: ts.Program) {
  const checker = program.getTypeChecker();
  const edits = new Map<string, Map<number, string>>();
  const left: ts.Diagnostic[] = [];
  for (const complaint of ts.getPreEmitDiagnostics(program)) {
    const { file, code, start = 0, length = 0 } = complaint;
    const node = file?.fileName.endsWith(".tsx") ? valueOf(nodeAt(file, start, length)) : undefined;
    const fits = (value: ts.Expression) => {
      const wanted = checker.getContextualType(value);
      const present = checker.getNonNullableType(checker.getTypeAtLocation(value));
      return wanted !== undefined && checker.isTypeAssignableTo(present, wanted);
    };
    if (
      !file ||
      !node ||
      ts.isNonNullExpression(node) ||
      !(POSSIBLY.has(code) || (MISMATCH.has(code) && ts.isExpression(node) && fits(node)))
    ) {
      left.push(complaint);
      continue;
    }
    const at = edits.get(file.fileName) ?? new Map<number, string>();
    edits.set(file.fileName, at);
    if (ts.isLeftHandSideExpression(node)) at.set(node.end, "!");
    else at.set(node.getStart(file), "(").set(node.end, ")!");
  }
  return { edits, left };
}

function apply(edits: Map<string, Map<number, string>>) {
  for (const [name, at] of edits) {
    let text = readFileSync(name, "utf8");
    for (const [position, added] of [...at].toSorted(([a], [b]) => b - a))
      text = text.slice(0, position) + added + text.slice(position);
    writeFileSync(name, text);
    read.delete(name);
  }
}

/**
 * Puts back what TypeScript loses in the conversion. `if (x) { x.y }` narrows a variable, and `x` is now a call, `x()`:
 * where the only complaint is that a value may be missing, this writes the `!` that says ReactiveScript checked it.
 * Prints the complaints that are left. Returns how many, and the declarations of `files` and of what they import, by
 * their path from the working directory.
 */
export function settleTypes(files: string[], solid: string) {
  const asked = new Map<string, Map<number, string>>();
  for (const file of programOf(files, solid).getSourceFiles()) {
    if (!files.includes(file.fileName) || !file.fileName.endsWith(".tsx")) continue;
    const at = new Map<number, string>();
    checked(file, (end) => at.set(end, "!"));
    if (at.size > 0) asked.set(file.fileName, at);
  }
  apply(asked);
  let program = programOf(files, solid);
  let { edits, left } = complaints(program);
  // One `!` can uncover the next complaint in the same expression.
  for (let round = 0; edits.size > 0 && round < 5; round += 1) {
    apply(edits);
    program = programOf(files, solid);
    ({ edits, left } = complaints(program));
  }
  if (left.length > 0)
    console.log(
      ts.formatDiagnostics(left, {
        getCanonicalFileName: (name) => name,
        getCurrentDirectory: () => process.cwd(),
        getNewLine: () => "\n",
      }),
    );
  const declarations = new Map<string, string>();
  program.emit(undefined, (name, text) => declarations.set(path.relative("", name), text), undefined, true);
  for (const file of program.getSourceFiles())
    if (file.isDeclarationFile && !file.fileName.includes("node_modules"))
      declarations.set(path.relative("", file.fileName), file.text);
  return { failed: left.length + edits.size, declarations };
}

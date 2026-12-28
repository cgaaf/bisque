// Turns `.rx` modules into plain SolidJS: a `.tsx` that reads as if written by hand, and a `.module.css` for a module's
// class map. ReactiveScript's own parser reads the source (./rx, from its repository at v0.4.0); what each form means
// in Solid follows its reference lowering (ref/compile/emit.ts), minus the runtime: the output imports Solid only.
import type { Decl, Expr, Markup, Stmt } from "./rx/ast.ts";
import type { ModuleSet } from "./rx/modules.ts";
import type { Shape } from "./rx/parse.ts";

type FnDecl = Extract<Decl, { k: "fn" }>;
type ComponentDecl = Extract<Decl, { k: "component" }>;
/** acc: read by calling it. store: a proxy, read as it is. val: a constant. inline: a prop read once, written where it is read. */
type Kind = "acc" | "store" | "val" | "inline" | "fn" | "ifn" | "jfn" | "comp";
type Bind = {
  kind: Kind;
  js: string;
  set?: string;
  guess?: string;
  truth?: string;
  store?: boolean;
  fn?: FnDecl;
  refs?: boolean[];
  shape?: Shape;
  e?: Expr;
  env?: Env;
};
class Env {
  vars = new Map<string, Bind>();
  parent: Env | null;
  constructor(parent: Env | null) {
    this.parent = parent;
  }
  get(n: string): Bind | undefined {
    return this.vars.get(n) ?? this.parent?.get(n);
  }
}
/** imp: imperative code, where a read is a snapshot. self: the equation being written. */
type Ctx = { imp: boolean; gen?: boolean; effect?: boolean };

export class Unsupported extends Error {}
/** helper: the module that has `watch` (and, for a fixture, `showText`). rewrite: where an import is found from the output. */
export type Options = {
  helper: string;
  fixture?: boolean;
  show?: boolean;
  rewrite?: (from: string) => string;
};
export type Output = { code: string; css?: string; cssName?: string };

const RE: Ctx = { imp: false };
const VOID = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr",
]);
const J = (v: unknown) => (v === undefined ? "undefined" : JSON.stringify(v));
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const isHandler = (a: string) => /^on[A-Z:]/.test(a);
const key = (k: string) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : J(k));

function walk(x: unknown, visit: (o: any) => boolean | void): void {
  if (!x || typeof x !== "object") return;
  if (Array.isArray(x)) {
    for (const y of x) walk(y, visit);
    return;
  }
  if (visit(x) === false) return;
  for (const v of Object.values(x)) walk(v, visit);
}
const uses = (x: unknown, name: string) => {
  let n = 0;
  walk(x, (o) => {
    if (o.k === "id" && o.name === name) n++;
  });
  return n;
};
const some = (x: unknown, test: (o: any) => boolean) => {
  let hit = false;
  walk(x, (o) => {
    if (hit) return false;
    if (test(o)) hit = true;
  });
  return hit;
};

/** Whether these statements return a value, themselves and not in a function they hold. */
const gives = (stmts: Stmt[]) => {
  let hit = false;
  walk(stmts, (o) => {
    if (o.k === "fn") return false;
    if (o.k === "return" && o.e) hit = true;
  });
  return hit;
};

export function convert(set: ModuleSet, file: string, src: string, options: Options): Output {
  return new Printer(set, file, src, options).module();
}

class Printer {
  solid = new Set<string>();
  solidTypes = new Set<string>();
  web = new Set<string>();
  helpers = new Set<string>();
  css: string[] = [];
  providers = new Map<string, string>();
  names = new Set<string>();
  set: ModuleSet;
  file: string;
  src: string;
  options: Options;
  constructor(set: ModuleSet, file: string, src: string, options: Options) {
    this.set = set;
    this.file = file;
    this.src = src;
    this.options = options;
  }

  help(name: string) {
    this.helpers.add(name);
    return this.names.has(name) ? `solid${cap(name)}` : name;
  }
  use(name: string) {
    this.solid.add(name);
    return this.names.has(name) ? `solid${cap(name)}` : name;
  }

  // ---- the module
  module(): Output {
    const decls = this.set.programs.get(this.file)!.decls;
    walk(decls, (o) => {
      if (typeof o.name === "string" && o.k !== "id") this.names.add(o.name);
      if (Array.isArray(o.params)) for (const p of o.params) this.names.add(p.name ?? p);
      if (o.k === "import") for (const n of o.names) this.names.add(n.alias);
    });
    const env = new Env(null);
    this.maps = decls.flatMap((d) => (d.k === "eq" && d.e.k === "stylemap" ? [d.e.css] : []));
    if (!this.maps.length && this.names.has(this.cssVar)) this.cssVar = "sheet";
    this.declare(decls, env, decls);
    const body = this.block(decls, env, true).join("\n");
    const header = /^(\s*\/\/[^\n]*\n)+/.exec(this.src)?.[0].trim() ?? "";
    const base = this.file.split("/").pop()!.replace(/\.rx$/, "");
    const spec = (s: Set<string>, alias = true) =>
      [...s].toSorted().map((n) => (alias && this.names.has(n) ? `${n} as solid${cap(n)}` : n));
    const values = [...spec(this.solid), ...spec(this.solidTypes, false).map((n) => `type ${n}`)];
    const cssName = `${base}.module.css`;
    const head = [
      header,
      values.length ? `import { ${values.join(", ")} } from "solid-js";` : "",
      this.web.size ? `import { ${spec(this.web).join(", ")} } from "@solidjs/web";` : "",
      this.helpers.size ? `import { ${spec(this.helpers).join(", ")} } from ${J(this.options.helper)};` : "",
      // Imported by name where nothing uses the name, it would be left out as an unused import.
      this.css.length
        ? `import ${new RegExp(`\\b${this.cssVar}\\b`).test(body) ? `${this.cssVar} from ` : ""}"./${cssName}";`
        : "",
      ...decls.filter((d) => d.k === "import").map((d) => this.importLine(d)),
    ]
      .filter(Boolean)
      .join("\n");
    const providers = [...this.providers].map(([n, p]) => `const ${p} = ${n};\n`).join("");
    // After the contexts: a `const` is not there yet above its line, and components run later.
    const jsx = /\bJSX\./.test(body) ? `import type { JSX } from "@solidjs/web";\n` : "";
    return {
      code: `${head}\n${jsx}\n${body}\n${providers ? `\n// A context is its own provider. These are names JSX takes for a component.\n${providers}` : ""}`,
      ...(this.css.length ? { css: cssModule(this.css), cssName } : {}),
    };
  }
  cssVar = "styles";

  from(f: string): string {
    return this.options.rewrite?.(f) ?? f;
  }
  importLine(d: Extract<Decl, { k: "import" }>): string {
    const from = d.resolved ? d.from.replace(/\.rx$/, ".tsx") : d.from;
    const isType = (n: string) =>
      d.resolved
        ? this.set.programs.get(d.resolved)?.decls.some((x) => x.k === "typedecl" && x.name === n)
        : !!d.declared &&
          !!this.set.declarations?.get(d.declared)?.some((y) => y.kind === "type" && y.name === n);
    const parts = d.names.map(
      ({ name, alias }) => `${isType(name) ? "type " : ""}${name}${alias !== name ? ` as ${alias}` : ""}`,
    );
    if (d.names.length === 1 && d.names[0].name === "default")
      return `import ${d.names[0].alias} from ${J(this.from(from))};`;
    // A type a `.d.rx` declares is only in the `.d.ts` made from it, not in the TypeScript behind it.
    const own = d.resolved ? parts : parts.filter((p) => !p.startsWith("type "));
    const declared = parts.filter((p) => !own.includes(p));
    return [
      own.length ? `import { ${own.join(", ")} } from ${J(this.from(from))};` : "",
      declared.length
        ? `import type { ${declared.map((p) => p.slice(5)).join(", ")} } from ${J(this.from(from.replace(/\.js$/, ".d.ts")))};`
        : "",
    ]
      .filter(Boolean)
      .join("\n");
  }
  importBind(d: Extract<Decl, { k: "import" }>, name: string, alias: string): Bind {
    if (!d.resolved) {
      const x = d.declared ? this.set.declarations?.get(d.declared)?.find((y) => y.name === name) : undefined;
      return x?.kind === "fn" && x.instantiates
        ? { kind: "jfn", js: alias, refs: x.refs ?? [], shape: x.shape ?? "value" }
        : { kind: "val", js: alias };
    }
    const t = this.set.programs.get(d.resolved)?.decls.find((x) => "name" in x && x.name === name);
    switch (t?.k) {
      case "fn":
        return { kind: isInstantiating(t) ? "ifn" : "fn", js: alias, fn: t };
      case "component":
        return { kind: "comp", js: alias };
      case "source":
      case "eq":
        return t.k === "eq" && isConstant(t.e) ? { kind: "val", js: alias } : { kind: "acc", js: alias };
      default:
        return { kind: "val", js: alias };
    }
  }

  // ---- declarations
  /** Names first: what each one is, before anything that reads it is written. */
  declare(decls: Decl[], env: Env, scope: unknown) {
    const taken = new Set<string>();
    walk(scope, (o) => {
      if (typeof o.name === "string") taken.add(o.name);
    });
    const free = (...options: string[]) => {
      const n = options.find((o) => !taken.has(o)) ?? `${options[0]}_`;
      taken.add(n);
      return n;
    };
    const guessed = new Set<string>();
    walk(scope, (o) => {
      if (o.k === "optimistic") {
        if (o.target.path.length) throw new Unsupported("a guess at a path");
        guessed.add(o.target.name);
      }
    });
    const paths = new Set<string>();
    walk(scope, (o) => {
      // `x.y := 1`, and `x := v => { v.y = 1 }`, which changes the draft it is given.
      const edits = o.k === "write" && o.e.k === "fn" && o.e.stmts && !gives(o.e.stmts);
      if (o.k === "write" && (o.target.path.length || edits)) paths.add(o.target.name);
    });
    for (const d of decls)
      switch (d.k) {
        case "import":
          for (const { name, alias } of d.names) env.vars.set(alias, this.importBind(d, name, alias));
          break;
        case "fn":
          env.vars.set(d.name, { kind: isInstantiating(d) ? "ifn" : "fn", js: d.name, fn: d });
          break;
        case "component":
          env.vars.set(d.name, { kind: "comp", js: d.name });
          break;
        case "action":
        case "context":
          env.vars.set(d.name, { kind: "val", js: d.name });
          break;
        case "source": {
          const set = free(`set${cap(d.name)}`, `write${cap(d.name)}`, `set${cap(d.name)}Signal`);
          if (d.question && paths.has(d.name)) throw new Unsupported("path writes to a question");
          env.vars.set(
            d.name,
            paths.has(d.name)
              ? { kind: "store", js: d.name, set, store: true }
              : {
                  kind: "acc",
                  js: d.name,
                  set,
                  ...(guessed.has(d.name)
                    ? {
                        guess: free(`guess${cap(d.name)}`),
                        truth: free(`saved${cap(d.name)}`, `true${cap(d.name)}`),
                      }
                    : {}),
                },
          );
          if (guessed.has(d.name) && paths.has(d.name)) throw new Unsupported("a guess at a store");
          break;
        }
        case "eq": {
          const name = d.name.replace(/^\$\$/, "result");
          const f = d.e.k === "call" && d.e.f.k === "id" ? env.get(d.e.f.name) : undefined;
          if (f?.kind === "jfn") {
            env.vars.set(d.name, { kind: f.shape === "ref" ? "acc" : "val", js: name, shape: f.shape });
            break;
          }
          if (d.e.k === "index" && d.e.o.k === "id" && d.e.i.k === "lit") {
            const sh = env.get(d.e.o.name)?.shape;
            if (sh && typeof sh === "object" && "items" in sh) {
              env.vars.set(d.name, { kind: sh.items[d.e.i.v as number] === "ref" ? "acc" : "val", js: name });
              break;
            }
          }
          if (d.e.k === "member" && d.e.o.k === "id") {
            const sh = env.get(d.e.o.name)?.shape;
            if (sh && typeof sh === "object" && "fields" in sh) {
              const p = d.e.p;
              env.vars.set(d.name, {
                kind: sh.fields.find(([field]) => field === p)?.[1] === "ref" ? "acc" : "val",
                js: name,
              });
              break;
            }
          }
          // Named only to leave it out of a rest.
          if (
            (d.e.k === "member" || d.e.k === "if") &&
            this.isPath(d.e) &&
            !d.exported &&
            uses(scope, d.name) === 0
          ) {
            env.vars.set(d.name, { kind: "inline", js: name, e: d.e, env });
            break;
          }
          if (this.isProp(d.e, env) && uses(scope, d.name) === 1 && !insideLoop(scope, d.name)) {
            env.vars.set(d.name, { kind: "inline", js: name, e: d.e, env });
            break;
          }
          if (d.e.k === "omit" && d.e.e.k === "id" && env.get(d.e.e.name)?.kind === "val") {
            env.vars.set(d.name, { kind: "val", js: name });
            break;
          }
          if (isConstant(d.e)) {
            env.vars.set(d.name, { kind: "val", js: name });
            break;
          }
          if (guessed.has(d.name) && d.key) throw new Unsupported("a guess at a keyed equation");
          env.vars.set(d.name, {
            kind: d.key ? "store" : "acc",
            js: name,
            ...(guessed.has(d.name) ? { guess: free(`guess${cap(d.name)}`) } : {}),
          });
          break;
        }
      }
  }
  isPath(e: Expr): boolean {
    return e.k === "id" || (e.k === "member" && this.isPath(e.o)) || (e.k === "if" && this.isPath(e.f));
  }
  /** `props.x`, or `props.x` with a default. */
  isProp(e: Expr, env: Env): boolean {
    const path = (x: Expr) =>
      x.k === "member" &&
      x.o.k === "id" &&
      env.get(x.o.name)?.kind === "val" &&
      (env.get(x.o.name)?.js === "props" || x.p === "children");
    return (
      path(e) ||
      (e.k === "if" &&
        path(e.f) &&
        e.c.k === "bin" &&
        e.c.r.k === "lit" &&
        e.c.r.v === undefined &&
        e.t.k === "lit")
    );
  }

  /** Comments directly above a node, and one at the end of its line. */
  comments(d: { pos?: number; end?: number }): { lead: string; tail: string } {
    if (d.pos === undefined) return { lead: "", tail: "" };
    const lines = this.src.slice(0, d.pos).split("\n");
    const first = !lines.pop()!.trim(); // not one of several on a line
    const lead: string[] = [];
    if (first) while (lines.length && /^\s*(\/\/.*)?$/.test(lines.at(-1)!)) lead.unshift(lines.pop()!.trim());
    if (first && !lines.length) {
      const i = lead.indexOf("");
      lead.splice(0, i < 0 ? lead.length : i);
    } // the file's own header
    while (lead.length && !lead[0]) lead.shift();
    while (lead.length && !lead.at(-1)) lead.pop();
    const tail = d.end === undefined ? "" : (/^[ \t;]*(\/\/[^\n]*)/.exec(this.src.slice(d.end))?.[1] ?? "");
    return { lead: lead.map((l) => l + "\n").join(""), tail: tail ? " " + tail : "" };
  }

  block(decls: Decl[], env: Env, top = false): string[] {
    const out: string[] = [];
    const seen = new Set<number>();
    const emit = (d: Decl, code: string) => {
      if (!code) return;
      const c = seen.has((d as any).pos) ? { lead: "", tail: "" } : this.comments(d as any);
      seen.add((d as any).pos);
      out.push(`${top ? "\n" : ""}${c.lead}${code}${c.tail}`);
    };
    const rest: Decl[] = [];
    for (const d of decls)
      switch (d.k) {
        case "import":
          break;
        case "typedecl":
          emit(d, exp(d) + this.type(d.text!));
          break;
        case "fn":
          if (top) emit(d, exp(d) + this.fn(d, env));
          else rest.push(d);
          break;
        case "component":
          emit(d, exp(d) + this.component(d, env));
          break;
        case "context": {
          const t = d.type ? this.type(d.type.replace(/^lane\s+/, "")) : "unknown";
          this.solidTypes.add("Accessor");
          const c = this.use("createContext");
          emit(
            d,
            `${exp(d)}const ${d.name} = ${c}<Accessor<${t}>>(${d.dflt ? `() => (${this.expr(d.dflt, env, RE)})` : ""});`,
          );
          break;
        }
        case "error":
        case "server":
          throw new Unsupported(d.k);
        default:
          rest.push(d);
      }
    for (const d of rest) if (d.k === "fn") emit(d, this.fn(d, env));
    for (const d of rest) if (d.k === "action") emit(d, exp(d) + this.action(d, env));
    const temps = new Set<string>();
    for (const d of order(
      rest.filter(({ k }) => k === "source" || k === "eq"),
      rest.filter(({ k }) => k === "fn"),
    )) {
      if (d.k !== "source" && d.k !== "eq") continue;
      const b = env.vars.get(d.name)!;
      if (b.kind === "inline" || temps.has(d.name)) continue;
      if (
        d.k === "eq" &&
        d.name.startsWith("$$") &&
        b.shape &&
        typeof b.shape === "object" &&
        "items" in b.shape
      ) {
        // const [a, b] = createX(…)
        const parts = rest.filter(
          (x): x is Extract<Decl, { k: "eq" }> =>
            x.k === "eq" &&
            x.e.k === "index" &&
            x.e.o.k === "id" &&
            x.e.o.name === d.name &&
            x.e.i.k === "lit",
        );
        if (uses(rest, d.name) === parts.length) {
          const slots: string[] = [];
          for (const p of parts) {
            slots[(p.e as any).i.v] = env.vars.get(p.name)!.js;
            temps.add(p.name);
          }
          emit(
            d,
            `const [${Array.from(slots, (s) => s ?? "").join(", ")}] = ${this.instantiate(d.e as any, env)};`,
          );
          continue;
        }
      }
      emit(d, exp(d) + this.value(d, b, env));
    }
    for (const d of rest)
      if (d.k === "effect") {
        const watch = this.help("watch");
        const inner = new Env(env);
        const n = d.inputs.length;
        const names = d.inputs.map((_, i) => `$${i}`);
        for (const x of names) inner.vars.set(x, { kind: "val", js: x });
        const used = names.map((x) => (uses(d.body, x) ? x : ""));
        while (used.length && !used.at(-1)) used.pop();
        emit(
          d,
          `${watch}(() => [${d.inputs.map((i) => this.expr(i, env, RE)).join(", ")}]${n ? " as const" : ""}, (${used.length ? `[${used.join(", ")}]` : ""}) => {\n${this.stmts(d.body, inner, { imp: true, effect: true }, true)}\n});`,
        );
      }
    return out;
  }

  type(t: string): string {
    return t
      .replace(/\bView\b/g, "JSX.Element")
      .replace(/\bimport\("([^"]+)"\)/g, (_, from) => `import(${J(this.from(from))})`);
  }

  fn(d: FnDecl, env: Env): string {
    const inner = new Env(env);
    const inst = isInstantiating(d);
    for (const p of d.params) inner.vars.set(p.name, { kind: p.ref ? "acc" : "val", js: p.name });
    const ps = d.params
      .map((p) => {
        const t = p.type ? this.type(p.type) : "any";
        if (p.ref) this.solidTypes.add("Accessor");
        return `${p.name}: ${p.ref ? `Accessor<${t}>` : t}`;
      })
      .join(", ");
    if (inst && d.ret) this.solidTypes.add("Accessor");
    const ret = d.ret ? `: ${inst ? `Accessor<${this.type(d.ret)}>` : this.type(d.ret)}` : "";
    if (!inst) return `function ${d.name}(${ps})${ret} {\nreturn ${this.expr(d.tail, inner, RE)};\n}`;
    this.declare(d.decls, inner, [d.decls, d.tail]);
    const body = this.block(d.decls, inner);
    return `function ${d.name}(${ps})${ret} {\n${body.join("\n")}\nreturn ${this.accessor(d.tail, inner, d.ret)};\n}`;
  }
  /** An expression as an accessor: the one it names, or a memo of it. */
  accessor(e: Expr, env: Env, type?: string): string {
    if (e.k === "id") {
      const b = env.get(e.name);
      if (b?.kind === "acc") return b.js;
      if (b?.kind === "store" || b?.kind === "val") return `() => ${b.js}`;
    }
    if (e.k === "lit") return `() => ${J(e.v)}`;
    if (e.k === "use") return `${this.use("useContext")}(${env.get(e.name)?.js ?? e.name})`;
    return `${this.use("createMemo")}${type ? `<${this.type(type)}>` : ""}(() => ${this.arrowBody(e, env, RE)})`;
  }
  arrowBody(e: Expr, env: Env, ctx: Ctx): string {
    return e.k === "rec" ? `(${this.expr(e, env, ctx)})` : this.expr(e, env, ctx);
  }

  /** An action is Solid's `action`: what it writes lands together, and never inside the change that called it. */
  action(d: Extract<Decl, { k: "action" }>, env: Env): string {
    const inner = new Env(env);
    for (const p of d.params) inner.vars.set(p, { kind: "val", js: p });
    const ps = d.params.map((p, i) => `${p}: ${d.ptypes?.[i] ? this.type(d.ptypes[i]) : "any"}`).join(", ");
    return `const ${d.name} = ${this.use("action")}(function* (${ps}): Generator<unknown, void, any> {\n${this.stmts(d.body, inner, { imp: true, gen: true })}\n});`;
  }

  value(d: Extract<Decl, { k: "source" | "eq" }>, b: Bind, env: Env): string {
    const t = d.type ? `<${this.type(d.type)}>` : "";
    if (d.k === "source") {
      if (b.store)
        return `const [${b.js}, ${b.set}] = ${this.use("createStore")}${t}(${this.once(d.init, env)});`;
      if (d.key) throw new Unsupported("a keyed source");
      const own = `const [${b.truth ?? b.js}, ${b.set}] = ${this.use("createSignal")}${t}(${d.question ? this.question(d.init, env) : this.once(d.init, env)});`;
      // A guess shows over the truth until the change it belongs to lands.
      return b.guess
        ? `${own}\nconst [${b.js}, ${b.guess}] = ${this.use("createOptimistic")}(() => ${b.truth}());`
        : own;
    }
    const e = d.e;
    if (d.deferred || e.k === "draft") throw new Unsupported("deferred, draft");
    if (e.k === "stylemap") return this.styleMap(d.name, e.css, !!d.exported);
    if (e.k === "call" && e.f.k === "id") {
      const f = env.get(e.f.name);
      if (f?.kind === "jfn" || f?.kind === "ifn") {
        const call = this.instantiate(e, env);
        const unused = d.name.startsWith("_"); // `_x = createX(…)`: bound only because .rx has no statement for a call
        return unused
          ? `${call};`
          : `const ${b.js}${d.type && b.kind === "val" ? `: ${this.type(d.type)}` : ""} = ${call};`;
      }
    }
    const part =
      (e.k === "index" || e.k === "member") && e.o.k === "id" && typeof env.get(e.o.name)?.shape === "object"; // a piece of what a primitive returned
    if (b.kind === "val" || part)
      return `const ${b.js}${d.type && b.kind === "val" ? `: ${this.type(d.type)}` : ""} = ${this.expr(e, env, RE)};`;
    if (d.key)
      return `const ${b.js}Now = ${this.use("createMemo")}(() => ${this.arrowBody(e, env, RE)});\nconst ${b.js} = ${this.use("createProjection")}(() => ${b.js}Now(), [], { key: ${J(d.key)} });`;
    if (e.k === "use") return `const ${b.js} = ${this.use("useContext")}(${env.get(e.name)!.js});`;
    if (e.k === "pre" || some(e, (o) => o.k === "pre")) throw new Unsupported("pre");
    if (b.guess)
      return `const [${b.js}, ${b.guess}] = ${this.use("createOptimistic")}${t}(${this.question(e, env)});`;
    return `const ${b.js} = ${this.use("createMemo")}${t}(${this.question(e, env)});`;
  }
  /** An equation as a memo's compute, and what it shows before a first answer (`await e -> v`). */
  question(e: Expr, env: Env): string {
    let first: Expr | undefined;
    const tail = (x: Expr): string => {
      switch (x.k) {
        case "if":
          return `(${this.expr(x.c, env, RE)} ? ${tail(x.t)} : ${tail(x.f)})`;
        case "await":
          if (x.stream) throw new Unsupported("await*");
          first ??= x.init;
          return this.expr(x.e, env, RE);
        case "catch": {
          if (x.e.k !== "await" || x.classes) throw new Unsupported("a typed catch");
          const inner = new Env(env);
          if (x.name) inner.vars.set(x.name, { kind: "val", js: x.name });
          return `${tail(x.e)}.catch((${x.name ?? ""}) => ${this.arrowBody(x.alt, inner, RE)})`;
        }
      }
      if (some(x, (o) => o.k === "await" || o.k === "catch"))
        throw new Unsupported("await inside an equation");
      return this.arrowBody(x, env, RE);
    };
    const body = tail(e);
    return `() => ${body}${first ? `, { loadingValue: ${this.once(first, env)} }` : ""}`;
  }
  /** Read once, as a component is made. */
  once(e: Expr, env: Env): string {
    if (e.k === "peek") e = e.e;
    const text = this.expr(e, env, RE);
    return this.reads(e, env) ? `${this.use("untrack")}(() => ${e.k === "rec" ? `(${text})` : text})` : text;
  }
  /** Whether evaluating `e` now reads anything reactive. */
  reads(e: Expr, env: Env): boolean {
    let hit = false;
    walk(e, (o) => {
      if (hit || o.k === "fn") return false;
      if (o.k === "id") {
        const b = env.get(o.name);
        if (b && (b.kind === "acc" || b.kind === "store" || b.kind === "inline" || b.js === "props"))
          hit = true;
      }
      if (o.k === "use" || o.k === "latest" || o.k === "call") hit = true;
    });
    return hit;
  }
  instantiate(e: Extract<Expr, { k: "call" }>, env: Env): string {
    const f = env.get((e.f as { name: string }).name)!;
    const refs = f.refs ?? f.fn?.params.map((p) => p.ref) ?? [];
    return `${f.js}(${e.args.map((a, i) => (refs[i] ? this.accessor(a, env) : this.once(a, env))).join(", ")})`;
  }

  // ---- components
  component(d: ComponentDecl, env: Env): string {
    const inner = new Env(env);
    inner.vars.set(d.props, { kind: "val", js: d.props });
    const { decls, view: whole, provide } = flatten(d);
    this.scoped = new Map(whole.flatMap((m) => (m.k === "style" ? this.viewStyle(m.css) : [])));
    const view = whole.filter((m) => m.k !== "style");
    this.declare(decls, inner, [decls, view, provide]);
    this.guardChildren(decls, provide, inner);
    const body = this.block(decls, inner);
    const props = d.noProps ? "" : `${d.props}: ${d.propsType ? this.type(d.propsType) : "any"}`;
    return `function ${d.name}(${props}) {\n${body.join("\n")}\nreturn ${this.provided(provide, inner, () => this.view(view, inner))};\n}`;
  }
  /** Children are made where they are read, and what makes them reads the context: never above its provider. */
  guardChildren(decls: Decl[], provide: Decl[], env: Env) {
    if (provide.length)
      for (const d of decls)
        if (
          d.k === "eq" &&
          env.vars.get(d.name)?.kind !== "inline" &&
          some(d.e, (o) => o.k === "member" && o.p === "children")
        )
          throw new Unsupported(`${d.name} reads children above the context they need`);
  }
  provided(provide: Extract<Decl, { k: "provide" }>[], env: Env, view: () => string): string {
    let v = provide.length ? "" : view();
    if (provide.length) {
      const w = view();
      v = w.startsWith("<") ? w : `{${w}}`;
    }
    for (const p of provide.toReversed())
      v = `<${this.provider(env.get(p.name)!.js)} value={${this.accessor(p.e, env)}}>${v}</${this.provider(env.get(p.name)!.js)}>`;
    return v;
  }
  /** A context is its own provider, but a lowercase JSX tag is an element: it gets a second name. */
  provider(name: string): string {
    const n = this.names.has(`${cap(name)}Provider`) ? `${cap(name)}ContextProvider` : `${cap(name)}Provider`;
    this.providers.set(name, n);
    return n;
  }

  // ---- expressions
  /** A fixture prints lists and objects as ReactiveScript does (JSON). A component never puts one in a string. */
  text(x: string): string {
    return !this.options.show || x.startsWith('"') ? x : `${this.help("asText")}(${x})`;
  }
  expr(e: Expr, env: Env, ctx: Ctx): string {
    const go = (x: Expr) => this.expr(x, env, ctx);
    switch (e.k) {
      case "lit":
        return J(e.v);
      case "id":
        return this.ref(e.name, env, ctx);
      case "peek":
        return ctx.imp ? go(e.e) : `${this.use("untrack")}(() => ${this.arrowBody(e.e, env, ctx)})`;
      case "latest":
        return `${this.help("latest")}(() => ${this.arrowBody(e.e, env, RE)})`;
      case "pending":
        return `${this.use("isPending")}(() => ${this.arrowBody(e.e, env, RE)})`;
      case "if":
        return `(${go(e.c)} ? ${go(e.t)} : ${go(e.f)})`;
      case "tpl":
        return `\`${e.parts.map((p) => (typeof p === "string" ? p.replace(/[\\`]|\$\{/g, "\\$&") : `\${${this.text(go(p))}}`)).join("")}\``;
      case "member":
        return `${go(e.o)}${e.opt ? "?." : "."}${e.p}`;
      case "index": {
        return `${go(e.o)}${e.opt ? "?." : ""}[${go(e.i)}]`;
      }
      case "call": {
        if (e.f.k === "id" && (e.f.name === "onFlush" || e.f.name === "onSettled") && !env.get(e.f.name))
          return `${this.use(e.f.name)}(${e.args.map(go).join(", ")})`;
        if (e.f.k === "id" && e.f.name === "log" && !env.get("log"))
          return `console.log(${e.args.map(go).join(", ")})`;
        return `${go(e.f)}(${e.args.map(go).join(", ")})`;
      }
      case "arr":
        return `[${e.items.map((i) => (i.k === "spread" ? `...${go(i.e)}` : go(i))).join(", ")}]`;
      case "rec":
        return `{ ${e.fields.map((f) => ("spread" in f ? `...${go(f.spread)}` : `${key(f.key)}: ${go(f.v)}`)).join(", ")} }`;
      case "fn": {
        const inner = new Env(env);
        for (const p of e.params) inner.vars.set(p, { kind: "val", js: p });
        const ps = e.params.join(", ");
        if (!e.stmts) return `(${ps}) => ${this.arrowBody(e.body, inner, ctx)}`;
        if (waits(e.stmts)) {
          if (some(e.stmts, (o) => o.k === "optimistic" || o.k === "affects" || o.k === "write"))
            return `(${ps}) => ${this.use("action")}(function* (): Generator<unknown, void, any> {\n${this.stmts(e.stmts, inner, { imp: true, gen: true })}\n})()`;
          return `async (${ps}) => {\n${this.stmts(e.stmts, inner, { imp: true })}\n}`;
        }
        return `(${ps}) => {\n${this.stmts(e.stmts, inner, { imp: true, effect: ctx.effect })}\n}`;
      }
      case "use":
        return `${this.use("useContext")}(${env.get(e.name)!.js})()`;
      case "bin": {
        const op = e.op === "==" ? "===" : e.op === "!=" ? "!==" : e.op;
        return `(${go(e.l)} ${op} ${go(e.r)})`;
      }
      case "un":
        return `${e.op}${go(e.e)}`;
      case "omit":
        return `${this.use("omit")}(${[go(e.e), ...e.keys.map(J)].join(", ")})`;
      case "await":
        return ctx.gen ? `(yield ${go(e.e)})` : `(await ${go(e.e)})`;
      default:
        throw new Unsupported(`expression ${e.k}`);
    }
  }
  ref(name: string, env: Env, ctx: Ctx): string {
    const b = env.get(name);
    if (!b) {
      if (name === "log") return "console.log";
      throw new Unsupported(`unbound ${name}`);
    }
    if (b.kind === "inline") return `(${this.expr(b.e!, b.env!, ctx)})`;
    return b.kind === "acc" ? `${b.js}()` : b.js;
  }

  // ---- statements
  stmts(ss: Stmt[], env0: Env, ctx: Ctx, returnLast = false): string {
    const env = new Env(env0);
    const out: string[] = [];
    const e = (x: Expr) => this.expr(x, env, ctx);
    ss.forEach((s, i) => {
      const c = this.comments(s as any);
      const push = (code: string) => out.push(c.lead + code + c.tail);
      switch (s.k) {
        case "let":
          push(
            `const ${s.name.replace(/^\$\$/, "result")}${s.type ? `: ${this.type(s.type)}` : ""} = ${e(s.e)};`,
          );
          env.vars.set(s.name, { kind: "val", js: s.name.replace(/^\$\$/, "result") });
          break;
        case "expr":
          push(`${returnLast && i === ss.length - 1 ? "return " : ""}${e(s.e)};`);
          break;
        case "return":
          push(`return${s.e ? ` ${e(s.e)}` : ""};`);
          break;
        case "throw":
          push(`throw ${e(s.e)};`);
          break;
        case "write": {
          const b = env.get(s.target.name);
          if (s.target.ctx || !b?.set) throw new Unsupported(`write to ${s.target.name}`);
          if (b.store) {
            const path = s.target.path.map((p) => (typeof p === "string" ? `.${p}` : `[${e(p)}]`)).join("");
            if (!path)
              push(`${b.set}(${s.e.k === "fn" ? e(s.e) : `() => ${this.arrowBody(s.e, env, ctx)}`});`);
            else
              push(
                `${b.set}((draft) => {\ndraft${path} = ${s.e.k === "fn" ? `(${e(s.e)})(draft${path})` : e(s.e)};\n});`,
              );
          } else push(`${b.set}(${e(s.e)});`);
          break;
        }
        case "sif":
          push(
            `if (${e(s.c)}) {\n${this.stmts(s.t, env, ctx)}\n}${s.f.length ? ` else {\n${this.stmts(s.f, env, ctx)}\n}` : ""}`,
          );
          break;
        case "try": {
          if (s.catchClasses) throw new Unsupported("a typed catch");
          const h = new Env(env);
          if (s.catchName) h.vars.set(s.catchName, { kind: "val", js: s.catchName });
          push(
            `try {\n${this.stmts(s.body, env, ctx)}\n}${s.handler ? ` catch ${s.catchName ? `(${s.catchName}) ` : ""}{\n${this.stmts(s.handler, h, ctx)}\n}` : ""}${s.fin ? ` finally {\n${this.stmts(s.fin, env, ctx)}\n}` : ""}`,
          );
          break;
        }
        case "optimistic":
          push(`${env.get(s.target.name)!.guess}(${e(s.e)});`);
          break;
        case "refresh":
        case "affects": {
          const b = env.get(s.name)!;
          push(`${this.use(s.k)}(${s.k === "refresh" ? (b.truth ?? b.js) : b.js});`);
          break;
        }
        default:
          throw new Unsupported(`statement ${s.k}`);
      }
    });
    return out.join("\n");
  }

  // ---- views
  /** A view as an expression. */
  view(ms: Markup[], env: Env): string {
    const real = ms;
    if (!real.length) return "null";
    if (real.length === 1 && real[0].k !== "text") {
      const c = this.child(real[0], env);
      return c.startsWith("{") ? `(<>${c}</>)` : c;
    }
    return `<>${real.map((m) => this.child(m, env)).join("")}</>`;
  }
  children(ms: Markup[], env: Env): string {
    return ms.map((m) => this.child(m, env)).join("");
  }
  /** A region: its declarations, then its view, as the body of a function. */
  region(decls: Decl[], view: Markup[], env: Env, param = ""): string {
    const inner = new Env(env);
    const r = flatten({ decls, view });
    if (param) inner.vars.set(param.replace(/^_$/, "$_"), { kind: "val", js: param });
    this.declare(r.decls, inner, [r.decls, r.view, r.provide]);
    this.guardChildren(r.decls, r.provide, inner);
    const body = this.block(r.decls, inner);
    const v = this.provided(r.provide, inner, () => this.view(r.view, inner));
    return body.length ? `(${param}) => {\n${body.join("\n")}\nreturn ${v};\n}` : `(${param}) => ${v}`;
  }
  /** A region that always shows, as children. */
  inline(decls: Decl[], view: Markup[], env: Env): string {
    return decls.length ? `{(${this.region(decls, view, env)})()}` : this.children(view, env);
  }
  attr(a: { name: string; e: Expr }, env: Env, element: boolean): string {
    if (a.name === "...") return `{...${this.expr(a.e, env, RE)}}`;
    if (a.e.k === "lit" && a.e.v === true) return a.name;
    const scoped = (e: any) =>
      [
        e.v,
        ...(e.k === "tpl" ? e.parts : []),
        ...(e.k === "rec" ? e.fields.map((f: any) => f.key) : []),
      ].some((names) => typeof names === "string" && names.split(" ").some((c) => this.scoped.has(c)));
    if (a.name === "class" && element && some(a.e, scoped)) {
      if (a.e.k !== "lit")
        throw new Unsupported("a computed class where the view has a <style>: use a class map");
      const all = (a.e.v as string)
        .split(" ")
        .map((c) => (this.scoped.has(c) ? `${this.cssVar}[${J(this.scoped.get(c))}]` : J(c)));
      return `class={${all.length > 1 ? `[${all.join(", ")}]` : all[0]}}`;
    }
    if (a.e.k === "lit" && typeof a.e.v === "string" && !/["\\\n&{]/.test(a.e.v))
      return `${a.name}="${a.e.v}"`;
    if (a.name === "ref" && element && a.e.k !== "fn") return `ref={${this.once(a.e, env)}}`;
    return `${a.name}={${this.expr(a.e, env, { imp: isHandler(a.name) })}}`;
  }
  child(m: Markup, env: Env): string {
    switch (m.k) {
      case "text":
        return /^[^\s{}<>&]([^{}<>&\n]*[^\s{}<>&])?$/.test(m.s) ? m.s : `{${J(m.s)}}`;
      case "style":
        throw new Unsupported("a <style> that isn't at the top of a view");
      case "read": {
        const x = this.expr(m.e, env, RE);
        if (this.options.show) return `{${this.help("showText")}(${x})}`;
        return `{${x}}`;
      }
      case "el": {
        if (m.tag === "") return this.view(m.children, env);
        const element = !/^[A-Z]/.test(m.tag);
        const attrs = m.attrs.map((a) => ` ${this.attr(a, env, element)}`).join("");
        return VOID.has(m.tag) || !m.children.length
          ? `<${m.tag}${attrs} />`
          : `<${m.tag}${attrs}>${this.children(m.children, env)}</${m.tag}>`;
      }
      case "mif": {
        // `item.type == "page"` tells TypeScript which kind `item` is only in a plain condition.
        const about = m.c.k === "bin" && m.c.l.k === "member" && m.c.l.o.k === "id" ? m.c.l.o.name : "";
        if (
          about &&
          !m.tDecls.length &&
          !m.fDecls.length &&
          env.get(about)?.kind === "val" &&
          uses([m.t], about) > 0
        )
          return `{${this.expr(m.c, env, RE)} ? ${this.view(m.t, env)} : ${this.view(m.f, env)}}`;
        const b = m.c.k === "id" ? env.get(m.c.name) : undefined;
        const { solid } = this;
        solid.add("Show");
        const Show = this.names.has("Show") ? "SolidShow" : "Show";
        const other =
          m.f.length || m.fDecls.length
            ? ` fallback={${m.fDecls.length ? `(${this.region(m.fDecls, m.f, env)})()` : this.view(m.f, env)}}`
            : "";
        const name = (m.c as any).name as string;
        const narrowed = b?.kind === "acc" && uses([m.t, m.tDecls], name) > 0;
        const inner = new Env(env);
        if (narrowed) inner.vars.set(name, { ...b, kind: "acc", js: name });
        const body = narrowed
          ? `{${this.region(m.tDecls, m.t, inner, "").replace(/^\(\)/, `(${name})`)}}`
          : m.tDecls.length
            ? `{${this.region(m.tDecls, m.t, env, "_")}}`
            : this.children(m.t, env);
        return `<${Show} when={${this.expr(m.c, env, RE)}}${other}>${body}</${Show}>`;
      }
      case "mfor": {
        const For = this.use("For");
        return `<${For} each={${this.expr(m.xs, env, RE)}}>{${this.region(m.decls, m.body, env, m.name)}}</${For}>`;
      }
      case "loading": {
        const L = this.use("Loading");
        return `<${L}${m.on ? ` on={${this.expr(m.on, env, RE)}}` : ""} fallback={${this.view(m.fallback, env)}}>${this.inline(m.decls, m.body, env)}</${L}>`;
      }
      case "portal": {
        this.web.add("Portal");
        return `<Portal${m.to ? ` mount={${this.expr(m.to, env, RE)}}` : ""}>${this.inline(m.decls, m.body, env)}</Portal>`;
      }
      case "errored": {
        if (m.classes) throw new Unsupported("a typed errored");
        const E = this.use("Errored");
        const inner = new Env(env);
        if (m.errName) inner.vars.set(m.errName, { kind: "acc", js: m.errName });
        return `<${E} fallback={(${m.errName ?? ""}) => ${this.view(m.fallback, inner)}}>${this.inline(m.decls, m.body, env)}</${E}>`;
      }
    }
  }

  // ---- styles
  /** The classes of the view being written that its own `<style>` styles, and their names in the module's stylesheet. */
  scoped = new Map<string, string>();
  maps: string[] = [];
  viewStyle(css: string): [string, string][] {
    const taken = new Set([...this.css, ...this.maps].flatMap(classesOf));
    const names = classesOf(css).map((n): [string, string] => {
      let to = n;
      for (let i = 2; taken.has(to); i++) to = `${n}-${i}`;
      return [n, to];
    });
    for (const [n, to] of names)
      if (n !== to) css = css.replace(new RegExp(`\\.${n}(?![\\w-])`, "g"), `.${to}`);
    this.css.push(css);
    return names;
  }
  /** A class map is the module's `.module.css`. A second one joins it there. */
  styleMap(name: string, css: string, exported: boolean): string {
    if (!this.css.length) this.cssVar = name;
    this.css.push(css);
    if (name === this.cssVar) return exported ? `{ ${name} };` : "";
    return `const ${name} = ${this.cssVar};`;
  }
}
/** The classes a stylesheet has rules for. */
function classesOf(css: string): string[] {
  let plain = css.replace(/\/\*[^]*?\*\//g, "");
  for (let at; (at = plain.indexOf(":global(")) >= 0;) {
    let depth = 1,
      end = at + 8;
    for (; depth; end++) depth += plain[end] === "(" ? 1 : plain[end] === ")" ? -1 : 0;
    plain = plain.slice(0, at) + plain.slice(end);
  }
  plain = plain.replace(/@[\w-]+[^{;]*/g, ""); // `@layer glaze.base` names no class
  return [...new Set([...plain.matchAll(/\.([A-Za-z_][\w-]*)/g)].map((m) => m[1]))];
}
/** The scoped class styles a part; the plain one, `glaze-<part>`, is what an app or a test finds it by. A CSS module gives
 *  only the first, so each class takes the second in with it. */
function cssModule(maps: string[]): string {
  const css = maps
    .map((m) => {
      const lines = m.replace(/^\s*\n|\s+$/g, "").split("\n");
      const pad = Math.min(...lines.filter((l) => l.trim()).map((l) => /^ */.exec(l)![0].length));
      return lines.map((l) => l.slice(pad)).join("\n");
    })
    .join("\n\n");
  const names = classesOf(css);
  return `/* Each part also has its plain class, for an app or a test to find it by. */\n${names.map((n) => `.${n} { composes: ${n} from global; }`).join("\n")}\n\n${css}\n`;
}

// ---------------------------------------------------------------- analysis
export function isInstantiating(d: FnDecl): boolean {
  return d.params.some((p) => p.ref) || d.decls.length > 0;
}
/** An equation that can only ever have one value. */
function isConstant(e: Expr): boolean {
  return e.k === "stylemap" || e.k === "lit";
}
const waits = (ss: Stmt[]): boolean =>
  some(ss, (o) => o.k === "await" || o.k === "optimistic" || o.k === "refresh" || o.k === "affects");
function insideLoop(scope: unknown, name: string): boolean {
  return some(
    scope,
    (o) =>
      (o.k === "mfor" && uses([o.body, o.decls], name) > 0) ||
      (o.k === "fn" && !o.stmts && uses(o.body, name) > 0),
  );
}
/** `{if true { provide …; … }}`, which keeps a context to what is inside it in ReactiveScript 0.4, is just the component. */
function flatten(d: { decls: Decl[]; view: Markup[] }): {
  decls: Decl[];
  view: Markup[];
  provide: Extract<Decl, { k: "provide" }>[];
} {
  let { decls, view } = d;
  const only = view.filter((m) => m.k !== "style");
  if (
    only.length === 1 &&
    only[0].k === "mif" &&
    only[0].c.k === "lit" &&
    only[0].c.v === true &&
    !only[0].f.length
  ) {
    const own = new Set(decls.flatMap((x) => ("name" in x ? [x.name] : [])));
    const inside = only[0].tDecls;
    if (inside.some((x) => x.k !== "provide" && "name" in x && own.has(x.name)))
      throw new Unsupported("a name declared twice in one component");
    const provided = new Set(inside.flatMap((x) => (x.k === "provide" ? [x.name] : [])));
    if (some(inside, (o) => o.k === "use" && provided.has(o.name)))
      throw new Unsupported("a context read where it is provided");
    decls = [...decls, ...inside];
    view = [...view.filter((m) => m.k === "style"), ...only[0].t];
  }
  return {
    decls: decls.filter((x) => x.k !== "provide"),
    view,
    provide: decls.filter((x) => x.k === "provide"),
  };
}
const exp = (d: Decl) => ((d as any).isDefault ? "export default " : (d as any).exported ? "export " : "");
/** Equations are unordered in .rx; a `const` has to come after what it reads, also through the functions it calls. */
function order(decls: Decl[], functions: Decl[]): Decl[] {
  const bodies = new Map(functions.map((d) => [(d as { name: string }).name, d]));
  const by = new Map(decls.map((d) => [(d as { name: string }).name, d]));
  const done = new Set<Decl>();
  const out: Decl[] = [];
  const visit = (d: Decl) => {
    if (done.has(d)) return;
    done.add(d);
    // A function's own names are not the ones outside it.
    const reads = (x: unknown, own: Set<string>) =>
      walk(x, (o) => {
        if (o.k === "fn") {
          reads([o.body, o.stmts], new Set([...own, ...o.params]));
          return false;
        }
        if ((o.k !== "id" && o.k !== "pre") || own.has(o.name)) return;
        const read = by.get(o.name) ?? bodies.get(o.name);
        if (read && read !== d) visit(read);
      });
    if (d.k === "fn")
      reads(
        [d.decls, d.tail],
        new Set([...d.params, ...d.decls].flatMap((x) => ("name" in x ? [x.name] : []))),
      );
    else reads((d as any).e ?? (d as any).init, new Set());
    if (by.has((d as { name: string }).name)) out.push(d);
  };
  decls.forEach(visit);
  return out;
}

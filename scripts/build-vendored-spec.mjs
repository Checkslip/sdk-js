// Rebuild spec/openapi.json from the contracts, keeping the routes the service
// does not mount yet.
//
// Why this is not a fetch of https://checkslip.com/openapi.json: the deploy on
// 3 Dec 2026 added a filter that drops routes the service does not serve, and
// /api/slips/exports* is marked x-not-mounted in contracts/verify/openapi.yaml.
// The served document therefore carries neither those three operations nor
// SlipExport, ExportRequest or ExportColumn, while this SDK still exposes four
// public methods that use those types. Regenerating from the served document
// deletes the types out from under them: measured, three TS2339 errors.
//
// pm ruled the methods stay, carrying the "Not available yet" sentence they
// already have, because removing them today and restoring them on the day the
// routes mount would be a breaking change twice (h-mx6p1kkda2fde8).
//
// The marks are contracts/verify/openapi.yaml:436 (createSlipExport), :516
// (getSlipExport) and :551 (downloadSlipExportPart) on the monorepo's main,
// each reading "ยังไม่มีโค้ด": verify mounts no /api/slips/exports* route.
//
// Mount day, in the order that mark itself sets, which is NOT the order it is
// easy to assume: the SDKs drop the "Not available yet" sentence and release in
// all four languages FIRST, and only then does the mark come off. Taking the
// mark off first brings the public spec and the docs pages back by themselves,
// and for the whole window until the SDK releases land the website would say the
// export endpoints work while the library already installed on a customer's
// machine says they do not. That sentence is frozen into releases already
// published and cannot be fixed retroactively, which is why the release has to
// lead (proofreader h-mx6gnyy79a3cac).
//
// One thing to settle before that day, written on the same mark: the ceilings
// behind the x-public words for `truncated` and `truncated_after` -- 100,000,000
// rows a job and 1,000,000 rows a file -- are design numbers that no code has
// ever met or measured. Read those words against the real ceilings before the
// routes mount, or the SDK publishes a promise nobody has tested
// (proofreader h-mx6gtlch36b6a7).
//
// So the copy is the served document plus exactly those operations, and each
// one keeps an x-not-mounted marker. The marker is what lets the freshness
// gate recognise a vendored-only schema as expected in CI, where there is no
// monorepo to read the contract from. It travels with the operation it
// describes, so on the day the route is mounted the contract stops marking it,
// the next build stops marking it, and the exemption disappears on its own. A
// list of names typed into a script would have to be remembered instead.
//
// The marked set is not parsed out of the YAML. It is the difference between
// two runs of the site's own assembler, one with the markers in place and one
// with them lifted. That makes "marked" mean "what the marker actually
// removes", rather than a second opinion about the file, and it needs no YAML
// parser here: this package has no dependencies and gains none for a build.
//
// Run from this repo, under Node, not bun:
//   node scripts/build-vendored-spec.mjs [monorepo] [out]
//   node scripts/build-vendored-spec.mjs --check    exit 1 if the committed
//                                                   copy is out of date

import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const args = process.argv.slice(2);
const check = args.includes("--check");
const positional = args.filter((a) => !a.startsWith("--"));
const mono = resolve(positional[0] ?? "/home/n2/Desktop/checkslip");
const out = resolve(positional[1] ?? "spec/openapi.json");

// Read from main through git, not from the working tree: a worktree can sit on
// a branch that has not landed, and then the copy describes something no
// customer is served. The freshness gate reads main the same way, and the one
// time that rule was broken the gate reported zero differences while knowing
// of a real one.
const work = mkdtempSync(join(tmpdir(), "checkslip-spec-"));
const sh = (cmd) =>
  execFileSync("bash", ["-c", cmd], { stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 28 });

// The tree holds a checkout of the contracts and an npm install, several MB a
// run, and three were left behind on this machine before this was added.
// Registered before the work, so a thrown error clears it too.
const cleanup = () => rmSync(work, { recursive: true, force: true });
process.on("exit", cleanup);
sh(
  `git -C ${JSON.stringify(mono)} archive main contracts site/src/lib/contracts | tar -x -C ${JSON.stringify(work)}`,
);

// The site's assembler imports `yaml`. The monorepo has no node_modules
// installed, and this package deliberately has no dependencies, so the parser
// is fetched into the temporary tree and thrown away with it. Printed rather
// than done quietly: a build that reaches the network should say so.
const work_pkg = join(work, "package.json");
writeFileSync(work_pkg, JSON.stringify({ name: "checkslip-spec-build", private: true, type: "module" }));
try {
  await import(join(work, "node_modules/yaml/dist/index.js"));
} catch {
  console.log("installing yaml into the temporary build tree (the site's assembler needs it)");
  sh(`cd ${JSON.stringify(work)} && npm install --no-save --no-audit --no-fund --silent yaml`);
}

const assembler = join(work, "site/src/lib/contracts/public-spec.ts");
const contracts = join(work, "contracts");
const { publicSpec } = await import(assembler);

// (1) the document exactly as the site serves it
const served = publicSpec(contracts).spec;

// (2) the same build with every x-not-mounted marker lifted
const lifted = join(work, "contracts-lifted");
sh(`cp -r ${JSON.stringify(contracts)} ${JSON.stringify(lifted)}`);
let liftedLines = 0;
for (const domain of readdirSync(lifted)) {
  const file = join(lifted, domain, "openapi.yaml");
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  const next = text.replaceAll(/^(\s*)x-not-mounted:(.*)$/gm, (_m, indent, rest) => {
    liftedLines += 1;
    return `${indent}x-marker-lifted-by-sdk-build:${rest}`;
  });
  if (next !== text) writeFileSync(file, next);
}
if (liftedLines === 0) {
  // Not an error: it is the day the last marker went. Say so, because a build
  // that silently produces the served document when it was asked to keep
  // something is indistinguishable from one that worked.
  console.log("no x-not-mounted markers in the contracts on main — the copy is the served document");
}
const whole = liftedLines === 0 ? served : publicSpec(lifted).spec;

// (3) the copy: served, plus whatever the markers removed, each marked
const spec = structuredClone(served);
const kept = [];
for (const [path, item] of Object.entries(whole.paths ?? {})) {
  for (const [method, op] of Object.entries(item)) {
    if (!["get", "post", "put", "patch", "delete"].includes(method)) continue;
    if (served.paths?.[path]?.[method] !== undefined) continue;
    spec.paths[path] ??= {};
    spec.paths[path][method] = { ...op, "x-not-mounted": true };
    kept.push(`${method.toUpperCase()} ${path}`);
  }
}
spec.paths = Object.fromEntries(Object.entries(spec.paths).sort(([a], [b]) => a.localeCompare(b)));

// the schemas those operations need, followed transitively: ExportColumn is
// reached through ExportRequest, and a one-level walk leaves it out, which made
// the freshness gate call a correct copy wrong
const refsIn = (node, seen = new Set()) => {
  if (Array.isArray(node)) for (const v of node) refsIn(v, seen);
  else if (node && typeof node === "object") {
    if (typeof node.$ref === "string" && node.$ref.includes("/")) seen.add(node.$ref.split("/").pop());
    for (const v of Object.values(node)) refsIn(v, seen);
  }
  return seen;
};
const wanted = new Set();
for (const name of kept) {
  const [method, path] = name.split(" ");
  for (const r of refsIn(whole.paths[path][method.toLowerCase()])) wanted.add(r);
}
for (let grew = true; grew; ) {
  grew = false;
  for (const name of [...wanted]) {
    for (const dep of refsIn(whole.components?.schemas?.[name])) {
      if (!wanted.has(dep)) {
        wanted.add(dep);
        grew = true;
      }
    }
  }
}
const addedSchemas = [];
for (const name of wanted) {
  if (spec.components.schemas[name] === undefined && whole.components?.schemas?.[name] !== undefined) {
    spec.components.schemas[name] = whole.components.schemas[name];
    addedSchemas.push(name);
  }
}
spec.components.schemas = Object.fromEntries(
  Object.entries(spec.components.schemas).sort(([a], [b]) => a.localeCompare(b)),
);

const text = `${JSON.stringify(spec, null, 2)}\n`;
if (check) {
  // Compare, do not write. CI runs this so a contract change that would alter
  // the copy cannot land while the committed copy still describes the old one.
  let current = null;
  try {
    current = readFileSync(out, "utf8");
  } catch {
    console.error(`--check: ${out} does not exist`);
    process.exit(1);
  }
  if (current !== text) {
    // Say what moved, not just that something did: a byte count alone sends
    // the reader to a 400 KB diff.
    const parse = (t) => {
      try {
        return JSON.parse(t);
      } catch {
        return null;
      }
    };
    const old_spec = parse(current);
    const names = (d) => (d ? Object.keys(d.components?.schemas ?? {}) : []);
    const ops = (d) =>
      d
        ? Object.entries(d.paths ?? {}).flatMap(([p, i]) =>
            Object.keys(i).map((m) => `${m.toUpperCase()} ${p}`),
          )
        : [];
    const gone = (a, b) => a.filter((x) => !b.includes(x));
    // Without this, a change that only rewords descriptions reports "none"
    // four times and reads like a false alarm. Today's refresh is exactly
    // that: same operations, same schemas, different sentences.
    const changedText = (a, b, path = "", acc = []) => {
      // One side, not both: a description that was added or taken away has a
      // string on one side and nothing on the other, and asking for two
      // strings let every such change fall through both branches and report
      // "nowhere". The four CreateExportRequest fields going from no text to
      // their customer words is exactly that case.
      if (typeof a === "string" || typeof b === "string") {
        if (a !== b) acc.push(path || "(root)");
      } else if (a && b && typeof a === "object" && typeof b === "object") {
        for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
          changedText(a[k], b[k], path ? `${path}.${k}` : k, acc);
        }
      }
      return acc;
    };
    console.error(
      `--check: ${out} is out of date (${current.length} bytes committed, ${text.length} bytes rebuilt)\n` +
        `  operations added: ${gone(ops(spec), ops(old_spec)).join(", ") || "none"}\n` +
        `  operations removed: ${gone(ops(old_spec), ops(spec)).join(", ") || "none"}\n` +
        `  schemas added: ${gone(names(spec), names(old_spec)).join(", ") || "none"}\n` +
        `  schemas removed: ${gone(names(old_spec), names(spec)).join(", ") || "none"}\n` +
        `  text changed at: ${changedText(old_spec, spec).slice(0, 6).join(", ") || "nowhere"}` +
        `${changedText(old_spec, spec).length > 6 ? ` and ${changedText(old_spec, spec).length - 6} more` : ""}\n` +
        "  rerun without --check to update it",
    );
    process.exit(1);
  }
  console.log(`--check: ${out} is up to date (${text.length} bytes)`);
} else {
  writeFileSync(out, text);
}
const routes = Object.values(spec.paths).reduce((n, p) => n + Object.keys(p).length, 0);
console.log(
  `${check ? "checked" : "wrote"} ${out}\n` +
    `  paths ${Object.keys(spec.paths).length} · routes ${routes} · schemas ${Object.keys(spec.components.schemas).length}\n` +
    `  markers lifted: ${liftedLines}\n` +
    `  kept ${kept.length} unmounted operation(s): ${kept.join(", ") || "none"}\n` +
    `  and ${addedSchemas.length} schema(s) they need: ${addedSchemas.sort().join(", ") || "none"}`,
);

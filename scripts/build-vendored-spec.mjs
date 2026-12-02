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
import { writeFileSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const mono = resolve(process.argv[2] ?? "/home/n2/Desktop/checkslip");
const out = resolve(process.argv[3] ?? "spec/openapi.json");

// Read from main through git, not from the working tree: a worktree can sit on
// a branch that has not landed, and then the copy describes something no
// customer is served. The freshness gate reads main the same way, and the one
// time that rule was broken the gate reported zero differences while knowing
// of a real one.
const work = mkdtempSync(join(tmpdir(), "checkslip-spec-"));
const sh = (cmd) => execFileSync("bash", ["-c", cmd], { stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 28 });

// The tree holds a checkout of the contracts and an npm install, several MB a
// run, and three were left behind on this machine before this was added.
// Registered before the work, so a thrown error clears it too.
const cleanup = () => rmSync(work, { recursive: true, force: true });
process.on("exit", cleanup);
sh(`git -C ${JSON.stringify(mono)} archive main contracts site/src/lib/contracts | tar -x -C ${JSON.stringify(work)}`);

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

writeFileSync(out, `${JSON.stringify(spec, null, 2)}\n`);
const routes = Object.values(spec.paths).reduce((n, p) => n + Object.keys(p).length, 0);
console.log(
	`wrote ${out}\n` +
		`  paths ${Object.keys(spec.paths).length} · routes ${routes} · schemas ${Object.keys(spec.components.schemas).length}\n` +
		`  markers lifted: ${liftedLines}\n` +
		`  kept ${kept.length} unmounted operation(s): ${kept.join(", ") || "none"}\n` +
		`  and ${addedSchemas.length} schema(s) they need: ${addedSchemas.sort().join(", ") || "none"}`,
);

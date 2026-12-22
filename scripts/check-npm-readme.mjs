// Assert that npm will publish README.md as this package's registry page.
//
// Why this exists: npm does not read `readme` from package.json and does not
// honour `files`. At publish time it globs `{README,README.*}` over the package
// directory, takes the first name matching /\.m?a?r?k?d?o?w?n?$/i and stops
// (@npmcli/package-json/lib/normalize.js). With README.md and README.th.md both
// present that glob returns ["README.th.md", "README.md"], so npm published the
// Thai README as the page for @checkslip/sdk: measured 22 Dec 2026, the
// registry's readme field was byte-identical to README.th.md and contained the
// English opening sentence zero times. Removing the file from `files` changes
// nothing, because the glob reads the directory, not the published file list.
//
// The Thai README is therefore named README-th.md, which the glob cannot match
// because it needs a literal "README.". This check exists so that adding any
// README.<something>.md later cannot quietly take the page back.
//
// It calls the same module npm publish calls, rather than restating the glob,
// so it cannot drift from npm's real behaviour. It also runs a control: a
// scratch package with the old layout must NOT resolve to README.md. Without
// that leg a pass here would only prove the script ran.

import { execFileSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const require = createRequire(import.meta.url);

const DEP = path.join("node_modules", "@npmcli", "package-json");

function npmSays(args) {
  try {
    return execFileSync("npm", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
}

/** The exact implementation `npm publish` uses, or a loud failure. */
function loadNpmPackageJson() {
  const tried = [];
  const candidates = [];

  // `npm root -g` can name a prefix that does not hold npm itself (it does on
  // a node-version-manager layout), so ask where npm's own CLI file lives too.
  const cliPath = npmSays(["prefix", "-g"]);
  const roots = [npmSays(["root", "-g"]), cliPath && path.join(cliPath, "lib", "node_modules")];
  for (const root of roots) {
    if (root) candidates.push(path.join(root, "npm", DEP));
  }

  // The npm bundled beside this very node binary.
  candidates.push(path.join(path.dirname(process.execPath), "..", "lib", "node_modules", "npm", DEP));

  candidates.push("@npmcli/package-json");

  for (const candidate of candidates) {
    try {
      return require(candidate);
    } catch (err) {
      tried.push(`${candidate}: ${err.code ?? err.message}`);
    }
  }
  throw new Error(
    "could not load @npmcli/package-json, the module npm publish uses to pick " +
      "the readme. This check fails closed rather than skip, because a skip " +
      "here is how the Thai README reached the npm page unnoticed.\n  tried:\n    " +
      tried.join("\n    "),
  );
}

async function pick(PackageJson, dir) {
  const pkg = await PackageJson.load(dir);
  await pkg.normalize({ steps: ["readme"] });
  return pkg.content.readmeFilename;
}

/** A scratch package in the layout that caused the defect. */
async function controlPick(PackageJson) {
  const dir = await mkdtemp(path.join(tmpdir(), "checkslip-readme-control-"));
  try {
    await writeFile(path.join(dir, "package.json"), JSON.stringify({ name: "control", version: "0.0.0" }));
    await writeFile(path.join(dir, "README.md"), "# english\n");
    await writeFile(path.join(dir, "README.th.md"), "# thai\n");
    return await pick(PackageJson, dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const PackageJson = loadNpmPackageJson();
const npmVersion = npmSays(["--version"]) ?? "unknown";

const root = path.resolve(import.meta.dirname, "..");
const chosen = await pick(PackageJson, root);
const control = await controlPick(PackageJson);

console.log(`check-npm-readme: npm ${npmVersion}`);
console.log(`  this package -> ${chosen}`);
console.log(`  control (README.md + README.th.md) -> ${control}`);

if (control === "README.md") {
  // npm's selection changed upstream. The pass below is then untested, so say
  // so loudly instead of printing a green that proves nothing.
  console.log(
    "  ⚠️  the control no longer reproduces the defect on this npm. The pass " +
      "below is not evidence on this version; re-read normalize.js and decide " +
      "whether this check and the README-th.md name are still needed.",
  );
}

if (chosen !== "README.md") {
  console.error(
    `\n🔴 npm would publish ${chosen} as this package's registry page, not ` +
      "README.md.\n" +
      "   Cause: a file matching README.<something> sorts ahead of README.md in " +
      "npm's glob.\n" +
      '   Fix: name it so it cannot match a literal "README." prefix, the way ' +
      "README-th.md does.\n",
  );
  process.exit(1);
}

console.log("  ✅ npm will publish README.md");

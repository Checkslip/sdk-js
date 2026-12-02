/**
 * Exercise this SDK against the real API.
 *
 * An SDK whose tests pass against recorded responses can still fail the first
 * time it meets prod: a header the API rejects, a field the document describes
 * but the deploy does not send, an error shape the typed error does not match.
 * The unit suite cannot see any of that, by design — it must not need the
 * network.
 *
 * The key is read from a file and never printed. Run it with
 *
 *   CHECKSLIP_SMOKE_KEY_FILE=/path/to/key npx tsx examples/smoke.ts
 *
 * A lookup only costs a credit when it finds a transfer, so the image step
 * runs only when CHECKSLIP_SMOKE_IMAGE names one. The rest are reads.
 */

import { readFile } from "node:fs/promises";
import process from "node:process";

import { Checkslip, CheckslipError } from "../src/index.js";

let failed = 0;

async function step(name: string, fn: () => Promise<string>): Promise<void> {
  try {
    console.log(`PASS  ${name}: ${await fn()}`);
  } catch (error) {
    failed += 1;
    const shown = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    console.log(`FAIL  ${name}: ${shown}`);
  }
}

const keyFile = process.env.CHECKSLIP_SMOKE_KEY_FILE;
if (!keyFile) {
  console.error("set CHECKSLIP_SMOKE_KEY_FILE to the file holding the key");
  process.exit(2);
}
// Only the trimmed contents, straight into the client: never logged, never put
// in an environment variable a child process would inherit.
const apiKey = (await readFile(keyFile, "utf8")).trim();
const client = new Checkslip({ apiKey });

await step("banks", async () => {
  const banks = await client.banks.list();
  if (banks.length === 0) throw new Error("the list is empty");
  return `${banks.length} banks, first ${banks[0]!.code}`;
});

// A QR payload the API cannot read. It is refused before any bank is asked, so
// it costs nothing, and it is the cheapest way to see whether the typed error
// survives a real response.
await step("invalid qr is a typed error", async () => {
  try {
    await client.slips.lookup({ qr: "not-a-qr-payload" });
  } catch (error) {
    if (!(error instanceof CheckslipError)) {
      throw new Error(`wanted a CheckslipError, got ${String(error)}`);
    }
    if (error.code !== "INVALID_QR") {
      throw new Error(`wanted INVALID_QR, got ${String(error.code)}`);
    }
    return `code ${error.code}, status ${String(error.status)}`;
  }
  throw new Error("the lookup did not throw");
});

await step("history page (slip:read)", async () => {
  const page = await client.slips.list({ limit: 2 });
  const rows = page.items;
  let note = `${rows.length} rows`;
  if (rows[0]) note += `, first code ${rows[0].code}`;
  return note;
});

await step("credit balance (billing:read)", async () => {
  const balance = await client.billing.balance.get();
  return `${balance.credits} credits left`;
});

await step("audit events (audit:read)", async () => {
  const page = await client.audit.events.list({ limit: 1 });
  return `${page.items.length} rows`;
});

await step("webhook endpoints (webhook:read)", async () => {
  const page = await client.webhooks.endpoints.list({ limit: 5 });
  return `${page.items.length} endpoints`;
});

await step("event types (webhook:read)", async () => {
  const types = await client.webhooks.eventTypes.list();
  return `${types.length} event types`;
});

const imagePath = process.env.CHECKSLIP_SMOKE_IMAGE;
if (imagePath) {
  await step("wallet slip image", async () => {
    const image = await readFile(imagePath);
    const check = await client.slips.lookup({ image, filename: "slip.jpg" });
    let note = `outcome ${check.outcome}, code ${check.code}`;
    if (check.slip && "kind" in check.slip && check.slip.kind) {
      note += `, kind ${check.slip.kind}`;
    }
    return note;
  });
} else {
  console.log("SKIP  wallet slip image: set CHECKSLIP_SMOKE_IMAGE to run it");
}

console.log();
if (failed > 0) {
  console.log(`js: ${failed} step(s) failed`);
  process.exit(1);
}
console.log("js: ALL PASS");

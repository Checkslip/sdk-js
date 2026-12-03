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

import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import process from "node:process";

import { Checkslip, CheckslipError } from "../src/index.js";
import type { WebhookEndpointWithSecret } from "../src/types.js";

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
  const first = banks[0];
  if (!first) throw new Error("the list is empty");
  return `${banks.length} banks, first ${first.code}`;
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

// The only step that writes. Everything it creates is deleted in the same
// step, including when an assertion in the middle fails: an endpoint left
// behind on a real account would keep receiving deliveries.
//
// It needs a key with webhook write access. With a read-only key the API
// refuses the create, and the step says so instead of failing the run, so the
// same file works with either key.
await step("webhook endpoint lifecycle (webhook:write)", async () => {
  const url = `https://example.com/checkslip-sdk-smoke/${randomUUID()}`;
  let created: WebhookEndpointWithSecret;
  try {
    created = await client.webhooks.endpoints.create({
      url,
      description: "checkslip SDK smoke test, deleted in the same run",
      // Only a type the API reports as subscribable is accepted here. The
      // document's EventType enum also holds "webhook.test", which the API
      // refuses in this field with UNKNOWN_EVENT_TYPE: it is a type the API
      // sends, not one you can subscribe to.
      event_types: ["slip.checked"],
    });
  } catch (error) {
    if (error instanceof CheckslipError && error.code === "FORBIDDEN") {
      return "skipped: this key cannot write webhooks";
    }
    if (error instanceof CheckslipError && error.code === "ENDPOINT_LIMIT_REACHED") {
      return "skipped: the account is at its endpoint limit, so nothing was created";
    }
    throw error;
  }

  const done: string[] = [];
  try {
    if (created.url !== url) throw new Error(`url came back as ${created.url}`);
    // The secret is returned only here. Whether it arrived is worth asserting;
    // the value itself is never printed and never leaves this block.
    if (!created.secret) throw new Error("create returned no secret");
    done.push(`created ${created.id}`);

    const fetched = await client.webhooks.endpoints.get(created.id);
    if (fetched.url !== url) throw new Error(`get returned ${fetched.url}`);
    if (!fetched.enabled) throw new Error("a new endpoint should be enabled");
    const hintBefore = fetched.secret_hint;

    const updated = await client.webhooks.endpoints.update(created.id, {
      description: "checkslip SDK smoke test, updated then deleted",
    });
    if (updated.description === fetched.description) {
      throw new Error("update returned the old description");
    }
    done.push("updated");

    // Rotation keeps the old secret alive for a while, and the response is the
    // only place that says until when.
    const rotation = await client.webhooks.endpoints.rotateSecret(created.id);
    if (!rotation.previous_secret_expires_at) {
      throw new Error("rotation did not say when the old secret stops working");
    }
    const afterRotation = await client.webhooks.endpoints.get(created.id);
    if (afterRotation.secret_hint === hintBefore) {
      throw new Error("the secret hint did not change, so the secret may not have");
    }
    done.push("secret rotated");

    const delivery = await client.webhooks.endpoints.sendTest(created.id);
    done.push(`test delivery ${delivery.id}`);
  } finally {
    // Reported, not thrown: a failed delete must not hide the failure that
    // brought us here, and it has to be said out loud because it leaves
    // something behind on a real account.
    try {
      await client.webhooks.endpoints.delete(created.id);
      done.push("deleted");
    } catch (error) {
      const shown = error instanceof Error ? error.message : String(error);
      console.log(`      LEFT BEHIND: delete ${created.id} failed: ${shown}`);
    }
  }

  // Delete has to be visible to the next reader, not just accepted.
  try {
    await client.webhooks.endpoints.get(created.id);
    throw new Error("the endpoint is still readable after delete");
  } catch (error) {
    if (!(error instanceof CheckslipError) || error.status !== 404) throw error;
    done.push("gone");
  }

  return done.join(", ");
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

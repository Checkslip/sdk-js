import { describe, expect, it } from "bun:test";
import { Checkslip } from "../src/index.js";
import type {
  ApiRequestRecord,
  AuditEvent,
  CreditEntry,
  CreditReason,
  CustomerFreeReason,
  FreeReason,
  SlipCheck,
  SlipCheckRecord,
  SlipCountsParams,
  SlipListParams,
  UsageCounts,
  WebhookEndpoint,
  WebhookEndpointDisabledReason,
} from "../src/types.js";
import { client, FOUND, json, QR, TEST_KEY } from "./helpers.js";

/**
 * These tests guard the surface the four Checkslip SDKs share.
 * They are not about JavaScript behaviour: they exist so the four SDKs cannot
 * drift apart again, which is what happened in the first drafts.
 */

/** Fields that left the customer API. They must never come back into the types. */
const WITHDRAWN_FIELDS = [
  "trace_id",
  "recorded_by",
  "chain",
  "build",
  "source_domain",
  "redactions",
  "causation_id",
  "upstream_ms",
  "assurance",
] as const;

describe("tolerating fields the SDK does not model", () => {
  // The published OpenAPI document decides what the SDK exposes.
  // A response may still carry something the SDK does not model, so parsing
  // must not depend on the exact set of fields.
  const withExtras = {
    ...FOUND,
    trace_id: "0af7651916cd43dd8448eb211c80319c",
    recorded_by: "gw-1",
    chain: {},
    build: "2026.11.9",
  };

  it("parses a payload carrying fields the SDK does not model", async () => {
    const { checkslip } = client([json(withExtras)]);
    const check = await checkslip.slips.lookup({ qr: QR });
    expect(check.request_id).toBe(FOUND.request_id);
    expect(check.outcome).toBe("FOUND");
  });

  it("parses the same payload without them", async () => {
    const { checkslip } = client([json(FOUND)]);
    const check = await checkslip.slips.lookup({ qr: QR });
    expect(check.request_id).toBe(FOUND.request_id);
  });

  it("gives the same documented result either way", async () => {
    const a = await client([json(withExtras)]).checkslip.slips.lookup({ qr: QR });
    const b = await client([json(FOUND)]).checkslip.slips.lookup({ qr: QR });
    for (const key of Object.keys(b) as (keyof typeof b)[]) {
      expect(a[key]).toEqual(b[key]);
    }
    expect(a.slip).toEqual(b.slip);
  });

  it("keeps the withdrawn fields out of the generated types", () => {
    const request = {} as ApiRequestRecord;
    const audit = {} as AuditEvent;
    // @ts-expect-error trace_id left the customer API
    void request.trace_id;
    // @ts-expect-error recorded_by left the customer API
    void request.recorded_by;
    // @ts-expect-error chain left the customer API
    void request.chain;
    // @ts-expect-error redactions left the customer API
    void request.redactions;
    // @ts-expect-error source_domain left the customer API
    void audit.source_domain;
    // actor is read as its own object: `{} as AuditEvent` has no actor at
    // runtime, so reaching through it would throw before the type is tested.
    const actor = {} as AuditEvent["actor"];
    // @ts-expect-error actor.assurance is never in a customer's answer: the
    // audit routes reply from an allow-list that leaves it out.
    void actor.assurance;
    expect(WITHDRAWN_FIELDS).toHaveLength(9);
  });

  it("keeps the fields the API dropped off the lookup types", () => {
    // The published document no longer lists these, so the types must not
    // either. This is now the document's doing, not a local strip.
    const check = {} as SlipCheck;
    const record = {} as SlipCheckRecord;
    // @ts-expect-error latency_ms left the lookup types
    void check.latency_ms;
    // @ts-expect-error upstream_ms left the lookup types
    void check.upstream_ms;
    // @ts-expect-error checked_elsewhere left the lookup types
    void check.checked_elsewhere;
    // @ts-expect-error latency_ms left the stored record too
    void record.latency_ms;
    // @ts-expect-error upstream_ms left the stored record too
    void record.upstream_ms;
    // @ts-expect-error checked_elsewhere left the stored record too
    void record.checked_elsewhere;
  });

  it("does carry latency_ms on a request record, which the contract requires", () => {
    const request = {} as ApiRequestRecord;
    const ms: number = request.latency_ms;
    void ms;
    expect(WITHDRAWN_FIELDS).not.toContain("latency_ms");
  });
});

describe("the free_reason filter", () => {
  // The API closed this filter to the nine reasons a customer can receive, so
  // the SDK offers CustomerFreeReason for it and keeps the wider FreeReason
  // for what the API sends back.
  it("takes the reasons a customer receives, and not the retired ones", () => {
    const ok: SlipListParams["free_reason"] = ["DUPLICATE", "TOO_OLD"];
    void ok;
    // @ts-expect-error NO_CREDIT is retired and the API does not accept it in a filter
    const retired: SlipListParams["free_reason"] = ["NO_CREDIT"];
    void retired;
    const named: CustomerFreeReason = "SYSTEM_ERROR";
    expect(named).toBe("SYSTEM_ERROR");
  });

  it("repeats the key once per value", async () => {
    const { checkslip, calls } = client([json({ items: [], next_cursor: null })]);
    await checkslip.slips.list({ free_reason: ["DUPLICATE", "TOO_OLD"] });
    const url = new URL(calls[0]?.url ?? "");
    expect(url.searchParams.getAll("free_reason")).toEqual(["DUPLICATE", "TOO_OLD"]);
  });

  it("leaves the counts filter wide, because counts ignore it", () => {
    // SlipCounts.filters_ignored lists free_reason: the API takes it and does
    // not use it, so narrowing it here would reject what the API accepts.
    const anyReason: SlipCountsParams["free_reason"] = ["NO_CREDIT", "ANYTHING_ELSE"];
    void anyReason;
  });
});

describe("why a webhook endpoint is off", () => {
  // webhook 0.7.0 added STAFF to a field that had been a closed enum. The
  // other three SDKs carry an unknown reason as its raw string, so the
  // document declares this field the way it declares free_reason and the
  // generated union keeps a raw-string escape. Without it a caller could not
  // write the STAFF branch until the SDK was published again.
  it("names STAFF and still takes a reason added later", () => {
    const staff: WebhookEndpointDisabledReason = "STAFF";
    expect(staff).toBe("STAFF");

    const later: WebhookEndpoint["disabled_reason"] = "SOMETHING_ADDED_LATER";
    expect(later).toBe("SOMETHING_ADDED_LATER");

    const off: WebhookEndpoint["disabled_reason"] = null;
    expect(off).toBeNull();
  });

  it("hands the reason back as the API sent it", async () => {
    const endpoint = {
      id: "ep_1",
      url: "https://shop.test/hooks",
      description: null,
      event_types: ["slip.checked"],
      enabled: false,
      disabled_reason: "STAFF",
      secret_hint: "\u2026a1b2",
      previous_secret_expires_at: null,
      created_at: "2026-11-01T00:00:00Z",
      updated_at: "2026-11-01T00:00:00Z",
    };
    const { checkslip } = client([json({ items: [endpoint], next_cursor: null })]);
    const page = await checkslip.webhooks.endpoints.list();
    expect(page.items[0]?.disabled_reason).toBe("STAFF");
  });
});

describe("why the credit balance changed", () => {
  // billing added ACCOUNT_RESTORED to CreditReason, and the API already sends
  // it. Until the refreshed spec landed, a caller comparing entry.reason to
  // that value got TS2367 "have no overlap", so the value the API sends was
  // unusable from TypeScript.
  it("names ACCOUNT_RESTORED", () => {
    const restored: CreditEntry["reason"] = "ACCOUNT_RESTORED";
    expect(restored).toBe("ACCOUNT_RESTORED");
  });

  it("names EXPIRY_EXTENDED", () => {
    const extended: CreditReason = "EXPIRY_EXTENDED";
    expect(extended).toBe("EXPIRY_EXTENDED");
  });

  it("hands the reason back as the API sent it", async () => {
    const entry = {
      id: "0193a1f0-0000-7000-8000-000000000001",
      delta: 50,
      balance_after: 50,
      expires_at_after: null,
      reason: "ACCOUNT_RESTORED",
      free_reason: null,
      ref_type: "STAFF",
      ref_id: null,
      created_at: "2026-11-12T00:00:00Z",
    };
    const { checkslip } = client([json({ items: [entry], next_cursor: null })]);
    const page = await checkslip.billing.ledger.list();
    expect(page.items[0]?.reason).toBe("ACCOUNT_RESTORED");
  });

  // billing widened the field the way free_reason and disabled_reason are
  // widened, so the escape below exists and CreditEntry.reason is registered in
  // MUST_STAY_OPEN. Before that the document declared the enum closed and this
  // assertion would not compile.
  it("still takes a reason added later", () => {
    const later: CreditEntry["reason"] = "SOMETHING_ADDED_LATER";
    expect(later).toBe("SOMETHING_ADDED_LATER");

    const named: CreditReason = "ACCOUNT_RESTORED";
    expect(named).toBe("ACCOUNT_RESTORED");
  });
});

describe("usage counts, now that the deprecated pair is gone", () => {
  // The API has dropped free_no_credit and free_hold_expired. The SDK and the
  // API are deployed separately, so an answer that still carries them has to
  // keep working even though the type no longer offers them.
  it("types free_other as always present and no longer has the deprecated pair", () => {
    const counts = {} as UsageCounts;
    // The document lists free_other as required, so reading it needs no guard.
    const other: number = counts.free_other;
    const required: number = counts.free_system_error;
    void [other, required];
    // @ts-expect-error free_no_credit left UsageCounts
    void counts.free_no_credit;
    // @ts-expect-error free_hold_expired left UsageCounts
    void counts.free_hold_expired;
  });

  it("names OTHER as a free reason", () => {
    const reason: FreeReason = "OTHER";
    expect(reason).toBe("OTHER");
  });

  it("reads a report, and one that still carries the dropped counts", async () => {
    const common = {
      checks: 12,
      charged: 7,
      free_not_found: 1,
      free_duplicate: 0,
      free_unavailable: 0,
      free_invalid_qr: 0,
      free_invalid_file: 0,
      free_qr_tampered: 0,
      free_too_old: 0,
      free_system_error: 0,
    };
    const report = (totals: Record<string, number>) => ({
      interval: "day",
      as_of: "2026-11-09T10:00:00+07:00",
      from: "2026-11-01",
      to: "2026-11-09",
      timezone: "Asia/Bangkok",
      buckets: [{ start: "2026-11-01", ...totals }],
      totals,
    });

    // An older deployment still sends the two dropped counts. They are not on
    // the type any more, so reading one needs a cast, but the answer must come
    // through untouched rather than being stripped or rejected.
    const before = client([json(report({ ...common, free_no_credit: 3, free_hold_expired: 2 }))]);
    const old = await before.checkslip.usage.get({ from: "2026-11-01", to: "2026-11-09" });
    expect((old.totals as unknown as Record<string, number>).free_no_credit).toBe(3);
    expect(old.totals.free_other).toBeUndefined();

    const after = client([json(report({ ...common, free_other: 5 }))]);
    const now = await after.checkslip.usage.get({ from: "2026-11-01", to: "2026-11-09" });
    expect(now.totals.free_other).toBe(5);
    expect(now.buckets[0]?.free_other).toBe(5);
  });
});

describe("202 is success, not an error", () => {
  it("resolves a lookup that answers 202 PENDING", async () => {
    // The contract requires slip and does not make it nullable, so a pending
    // answer carries the summary form rather than null.
    const pending = {
      ...FOUND,
      outcome: "PENDING",
      slip: { trans_ref: "630210534087", sender_bank: FOUND.slip.sender.bank },
    };
    const { checkslip } = client([json(pending, 202)]);
    const check = await checkslip.slips.lookup({ qr: QR });
    expect(check.outcome).toBe("PENDING");
  });

  it("resolves an export that answers 202", async () => {
    const body = { export_id: "exp_1", state: "RUNNING", created_at: "", request: { columns: [] } };
    const { checkslip } = client([json(body, 202)]);
    await expect(checkslip.slips.exports.create({ columns: [] } as never)).resolves.toMatchObject({
      export_id: "exp_1",
    });
  });

  it("returns nothing when deleting an endpoint answers 204", async () => {
    const { checkslip } = client([new Response(null, { status: 204 })]);
    await expect(checkslip.webhooks.endpoints.delete("ep_1")).resolves.toBeUndefined();
  });
});

describe("envelope unwrapping", () => {
  it("unwraps a bare {items} list to the items (banks)", async () => {
    const bank = { code: "KKP", bot_code: "069", name_th: "a", name_en: "b" };
    const { checkslip } = client([json({ items: [bank] })]);
    const banks = await checkslip.banks.list();
    expect(Array.isArray(banks)).toBe(true);
    expect(banks[0]?.code).toBe("KKP");
  });

  // The wallets the banks list carries, in both shapes the SDK can meet: the
  // field present, and the field absent. Absent is not hypothetical — the
  // route answered without it until the deploy that added it — and it has to
  // read as no wallets rather than as an error.
  it("reads the wallets apart from the banks", async () => {
    const bank = { code: "KKP", bot_code: "069", name_th: "a", name_en: "b" };
    const wallet = {
      code: "TRUEMONEY",
      name_th: "ทรูมันนี่ วอลเล็ท",
      name_en: "TrueMoney Wallet",
      supported_since: "2026-12-02",
      lookback_days: null,
    };
    const { checkslip } = client([json({ items: [bank], wallets: [wallet] })]);
    const wallets = await checkslip.banks.wallets();
    expect(wallets).toHaveLength(1);
    expect(wallets[0]?.code).toBe("TRUEMONEY");
    expect(wallets[0]?.name_en).toBe("TrueMoney Wallet");
    // null means nobody has measured it, which is not zero days.
    expect(wallets[0]?.lookback_days).toBeNull();
  });

  it("reads a banks answer without the wallets field as no wallets", async () => {
    const bank = { code: "KKP", bot_code: "069", name_th: "a", name_en: "b" };
    const { checkslip } = client([json({ items: [bank] })]);
    await expect(checkslip.banks.wallets()).resolves.toEqual([]);
  });

  it("unwraps the event types", async () => {
    const { checkslip } = client([json({ items: [{ type: "slip.checked" }] })]);
    await expect(checkslip.webhooks.eventTypes.list()).resolves.toHaveLength(1);
  });

  it("keeps the package list whole, because it carries more than items", async () => {
    const body = { items: [{ code: "p1" }], prices_include_vat: true, checkout_open: true };
    const { checkslip } = client([json(body)]);
    const packages = await checkslip.billing.packages.list();
    expect(packages.prices_include_vat).toBe(true);
    expect(packages.checkout_open).toBe(true);
    expect(packages.items).toHaveLength(1);
  });

  it("keeps next_cursor on a page", async () => {
    const { checkslip } = client([json({ items: [FOUND], next_cursor: "c2" })]);
    const page = await checkslip.slips.list();
    expect(page.items).toHaveLength(1);
    expect(page.nextCursor).toBe("c2");
    expect(page.hasNextPage()).toBe(true);
  });
});

describe("naming parity across the four SDKs", () => {
  // Every canonical resource.method, spelled the JavaScript way. 39 API
  // operations + 9 listAll iterators + the local webhooks.verify +
  // banks.wallets = 50. banks.wallets is a second reading of one of those
  // operations rather than a fortieth: GET /api/banks answers with the banks
  // and the wallets, and each method hands back one of the two lists.
  // Audit checkpoints, chain checks and signing keys left the customer API on
  // 9 Nov 2026, so they are not here.
  const CANONICAL = [
    "slips.lookup",
    "slips.get",
    "slips.list",
    "slips.listAll",
    "slips.counts",
    "slips.exports.create",
    "slips.exports.get",
    "slips.exports.downloadPart",
    "banks.list",
    "banks.wallets",
    "billing.balance.get",
    "billing.info.get",
    "billing.info.update",
    "billing.packages.list",
    "billing.ledger.list",
    "billing.ledger.listAll",
    "billing.orders.list",
    "billing.orders.listAll",
    "billing.orders.get",
    "billing.orders.sync",
    "billing.receipts.list",
    "billing.receipts.listAll",
    "billing.receipts.get",
    "usage.get",
    "audit.events.list",
    "audit.events.listAll",
    "audit.events.get",
    "audit.requests.list",
    "audit.requests.listAll",
    "audit.requests.get",
    "audit.exports.list",
    "audit.exports.listAll",
    "audit.exports.create",
    "audit.exports.get",
    "audit.exports.download",
    "webhooks.endpoints.list",
    "webhooks.endpoints.listAll",
    "webhooks.endpoints.create",
    "webhooks.endpoints.get",
    "webhooks.endpoints.update",
    "webhooks.endpoints.delete",
    "webhooks.endpoints.recover",
    "webhooks.endpoints.rotateSecret",
    "webhooks.endpoints.sendTest",
    "webhooks.deliveries.list",
    "webhooks.deliveries.listAll",
    "webhooks.deliveries.get",
    "webhooks.deliveries.redeliver",
    "webhooks.eventTypes.list",
    "webhooks.verify",
  ] as const;

  const checkslip = new Checkslip({ apiKey: TEST_KEY, fetch: (() => {}) as never });

  function resolve(path: string): unknown {
    return path
      .split(".")
      .reduce<Record<string, unknown>>(
        (node, key) => node[key] as Record<string, unknown>,
        checkslip as unknown as Record<string, unknown>,
      );
  }

  it("has 50 canonical names, one per table row plus the iterators", () => {
    expect(new Set(CANONICAL).size).toBe(50);
  });

  it.each(CANONICAL)("exposes %s", (path) => {
    expect(typeof resolve(path)).toBe("function");
  });

  it("exposes no methods the table does not list", () => {
    const expected = new Set<string>(CANONICAL);
    const extra: string[] = [];

    const walk = (node: object, prefix: string, depth: number) => {
      if (depth > 3) return;
      for (const key of Object.getOwnPropertyNames(Object.getPrototypeOf(node))) {
        if (key === "constructor" || key.startsWith("_")) continue;
        const path = `${prefix}${key}`;
        if (typeof (node as Record<string, unknown>)[key] === "function" && !expected.has(path)) {
          extra.push(path);
        }
      }
      for (const [key, value] of Object.entries(node)) {
        if (value && typeof value === "object" && key !== "http") {
          walk(value, `${prefix}${key}.`, depth + 1);
        }
      }
    };

    for (const group of ["slips", "banks", "billing", "usage", "audit", "webhooks"] as const) {
      walk(checkslip[group], `${group}.`, 1);
    }
    expect(extra).toEqual([]);
  });
});

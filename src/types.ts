/**
 * Named types for the Checkslip API, taken from the generated OpenAPI types.
 * Field names stay in snake_case, exactly as the API sends them.
 */
import type { components, operations } from "./generated/openapi.js";

export type { components, operations, paths } from "./generated/openapi.js";

type Schemas = components["schemas"];

/** Query parameters of an operation, with the optional wrapper removed. */
export type QueryOf<K extends keyof operations> = operations[K]["parameters"] extends {
  query?: infer Q;
}
  ? NonNullable<Q>
  : never;

/** JSON request body of an operation. */
export type BodyOf<K extends keyof operations> = operations[K] extends {
  requestBody?: { content: infer C };
}
  ? C extends { "application/json": infer B }
    ? B
    : C extends { "application/merge-patch+json": infer B }
      ? B
      : never
  : never;

/** JSON body of the first successful response of an operation. */
export type ResponseOf<K extends keyof operations> = operations[K]["responses"] extends infer R
  ? R extends { 200: { content: { "application/json": infer B } } }
    ? B
    : R extends { 201: { content: { "application/json": infer B } } }
      ? B
      : R extends { 202: { content: { "application/json": infer B } } }
        ? B
        : never
  : never;

// Errors

/**
 * RFC 9457 problem body. Every error response has `type`, `title`, `status`,
 * `code` and `instance`.
 *
 * One type covers every route. A member only some answers carry is optional
 * here, and its type comes from the route that sends it, so none of them can
 * drift from the API.
 */
export type Problem = Schemas["Problem"] & {
  /**
   * Why this lookup has not settled whether a matching transfer exists; only
   * on `UNAVAILABLE`. `NOT_SEEN` means that, for a bank slip, the bank does not show this
   * transfer at the time of the lookup. `SOURCE_DOWN` means no usable answer
   * from the source. If the field is missing, or carries a value you
   * do not know, handle it like `SOURCE_DOWN`. `Retry-After` differs by
   * reason.
   */
  reason?: Schemas["verify.Problem"]["reason"];
  /** The order a billing error is about, when the API names one. */
  order_id?: Schemas["billing.Problem"]["order_id"];
  /** The step-up action to ask for, when a billing call needs one. */
  action?: Schemas["billing.Problem"]["action"];
  /** The lookup a usage error is about, when the API names one. */
  check?: Schemas["metering.Problem"]["check"];
};

/**
 * The reasons a lookup answers `UNAVAILABLE`. The API can add more, so a
 * value this version does not list is still a string: handle it, and a
 * missing reason, like `SOURCE_DOWN`.
 */
export type UnavailableReason = "NOT_SEEN" | "SOURCE_DOWN";

// Slips

/** Result of a lookup: the outcome and what the source returned. */
export type SlipCheck = Schemas["SlipCheck"];
/** One past lookup, as returned by `slips.list()` and `slips.get()`. */
export type SlipCheckRecord = Schemas["SlipCheckRecord"];
/** Transfer data the source returned. Present in full when the outcome is FOUND. */
export type Slip = Schemas["Slip"];
/** Shorter slip data for outcomes other than FOUND. */
export type SlipSummary = Schemas["SlipSummary"];
/**
 * Outcome of a lookup in `SlipCheck`.
 *
 * The set is open: the API can add a value here later. Treat a value your code
 * does not know as not FOUND; it does not say the transfer happened. Test for
 * "FOUND", because a test written against "NOT_FOUND" lets a new value count
 * as a payment.
 *
 *     if (check.outcome === "FOUND") {
 *       // the source showed the transfer
 *     }
 */
export type LookupOutcome = Schemas["SlipCheck"]["outcome"];
/** Every outcome a stored lookup can have. */
export type CheckOutcome = Schemas["CheckOutcome"];
/** An amount in satang (1 THB = 100 satang). */
export type Money = Schemas["verify.Money"];
/** A bank as shown on a slip. */
export type Bank = Schemas["Bank"];
/**
 * A wallet as shown on a slip, in place of a bank.
 *
 * Read it when that side's `kind` is `WALLET`, because `bank` is `null` then.
 */
export type Wallet = Schemas["Wallet"];
/**
 * Where one side's money is held.
 *
 * The API may add words to this set, so a value this version does not list is
 * still a string: when your code meets one it does not know, do not assume
 * `bank` or `wallet` is set.
 */
export type PartyKind = Schemas["PartyKind"];
/**
 * What kind of account received a transfer.
 *
 * The API may add words to this set, so a value this version does not list is
 * still a string: treat one your code does not know as not a bank account.
 */
export type ReceiverKind = Schemas["ReceiverKind"];
/**
 * How precise a slip's `transferred_at` is.
 *
 * The API may add words to this set, so a value this version does not list is
 * still a string: treat one you do not know as `MINUTE`.
 */
export type TimePrecision = Schemas["TimePrecision"];
/** Sender of a transfer. */
export type Party = Schemas["Party"];
/** Receiver of a transfer. */
export type Receiver = Schemas["Receiver"];
/** Filters for `slips.list()`. */
export type SlipListParams = QueryOf<"listSlipChecks">;
/** Filters and bucket size for `slips.counts()`. */
export type SlipCountsParams = QueryOf<"countSlipChecks">;
/** Lookup counts per time bucket. */
export type SlipCounts = Schemas["SlipCounts"];
/** Body of `slips.exports.create()`. */
export type SlipExportRequest = Schemas["ExportRequest"];
/** A CSV export of lookups. */
export type SlipExport = Schemas["SlipExport"];
/** A column that can appear in a CSV export. */
export type ExportColumn = Schemas["ExportColumn"];

// Banks

/** A bank Checkslip can look up transfers with. */
export type SupportedBank = Schemas["SupportedBank"];
/** A wallet Checkslip can look up transfers with. */
export type SupportedWallet = Schemas["SupportedWallet"];
/** Response of `banks.list()`, which also carries the supported wallets. */
export type SupportedBankList = Schemas["SupportedBankList"];

// Billing

/** Current credit balance. */
export type Balance = Schemas["Balance"];
/** Billing details printed on receipts. */
export type BillingInfo = Schemas["BillingInfo"];
/** One credit ledger entry. */
export type CreditEntry = Schemas["CreditEntry"];
/**
 * Why the credit balance changed.
 *
 * The API can add a reason later, and an unknown one reaches you as the raw
 * string, so an exhaustive match needs a catch-all.
 */
export type CreditReason = Schemas["CreditReason"];
/**
 * Why a lookup used no credit.
 *
 * `OTHER` means it was not charged and no reason was given. A customer
 * receives NOT_FOUND, DUPLICATE, UNAVAILABLE, INVALID_QR, INVALID_FILE,
 * QR_TAMPERED, TOO_OLD, SYSTEM_ERROR or OTHER. Any other value of this type
 * is never sent to you, so an exhaustive match needs a catch-all.
 */
export type FreeReason = Schemas["FreeReason"];
/**
 * A reason a customer can filter by.
 *
 * These are the nine reasons the API accepts in a `free_reason` filter, which
 * are the ones a customer can receive. `FreeReason`, the type the API sends
 * back, stays wider: it has to carry a value this version does not know.
 *
 * The `free_reason` filter on `slips.counts()` is not narrowed, because counts
 * ignore it: the API answers which filters it applied in
 * `SlipCounts.filters_applied` and lists the rest in `filters_ignored`, where
 * `free_reason` appears. Leave that one alone rather than making the two look
 * alike.
 */
export type CustomerFreeReason = Schemas["CustomerFreeReason"];
/** Filters for `billing.ledger.list()`. */
export type LedgerListParams = QueryOf<"listLedger">;
/** A credit package order. */
export type Order = Schemas["Order"];
/** Filters for `billing.orders.list()`. */
export type OrderListParams = QueryOf<"listOrders">;
/**
 * Credit packages on sale.
 *
 * An older response may not include `buyer_address_required`. Treat a missing
 * value as `false`.
 */
export type PackageList = Schemas["PackageList"];
/** One credit package. */
export type Package = Schemas["Package"];
/** A receipt for a paid order. */
export type Receipt = Schemas["Receipt"];
/** Parameters for `billing.receipts.list()`. */
export type ReceiptListParams = QueryOf<"listReceipts">;

// Usage

/** Usage counts per day or month. */
export type UsageReport = Schemas["Usage"];
/** Parameters for `usage.get()`. */
export type UsageParams = QueryOf<"getUsage">;
/**
 * Counts of lookups by how they were charged.
 *
 * `free_other` counts lookups that were not charged with no reason given.
 * `free_no_credit` and `free_hold_expired` are gone. Both had been returning 0
 * on every account, and those lookups count in `free_other`.
 */
export type UsageCounts = Schemas["UsageCounts"];

// Webhooks

/** A webhook event type. */
export type EventType = Schemas["EventType"];
/** Description of one event type. */
export type EventTypeInfo = Schemas["EventTypeInfo"];
/**
 * A registered webhook endpoint.
 *
 * `disabled_reason` is null while the endpoint is on.
 */
export type WebhookEndpoint = Schemas["Endpoint"];
/**
 * Why a webhook endpoint is off.
 *
 * MANUAL means you turned it off, GONE that your system answered 410, and
 * FAILING that every send failed for 5 days in a row. STAFF means the
 * Checkslip team turned it off, and you cannot turn it back on yourself, so
 * open a case in the web app. The API can add a reason later, and an unknown
 * one reaches you as the raw string, so an exhaustive match needs a catch-all.
 */
export type WebhookEndpointDisabledReason = Schemas["EndpointDisabledReason"];
/** A newly created endpoint, including its signing secret (shown only once). */
export type WebhookEndpointWithSecret = Schemas["EndpointWithSecret"];
/** Body of `webhooks.endpoints.create()`. */
export type WebhookEndpointCreateParams = Schemas["EndpointCreate"];
/** Body of `webhooks.endpoints.update()`. Send only the fields you want to change. */
export type WebhookEndpointUpdateParams = Schemas["EndpointUpdate"];
/** Parameters for `webhooks.endpoints.list()`. */
export type WebhookEndpointListParams = QueryOf<"listEndpoints">;
/** Response of `webhooks.endpoints.rotateSecret()`. */
export type SecretRotation = Schemas["SecretRotation"];
/** Body of `webhooks.endpoints.recover()`. */
export type RecoverParams = Schemas["RecoverRequest"];
/** Response of `webhooks.endpoints.recover()`. */
export type RecoverResult = Schemas["RecoverResult"];
/** One message queued for one endpoint. */
export type WebhookDelivery = Schemas["Delivery"];
/** A delivery with its payload and every attempt. */
export type WebhookDeliveryDetail = Schemas["DeliveryDetail"];
/** One attempt to send a delivery. */
export type WebhookDeliveryAttempt = Schemas["DeliveryAttempt"];
/** Filters for `webhooks.deliveries.list()`. */
export type WebhookDeliveryListParams = QueryOf<"listDeliveries">;
/** Data of a `slip.checked` message. */
export type SlipCheckedData = Schemas["SlipCheckedData"];
/** The `slip.checked` message sent when a lookup finishes. */
export interface SlipCheckedEvent {
  type: "slip.checked";
  /** When Checkslip created the message. */
  timestamp: string;
  data: SlipCheckedData;
}
/** The `webhook.test` message sent by `webhooks.endpoints.sendTest()`. */
export interface WebhookTestEvent {
  type: "webhook.test";
  /** When Checkslip created the message. */
  timestamp: string;
  data: { endpoint_id: Schemas["EndpointId"] };
}
/** Any message Checkslip sends to a webhook endpoint. */
export type WebhookEvent = SlipCheckedEvent | WebhookTestEvent;

// Audit

/** One audit event. */
export type AuditEvent = Schemas["AuditEventRecord"];
/** Filters for `audit.events.list()`. */
export type AuditEventListParams = QueryOf<"listAuditEvents">;
/** One recorded API request. */
export type ApiRequestRecord = Schemas["ApiRequestRecord"];
/** Filters for `audit.requests.list()`. */
export type ApiRequestListParams = QueryOf<"listApiRequests">;
/** An evidence export of audit records. */
export type EvidenceExport = Schemas["EvidenceExport"];
/** Body of `audit.exports.create()`. */
export type EvidenceExportCreateParams = Schemas["CreateExportRequest"];
/** Parameters for `audit.exports.list()`. */
export type EvidenceExportListParams = QueryOf<"listEvidenceExports">;

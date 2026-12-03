import type { Problem, UnavailableReason } from "../types.js";

/** Options shared by every {@link CheckslipError}. */
export interface CheckslipErrorOptions {
  /** HTTP status of the response, when there was one. */
  status?: number | undefined;
  /** The `code` field of the problem body, for example `NO_CREDIT`. */
  code?: string | undefined;
  /** Value of the `X-Request-Id` response header. Quote it when you contact support. */
  requestId?: string | undefined;
  /** The parsed RFC 9457 problem body, when the response had one. */
  problem?: Problem | undefined;
  /** Response headers, when there was a response. */
  headers?: Headers | undefined;
  /** The underlying error, for network failures. */
  cause?: unknown;
  /** True when the request was cut off by `timeoutMs` rather than failing outright. */
  timeout?: boolean | undefined;
}

/**
 * Base class for every error the SDK throws.
 *
 * API errors carry the HTTP `status`, the problem `code` and the `requestId`.
 * Network errors and webhook errors leave `status` undefined.
 *
 * @example
 * ```ts
 * try {
 *   await checkslip.slips.lookup({ qr });
 * } catch (err) {
 *   if (err instanceof CheckslipError) console.log(err.status, err.code, err.requestId);
 * }
 * ```
 */
export class CheckslipError extends Error {
  /** HTTP status of the response, or `undefined` if no response arrived. */
  readonly status: number | undefined;
  /** Machine-readable error code from the problem body, such as `RATE_LIMITED`. */
  readonly code: string | undefined;
  /** Value of the `X-Request-Id` response header. */
  readonly requestId: string | undefined;
  /** The full problem body as returned by the API. */
  readonly problem: Problem | undefined;
  /** Response headers, when there was a response. */
  readonly headers: Headers | undefined;

  constructor(message: string, options: CheckslipErrorOptions = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = new.target.name;
    this.status = options.status;
    this.code = options.code;
    this.requestId = options.requestId;
    this.problem = options.problem;
    this.headers = options.headers;
  }
}

/** 400: the request was malformed, for example a bad query value or Idempotency-Key. */
export class BadRequestError extends CheckslipError {}

/** 401: the API key is missing, wrong, or revoked. */
export class AuthenticationError extends CheckslipError {}

/** 402: the account has no usable credit (`NO_CREDIT` or `CREDIT_EXPIRED`). */
export class InsufficientCreditError extends CheckslipError {}

/** 403: the API key does not have the permission this call needs. */
export class PermissionDeniedError extends CheckslipError {}

/** 404: the resource does not exist or belongs to another account. */
export class NotFoundError extends CheckslipError {}

/** 409: the request conflicts with current state, for example `IDEMPOTENCY_IN_FLIGHT`. */
export class ConflictError extends CheckslipError {}

/** 422: the request was understood but cannot be processed, for example `INVALID_QR`. */
export class UnprocessableEntityError extends CheckslipError {}

/** 429: too many requests. Wait `retryAfter` seconds before trying again. */
export class RateLimitError extends CheckslipError {
  /** Seconds to wait, from the `Retry-After` header. `undefined` if the header was absent. */
  readonly retryAfter: number | undefined;

  constructor(message: string, options: CheckslipErrorOptions & { retryAfter?: number | undefined }) {
    super(message, options);
    this.retryAfter = options.retryAfter;
  }
}

/** 410: the resource existed but is gone for good, for example an expired export. */
export class GoneError extends CheckslipError {}

/** 5xx other than 503: the API or a bank behind it failed. Safe to retry with the same Idempotency-Key. */
export class ServerError extends CheckslipError {}

/**
 * 503: the API is up but temporarily cannot serve the request. Retry after a
 * pause.
 *
 * When the source does not settle a lookup, it arrives here with code
 * `UNAVAILABLE`, and uses no credit. {@link ServiceUnavailableError.reason}
 * says why, and {@link ServiceUnavailableError.retryAfter} how long the API
 * asked us to wait.
 */
export class ServiceUnavailableError extends CheckslipError {
  /**
   * Why a lookup has not settled whether a matching transfer exists; sent
   * with `UNAVAILABLE` only. `NOT_SEEN` means that,
   * for a bank slip, the bank does not show this transfer at the time of the
   * lookup. `SOURCE_DOWN` means no
   * usable answer from the source. `undefined` when the API sent no
   * reason, which is what an `UNAVAILABLE` from a failure of ours looks like;
   * handle that, and a value you do not know, like `SOURCE_DOWN`.
   */
  readonly reason: UnavailableReason | (string & {}) | undefined;
  /** Seconds to wait, from the `Retry-After` header. It differs by reason: 60 for `NOT_SEEN`, 30 for `SOURCE_DOWN`. */
  readonly retryAfter: number | undefined;

  constructor(
    message: string,
    options: CheckslipErrorOptions & {
      reason?: string | undefined;
      retryAfter?: number | undefined;
    } = {},
  ) {
    super(message, options);
    this.reason = options.reason;
    this.retryAfter = options.retryAfter;
  }
}

/**
 * The request never got a response: DNS, TLS, connection reset, and similar.
 *
 * A request cut off by `timeoutMs` is also a `ConnectionError`, with
 * {@link ConnectionError.timeout} set to `true`.
 */
export class ConnectionError extends CheckslipError {
  /** True when `timeoutMs` elapsed, rather than the connection failing outright. */
  readonly timeout: boolean;

  constructor(message: string, options: CheckslipErrorOptions = {}) {
    super(message, options);
    this.timeout = options.timeout === true;
  }
}

/**
 * The response did not match anything the SDK knows how to handle: a status it
 * has no class for, or a body that is not the problem shape the API documents.
 */
export class UnexpectedResponseError extends CheckslipError {}

/** A webhook payload failed signature or timestamp checks. Reject the request. */
export class WebhookVerificationError extends CheckslipError {}

/** @internal Picks the error class for an HTTP status. */
export function errorClassForStatus(status: number): typeof CheckslipError {
  switch (status) {
    case 400:
      return BadRequestError;
    case 401:
      return AuthenticationError;
    case 402:
      return InsufficientCreditError;
    case 403:
      return PermissionDeniedError;
    case 404:
      return NotFoundError;
    case 409:
      return ConflictError;
    case 422:
      return UnprocessableEntityError;
    case 410:
      return GoneError;
    case 429:
      return RateLimitError;
    case 503:
      return ServiceUnavailableError;
    default:
      return status >= 500 ? ServerError : UnexpectedResponseError;
  }
}

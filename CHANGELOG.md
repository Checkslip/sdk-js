# Changelog

All notable changes to this package are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow
[Semantic Versioning](https://semver.org/). Until 1.0.0, a minor version may
include breaking changes; they are listed under "Changed".

## [0.15.0](https://github.com/Checkslip/sdk-js/compare/v0.14.2...v0.15.0) (2026-12-28)


### ⚠ BREAKING CHANGES

* PackageList.buyer_address_required joined `required`. Reading it is unaffected. Building a PackageList by hand, as a test fixture does, now fails with TS2741 until the new property is supplied.

### Features

* a credit entry's reason can say EXPIRY_EXTENDED, when our team moves the expiry of credits to a later date ([ee9ac6b](https://github.com/Checkslip/sdk-js/commit/ee9ac6bc24c4412e8e064c97878834de71cbafd6))
* PackageList.buyer_address_required says whether individuals, not only companies, must give an address in the receipt details before a purchase ([20cf7dc](https://github.com/Checkslip/sdk-js/commit/20cf7dc82e5e27191ec95ca6e38f65454eeced2a))


### Bug Fixes

* the quick start prints account_masked and handles names and numbers that are null ([5179997](https://github.com/Checkslip/sdk-js/commit/5179997d6d1c6e37f803d265aea2c9e615a1aa95))

## [0.14.2](https://github.com/Checkslip/sdk-js/compare/v0.14.1...v0.14.2) (2026-12-22)


### Bug Fixes

* publish the English README as the npm package page ([2f77b84](https://github.com/Checkslip/sdk-js/commit/2f77b84d0af09f549cb2f19bcb4da0e32c476aec))
* the document's words for the absent slip field and the wallets list ([a80c68e](https://github.com/Checkslip/sdk-js/commit/a80c68eadd95a14e68bb469ae563d1a172865308))
* the Thai keyword anchor line on the npm package page ([f726b8e](https://github.com/Checkslip/sdk-js/commit/f726b8e6f6bdb395a906334e03dba07d50b72fda))
* **verify:** what INVALID_QR means, and when another photo helps ([64ceb8a](https://github.com/Checkslip/sdk-js/commit/64ceb8aa37b2fd2b10cf735a75c7c7b344924270))

## [0.14.1](https://github.com/Checkslip/sdk-js/compare/v0.14.0...v0.14.1) (2026-12-20)


### Bug Fixes

* **billing:** the document's words for every usage and totals field ([395764a](https://github.com/Checkslip/sdk-js/commit/395764a5e8f0580d150ea71cc75a9f31a3cc7d68))

## [0.14.0](https://github.com/Checkslip/sdk-js/compare/v0.13.2...v0.14.0) (2026-12-19)


### ⚠ BREAKING CHANGES

* billing.Problem.code no longer lists CHARGE_NOT_FOUND, CREDIT_UNAVAILABLE, DEADLINE_PASSED or HOLD_NOT_ACTIVE. No route a customer calls returns them; they answer calls between our own services, which is why the public document stopped listing them. Only code that names components["schemas"]["billing.Problem"]["code"] and assigns one of the four stops compiling: TS2820. The exported Problem.code is string and is unaffected.

### Bug Fixes

* billing.Problem.code drops four internal-only codes ([320c028](https://github.com/Checkslip/sdk-js/commit/320c0287d6ec589a9662154babf3446bf8b1fea8))

## [0.13.2](https://github.com/Checkslip/sdk-js/compare/v0.13.1...v0.13.2) (2026-12-19)


### Bug Fixes

* **audit:** the document's words for every evidence export field ([2e8e5c8](https://github.com/Checkslip/sdk-js/commit/2e8e5c8ed88bc4fe379f897af6174ce8cb970c08))

## [0.13.1](https://github.com/Checkslip/sdk-js/compare/v0.13.0...v0.13.1) (2026-12-19)


### Bug Fixes

* **audit:** regenerate from the document's export request words ([e70571c](https://github.com/Checkslip/sdk-js/commit/e70571c7b977a5e08f1d4b97518adb560b2fcde7))

## [0.13.0](https://github.com/Checkslip/sdk-js/compare/v0.12.1...v0.13.0) (2026-12-19)


### ⚠ BREAKING CHANGES

* **billing:** Order["discount"].percent is now optional, so reading it as a plain number no longer compiles (TS2322 on assignment, TS18048 in arithmetic). A discount code of a fixed amount sends no percent at all.

### Bug Fixes

* **billing:** a fixed-amount discount code sends no percent ([059171e](https://github.com/Checkslip/sdk-js/commit/059171ee61b6d4a066d9b2603425d0261f3f2b4c))
* **billing:** rebuild the vendored document with the repo's own script ([8317f75](https://github.com/Checkslip/sdk-js/commit/8317f7545f6feb5b4ed7aed81a4560eb4c1ce918))

## [0.12.1](https://github.com/Checkslip/sdk-js/compare/v0.12.0...v0.12.1) (2026-12-19)


### Bug Fixes

* say that a credit refusal is not kept for the idempotency key ([4a50387](https://github.com/Checkslip/sdk-js/commit/4a50387733dc9bb5895edfe5f369baa43a5c826f))

## [0.12.0](https://github.com/Checkslip/sdk-js/compare/v0.11.0...v0.12.0) (2026-12-06)


### Features

* refresh the vendored spec to contract 0.85.0 ([4b4108a](https://github.com/Checkslip/sdk-js/commit/4b4108abe3c858a4067cff60b2a476cd80fa483d))

## [0.11.0](https://github.com/Checkslip/sdk-js/compare/v0.10.0...v0.11.0) (2026-12-03)


### Features

* read the supported wallets from the banks list ([d28b75a](https://github.com/Checkslip/sdk-js/commit/d28b75a9032f5f487cd41be6633f477d17be222e))


### Bug Fixes

* say what account and account_masked each return ([68faa47](https://github.com/Checkslip/sdk-js/commit/68faa470ec7579b59135daccfe192a288452776e))


### Documentation

* when `kind` is `WALLET`, `account_masked` is the wallet's phone number with digits hidden, for example 087-xxx-7711, not an account number, so do not label it to your users as one

## [0.10.0](https://github.com/Checkslip/sdk-js/compare/v0.9.0...v0.10.0) (2026-12-03)


### ⚠ BREAKING CHANGES

* EventTypeInfo.description_en is required, so code that builds an EventTypeInfo value by hand, as a test fixture does, no longer compiles: TS2741, "Property 'description_en' is missing". Measured in a project that installed the package from npm pack, not in this repo. The counter-probe is what makes that mean something: a function that READS an EventTypeInfo, which is what the SDK's methods hand back, compiles unchanged in the same project.

### Features

* check the vendored spec against the document customers are served ([75b2543](https://github.com/Checkslip/sdk-js/commit/75b2543f983380e236ba52b3f36c92ae5eaaf817))
* refresh the vendored document for the 3 Dec contract fixes ([a0348dd](https://github.com/Checkslip/sdk-js/commit/a0348dd92dfce364e435a1143733a8b0cce37fdf))
* refresh the vendored document for the 3 Dec deploy ([da56795](https://github.com/Checkslip/sdk-js/commit/da56795989bfd141e14342ccaff62e4c7163fe88))


### Bug Fixes

* give the lookup one Thai name, and both reasons for a 503 ([c044313](https://github.com/Checkslip/sdk-js/commit/c04431300589c8d7b9d0eccecbfdcbf6a05e4d2b))
* name both reasons a lookup can answer 503 ([b168233](https://github.com/Checkslip/sdk-js/commit/b1682330c244adaaf4089e0839c927126dd2e3dc))
* narrow the first bank instead of asserting it is there ([35bf5a7](https://github.com/Checkslip/sdk-js/commit/35bf5a755bd8f0cff5d17aa60b2b84c431238007))
* use the API's own Thai word for a lookup in the Thai docs ([ab6505b](https://github.com/Checkslip/sdk-js/commit/ab6505bf0185a5a6906e15809bd2f24c26d34bef))
* say an unknown outcome is not a payment, and name the source ([399f762](https://github.com/Checkslip/sdk-js/commit/399f762e0e32dc98e0cdb2cd742a3d832d97fe88))
* say the source in the docs, and finish the 503 reason list ([c013452](https://github.com/Checkslip/sdk-js/commit/c0134525ebf6e915937be9710482d887081f457b))
* say the source in the masked-account line ([0b6710d](https://github.com/Checkslip/sdk-js/commit/0b6710db376e1544b010dc5caf2a43faa36a7974))
* say the source in the package description, and list wallet ([d07857a](https://github.com/Checkslip/sdk-js/commit/d07857a5753717e8570ef3c25f426f7d9473cd4e))
* say the source in the Thai rows the English pass missed ([abb1cb4](https://github.com/Checkslip/sdk-js/commit/abb1cb40e008f12086ad3abe5193a6af59896ef8))
* say the source wherever a wallet can answer, in both languages ([d694338](https://github.com/Checkslip/sdk-js/commit/d694338217fd37026b66327a896f64b2274777d2))
* say the source, not the bank, where a wallet can answer ([60f17d0](https://github.com/Checkslip/sdk-js/commit/60f17d0bded3fe1110bfccb448f96ff391d93a86))
* scope the NOT_SEEN wording to a bank slip ([8942bb3](https://github.com/Checkslip/sdk-js/commit/8942bb31389174c13a59f15e863d944beeb4cf51))
* send each README to the docs in its own language ([8e6e967](https://github.com/Checkslip/sdk-js/commit/8e6e967154c7c4eb5f3560a23df3d7d713bba848))

## [0.9.0](https://github.com/Checkslip/sdk-js/compare/v0.8.2...v0.9.0) (2026-12-02)


### ⚠ BREAKING CHANGES

* `Party.bank` and `SlipSummary.sender_bank` are now `Bank | null`. A transfer from a wallet has no bank, so the API sends null, and reading the bank without a null check is an error (TS18047). Check `kind` and read `wallet` when it is `WALLET`. Two more surfaces move with it: `ReceiverKind` gained `WALLET`, so an exhaustive switch that ends in a never check no longer compiles (TS2345); and `Balance.last_entry_id`, `Balance.lots` and `Balance.next_expires_at` are now required, so an object literal written by hand must carry them (TS2739).

### Features

* refresh the spec to verify 0.82.0 and regenerate ([3d1a4ac](https://github.com/Checkslip/sdk-js/commit/3d1a4ac3170e7f37906d34c7b9c8d3a29849b496))

## [0.8.2](https://github.com/Checkslip/sdk-js/compare/v0.8.1...v0.8.2) (2026-12-01)


### Miscellaneous Chores

* release 0.8.2 for the NOT_FOUND wording ([30c96cc](https://github.com/Checkslip/sdk-js/commit/30c96ccd6f1b893c8f6d10943ae76fd29b138c3f))

## [0.8.1](https://github.com/Checkslip/sdk-js/compare/v0.8.0...v0.8.1) (2026-11-20)


### Miscellaneous Chores

* release 0.8.1 for the published field words ([8032667](https://github.com/Checkslip/sdk-js/commit/8032667a80f6df7615bbfc529fca8a6c1d40f77a))

## [0.8.0](https://github.com/Checkslip/sdk-js/compare/v0.7.1...v0.8.0) (2026-11-20)


### ⚠ BREAKING CHANGES

* five properties joined `required` (Order.code, Receipt.order_code, Package.offer, Party.account_masked and Receiver.account_masked). Reading them is unaffected. Building one of those objects by hand, as a test fixture does, now fails with TS2739 until the new property is supplied.

### Features

* read the reason a lookup has no definite answer ([809417a](https://github.com/Checkslip/sdk-js/commit/809417a673db19503e763fbe3b06593a4879f693))
* `ServiceUnavailableError` now carries `reason` (`NOT_SEEN` or `SOURCE_DOWN`, an open set) and `retryAfter`, and `Problem` is one type for every route: the members only some answers carry (`reason`, `order_id`, `action`, `check`) are optional on it.
* the regenerated types also carry everything the published API document gained since 0.7.1, because that file is replaced whole: `Balance.lots` with the new `CreditLot` and `ThEn` schemas, `CreditEntry.lot_id`, the `CAMPAIGN_GRANT`, `CAMPAIGN_EXPIRE` and `CAMPAIGN_RECLAIM` credit reasons, billing's `CAMPAIGN_DAILY_LIMIT` code, `Order.code`, `Receipt.order_code`, `Package.offer`, `Party.account_masked`, `Receiver.account_masked`, and 112 field descriptions that arrive as JSDoc on the types.

## [0.7.1](https://github.com/Checkslip/sdk-js/compare/v0.7.0...v0.7.1) (2026-11-17)


### Documentation

Wording only; no code or behaviour changed in this release.

* Every sentence that says where a lookup is answered now says "the banking
  system", because that is how a transfer is read: through the banking
  system's sources, not over a direct line to the bank that sent the money.
  That bank is still named, but only as the holder of the record. Corrected in
  README and context7.json.
* The sender and receiver names and the last 4 account digits were promised
  without conditions. Those fields can be `null`, and a receiver that is not a
  bank account has no bank or account at all, so the docs now say "as far as
  the bank shows them". Code that compares a name should allow for a missing
  one.

## [0.7.0](https://github.com/Checkslip/sdk-js/compare/v0.6.1...v0.7.0) (2026-11-14)


### ⚠ BREAKING CHANGES

* two narrow surfaces can stop compiling, both measured in a consumer project installed from `npm pack` rather than argued about. Indexing the lookup's removed 202 variant, `operations["lookupSlip"]["responses"][202]`, is now TS2339, while the same index on `createSlipExport` still resolves, because the export routes do answer 202. Building a `components["schemas"]["Package"]` or `PackageList` literal by hand, as a test fixture does, is now TS2739 for the fields above. Reading those types, which is what the SDK's own methods hand back, is unaffected: the ordinary consumer surface typechecks clean.

### Features

* the types follow the deployed API again ([58396fb](https://github.com/Checkslip/sdk-js/commit/58396fbdb98d23a5f56b8b71c79d909a657ebc7c))

## [0.6.1](https://github.com/Checkslip/sdk-js/compare/v0.6.0...v0.6.1) (2026-11-14)


### Bug Fixes

* **docs:** PENDING is not returned; you get a 503 UNAVAILABLE error ([1b89173](https://github.com/Checkslip/sdk-js/commit/1b891731753c55dd982aee3c309f5286eaa99264))

## [0.6.0](https://github.com/Checkslip/sdk-js/compare/v0.5.0...v0.6.0) (2026-11-12)


### ⚠ BREAKING CHANGES

* **types:** a credit entry's reason can say ACCOUNT_RESTORED, which the API was already sending before this release, and it is now CreditReason | string instead of a closed set of named values. In 0.5.0 the field had eight values and named no others, so an exhaustive switch over those eight stops compiling unless it has a default, and a reason the API adds later now reaches you as the raw string instead of failing to type-check. CreditReason is exported from this release, so the nine named values can be imported instead of written out.

### Features

* **types:** a credit entry's reason can say a value added later ([27361ec](https://github.com/Checkslip/sdk-js/commit/27361ecd2abcc58b4f71c9790e8ca7d5d020c63a))
* **types:** a credit entry's reason can say ACCOUNT_RESTORED ([cf63dbe](https://github.com/Checkslip/sdk-js/commit/cf63dbe2b26b89dd1bbce4548d8a7183108285c0))

## [0.5.0](https://github.com/Checkslip/sdk-js/compare/v0.4.0...v0.5.0) (2026-11-11)


### ⚠ BREAKING CHANGES

* **types:** disabled_reason was generated as a closed union, so a caller had no value to write the STAFF branch with until this release. The published document now declares the field the way it declares free_reason, and the union keeps a raw-string escape, so an exhaustive switch over the old three values no longer compiles without a default.

### Features

* **types:** disabled_reason can say STAFF ([5549732](https://github.com/Checkslip/sdk-js/commit/5549732092e0de3e3f9d5e38eb3da1d76198e350))

## [0.4.0](https://github.com/Checkslip/sdk-js/compare/v0.3.1...v0.4.0) (2026-11-10)


### ⚠ BREAKING CHANGES

* The free_reason filter on slips.list() and slips.exports.create() takes only the nine reasons a customer can receive, typed as CustomerFreeReason. PENDING, NO_CREDIT and HOLD_EXPIRED are not among them, so TypeScript code that passes one of those, or a plain string, no longer type-checks. In plain JavaScript nothing stops the call, and the API accepts only the nine. The reason a lookup reports back is unchanged: still FreeReason, including a value this version does not know. Counts still take the filter and still ignore it, so nothing changes there.
* UsageCounts no longer has free_no_credit or free_hold_expired. Both had been returning 0 on every account before this release, and the API has now removed them from UsageCounts. TypeScript code that reads either one no longer type-checks. In plain JavaScript the read returns undefined with no error, so delete those reads before you upgrade. A lookup that was not charged, with no reason given, counts in free_other.

### Features

* the free_reason filter takes the reasons a customer receives ([52fa306](https://github.com/Checkslip/sdk-js/commit/52fa306d7bd41c1fe04815f4faf56b181dbb0983))
* usage counts no longer have free_no_credit or free_hold_expired ([4fe1806](https://github.com/Checkslip/sdk-js/commit/4fe1806b02aa2207a62926e5b1f737b399e6d538))

## [0.3.1](https://github.com/Checkslip/sdk-js/compare/v0.3.0...v0.3.1) (2026-11-10)


### Bug Fixes

* **docs:** say what an exhaustive match really needs ([b3a55a7](https://github.com/Checkslip/sdk-js/commit/b3a55a7b9650d1f0147ae42d1d6690ce9d74ed3a))

## [0.3.0](https://github.com/Checkslip/sdk-js/compare/v0.2.1...v0.3.0) (2026-11-09)


### ⚠ BREAKING CHANGES

* **audit:** the four request filters are typed as arrays instead of single values. A call that passed one value now passes an array of one.

### Features

* **audit:** take several values per request filter ([d5bebb3](https://github.com/Checkslip/sdk-js/commit/d5bebb3c292697fd31f07149605e5ff333ab4af5))

## [0.2.1](https://github.com/Checkslip/sdk-js/compare/v0.2.0...v0.2.1) (2026-11-09)


### Bug Fixes

* **types:** take free_other and OTHER from the published document ([1a49ec3](https://github.com/Checkslip/sdk-js/commit/1a49ec3926d7ec560f88af5767a859d285d7c286))

## [0.2.0](https://github.com/Checkslip/sdk-js/compare/v0.1.1...v0.2.0) (2026-11-09)


### ⚠ BREAKING CHANGES

* **usage:** free_no_credit and free_hold_expired are deprecated and will disappear. The API no longer counts either reason, so both are always 0 and both fields will be removed from the response. They are optional from this version, so code that reads them has to handle them being absent. The counts they used to carry are in free_other.

### Features

* **usage:** add free_other and retire two free counts ([c492ef4](https://github.com/Checkslip/sdk-js/commit/c492ef4f018c335c8c8c806a8d43b02cd88659a0))


### Bug Fixes

* **ci:** publish through the release workflow, never directly ([e920310](https://github.com/Checkslip/sdk-js/commit/e920310b2f4d67a26f220017937bdeb8d7d8c972))
* **ci:** stop the publish job waiting for itself ([d54996f](https://github.com/Checkslip/sdk-js/commit/d54996f2c0cb5107e0e1709db215626a95a31540))

## [0.1.1](https://github.com/Checkslip/sdk-js/compare/v0.1.0...v0.1.1) (2026-11-09)


### Bug Fixes

* **ci:** bump the version constant and stop CI cancelling itself ([503c8ce](https://github.com/Checkslip/sdk-js/commit/503c8ce78477d837d35a958155e60977ed9e6b22))
* **ci:** call publish from the release job ([7c6817e](https://github.com/Checkslip/sdk-js/commit/7c6817e10f5caa34040be75bc4adee54dd51acda))
* **ci:** check the release pull request before it is merged ([29f45e6](https://github.com/Checkslip/sdk-js/commit/29f45e6bb46bafc7d3adf3834d74be9ed8f64135))

## 0.1.0 (2026-11-09)


### ⚠ BREAKING CHANGES

* **audit:** drop checkpoints, chain checks and signing keys
* **api:** nest resources to match the shared surface

### Features

* add the Checkslip API client with generated types ([41a173c](https://github.com/Checkslip/sdk-js/commit/41a173c83557f5dc95c7b6dfdfc4fac4c2812bbb))
* **audit:** drop checkpoints, chain checks and signing keys ([a0b824c](https://github.com/Checkslip/sdk-js/commit/a0b824cd2a3b78c72b7d9dd4bdfc998809f0da87))


### Bug Fixes

* **ci:** let release-please cut 0.1.0 as the first release ([0abe561](https://github.com/Checkslip/sdk-js/commit/0abe5615b9e338d77ee466ab722c8d10947587ff))
* **ci:** pin a release-please action that exists ([2a4bd13](https://github.com/Checkslip/sdk-js/commit/2a4bd1371228a15d5c41117ed3e02a93b71db261))
* **client:** accept any fetch-shaped function ([f484c5e](https://github.com/Checkslip/sdk-js/commit/f484c5e186a102a1d17ccc6817f48d86735391d7))
* **slips:** hide fields being withdrawn from the API ([ea12345](https://github.com/Checkslip/sdk-js/commit/ea123456de1a22b245b745c52cf96d7c342d09e6))


### Miscellaneous Chores

* cut the first release as 0.1.0 ([822dfd8](https://github.com/Checkslip/sdk-js/commit/822dfd88766b1ca832da3027b228d6956c87f36a))


### Code Refactoring

* **api:** nest resources to match the shared surface ([ebfa3b4](https://github.com/Checkslip/sdk-js/commit/ebfa3b45ec297e0a7583fcf3a9e906a2ade5852b))

## [0.1.0] - Unreleased

### Added

- `Checkslip` client with `apiKey`, `baseUrl`, `timeoutMs`, `maxRetries`, `fetch` and `defaultHeaders` options.
- `slips.lookup()` by QR text or by image (multipart), with an automatic Idempotency-Key.
- `slips.list()`, `slips.get()`, `slips.counts()` and `slips.exports.*`.
- `billing.balance()`, `billing.getInfo()`, `billing.updateInfo()`, `billing.packages()`, `billing.ledger.list()`, `billing.orders.*` and `billing.receipts.*`.
- `usage.get()` and `banks.list()`.
- `webhooks.endpoints.*`, `webhooks.deliveries.*` and `webhooks.eventTypes()`.
- `audit.events.*`, `audit.requests.*`, `audit.checkpoints.*`, `audit.chain.check()`, `audit.exports.*` and `audit.signingKeys()`.
- `verifyWebhook()` and `signWebhook()` for Standard Webhooks signatures, with support for two secrets during a rotation.
- Error classes per HTTP status, each with `status`, `code`, `requestId` and the problem body.
- Retries with exponential backoff and jitter for 429, `IDEMPOTENCY_IN_FLIGHT`, and 5xx or network errors on requests that are safe to repeat.
- Cursor pagination with `for await` over every item, or page by page.
- Types generated from the Checkslip OpenAPI document.

[0.1.0]: https://github.com/Checkslip/sdk-js/releases/tag/v0.1.0

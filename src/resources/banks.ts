import type { RequestOptions } from "../core/http.js";
import type { SupportedBank, SupportedBankList, SupportedWallet } from "../types.js";
import { APIResource } from "./resource.js";

/** Banks Checkslip can look up transfers with. */
export class Banks extends APIResource {
  /**
   * Lists supported banks with how many days back each one can look.
   *
   * The API wraps the list in an object that also carries the wallets we can
   * look up. `list()` hands back the banks only; read the wallets with
   * `wallets()`.
   */
  async list(options?: RequestOptions): Promise<SupportedBank[]> {
    const body = await this.http.request<SupportedBankList>({
      method: "GET",
      path: "/api/banks",
      operationId: "listSupportedBanks",
      options,
    });
    return body.items;
  }

  /**
   * The wallets whose transfers we can look up, listed apart from the banks.
   *
   * For a wallet, only a transfer from one wallet to another is looked up; a
   * wallet slip of any other kind answers `INVALID_QR`.
   *
   * An empty list means no wallet can be looked up.
   */
  async wallets(options?: RequestOptions): Promise<SupportedWallet[]> {
    const body = await this.http.request<SupportedBankList>({
      method: "GET",
      path: "/api/banks",
      operationId: "listSupportedBanks",
      options,
    });
    // The field is optional in the document, and a missing one becomes an
    // empty list on purpose rather than an error: this SDK ships only after
    // the deploy that added the field, so to a customer "absent" and "none"
    // are the same answer. If the field ever becomes conditional — per
    // package, say — then "An empty list means no wallet can be looked up"
    // above stops being true and has to change with it.
    return body.wallets ?? [];
  }
}

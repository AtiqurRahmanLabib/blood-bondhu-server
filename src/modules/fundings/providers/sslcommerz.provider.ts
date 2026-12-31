import { env } from "../../../config/env.js";
import { AppError } from "../../../shared/errors/AppError.js";
import type {
  PaymentCheckoutRequest,
  PaymentCheckoutResponse,
  PaymentGatewayProvider,
} from "../fundings.types.js";

interface SSLCommerzInitResponse {
  status?: string;
  failedreason?: string;
  GatewayPageURL?: string;
  sessionkey?: string;
}

export interface SSLCommerzValidationResult {
  status: string;
  tran_id: string;
  val_id: string;
  amount: string;
  currency: string;
  card_type?: string;
  card_brand?: string;
}

function getBaseHost(): string {
  return env.SSLCOMMERZ_IS_LIVE
    ? "https://securepay.sslcommerz.com"
    : "https://sandbox.sslcommerz.com";
}

export function isSSLCommerzConfigured(): boolean {
  return Boolean(env.SSLCOMMERZ_STORE_ID && env.SSLCOMMERZ_STORE_PASS);
}

export class SSLCommerzProvider implements PaymentGatewayProvider {
  public readonly provider = "sslcommerz" as const;

  public async initiateCheckout(
    input: PaymentCheckoutRequest
  ): Promise<PaymentCheckoutResponse> {
    if (!env.SSLCOMMERZ_STORE_ID || !env.SSLCOMMERZ_STORE_PASS) {
      throw new AppError(
        501,
        "PAYMENT_PROVIDER_NOT_CONFIGURED",
        "SSLCommerz sandbox credentials are not configured on the server."
      );
    }

    const serverBaseUrl = (
      env.BETTER_AUTH_URL ?? `http://localhost:${env.PORT}`
    ).replace(/\/+$/, "");

    const body = new URLSearchParams({
      store_id: env.SSLCOMMERZ_STORE_ID,
      store_passwd: env.SSLCOMMERZ_STORE_PASS,
      total_amount: input.amount.toFixed(2),
      currency: input.currency,
      tran_id: input.transactionId,
      success_url: `${serverBaseUrl}/api/v1/fundings/sslcommerz/success`,
      fail_url: `${serverBaseUrl}/api/v1/fundings/sslcommerz/fail`,
      cancel_url: `${serverBaseUrl}/api/v1/fundings/sslcommerz/cancel`,
      ipn_url: `${serverBaseUrl}/api/v1/fundings/sslcommerz/ipn`,
      shipping_method: "NO",
      product_name: "Blood-Bondhu Organization Funding",
      product_category: "Donation",
      product_profile: "non-physical-goods",
      cus_name: input.customerName,
      cus_email: input.customerEmail,
      cus_add1: "Bangladesh",
      cus_city: "Dhaka",
      cus_country: "Bangladesh",
      cus_phone: "01700000000",
    });

    let response: Response;
    try {
      response = await fetch(`${getBaseHost()}/gwprocess/v4/api.php`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new AppError(
        502,
        "PAYMENT_GATEWAY_ERROR",
        "Failed to reach SSLCommerz gateway."
      );
    }

    const data = (await response
      .json()
      .catch(() => null)) as SSLCommerzInitResponse | null;

    if (
      !response.ok ||
      data?.status !== "SUCCESS" ||
      !data.GatewayPageURL ||
      !data.sessionkey
    ) {
      throw new AppError(
        502,
        "PAYMENT_GATEWAY_ERROR",
        data?.failedreason ?? "SSLCommerz failed to initialize payment session."
      );
    }

    return {
      gatewayUrl: data.GatewayPageURL,
      gatewaySessionId: data.sessionkey,
    };
  }

  /**
   * Verifies a transaction server-to-server using SSLCommerz's official Order Validation API.
   */
  public async validateTransaction(
    valId: string
  ): Promise<SSLCommerzValidationResult> {
    if (!env.SSLCOMMERZ_STORE_ID || !env.SSLCOMMERZ_STORE_PASS) {
      throw new AppError(
        501,
        "PAYMENT_PROVIDER_NOT_CONFIGURED",
        "SSLCommerz sandbox credentials are not configured on the server."
      );
    }

    const params = new URLSearchParams({
      val_id: valId,
      store_id: env.SSLCOMMERZ_STORE_ID,
      store_passwd: env.SSLCOMMERZ_STORE_PASS,
      format: "json",
    });

    let response: Response;
    try {
      response = await fetch(
        `${getBaseHost()}/validator/api/validationserverAPI.php?${params.toString()}`,
        {
          method: "GET",
          signal: AbortSignal.timeout(15000),
        }
      );
    } catch {
      throw new AppError(
        502,
        "PAYMENT_VALIDATION_ERROR",
        "Failed to reach SSLCommerz validation API."
      );
    }

    const data = (await response
      .json()
      .catch(() => null)) as SSLCommerzValidationResult | null;

    if (!response.ok || !data?.status || !data.tran_id) {
      throw new AppError(
        400,
        "INVALID_PAYMENT_VALIDATION",
        "SSLCommerz could not validate this transaction."
      );
    }

    return data;
  }
}

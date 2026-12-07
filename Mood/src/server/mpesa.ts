export interface MpesaConfig {
  env: 'sandbox' | 'production';
  consumerKey: string;
  consumerSecret: string;
  shortcode: string;
  passkey: string;
  callbackUrl: string;
}

export function getMpesaConfig(): MpesaConfig | null {
  const consumerKey = process.env.MPESA_CONSUMER_KEY?.trim() || '';
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET?.trim() || '';
  const shortcode = process.env.MPESA_SHORTCODE?.trim() || '';
  const passkey = process.env.MPESA_PASSKEY?.trim() || '';
  const callbackUrl =
    process.env.MPESA_CALLBACK_URL?.trim() ||
    (process.env.APP_URL ? `${process.env.APP_URL.replace(/\/$/, '')}/api/payments/mpesa/callback` : '');

  if (!consumerKey || !consumerSecret || !shortcode || !passkey || !callbackUrl) {
    return null;
  }

  return {
    env: process.env.MPESA_ENV === 'production' ? 'production' : 'sandbox',
    consumerKey,
    consumerSecret,
    shortcode,
    passkey,
    callbackUrl,
  };
}

export function isMpesaConfigured(): boolean {
  return getMpesaConfig() !== null;
}

export function normalizeKenyanPhone(raw: string): string | null {
  const digits = raw.replace(/[\s\-()+]/g, '');
  if (/^254(7|1)\d{8}$/.test(digits)) return digits;
  if (/^0(7|1)\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^(7|1)\d{8}$/.test(digits)) return `254${digits}`;
  return null;
}

function getDarajaTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    String(date.getUTCFullYear()) +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    pad(date.getUTCHours() + 3 > 23 ? 23 : date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds())
  );
}

export interface StkPushResult {
  ok: boolean;
  configured: boolean;
  checkoutRequestId?: string;
  merchantRequestId?: string;
  customerMessage?: string;
  error?: string;
}

export async function initiateMpesaStkPush(params: {
  phoneNumber: string;
  amountKes: number;
  accountReference: string;
  transactionDesc: string;
}): Promise<StkPushResult> {
  const cfg = getMpesaConfig();
  if (!cfg) {
    return {
      ok: false,
      configured: false,
      error:
        'M-Pesa Daraja STK Push is not configured on this server yet. Set MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_SHORTCODE, MPESA_PASSKEY, and MPESA_CALLBACK_URL to accept live mobile money payments.',
    };
  }

  const normalizedPhone = normalizeKenyanPhone(params.phoneNumber);
  if (!normalizedPhone) {
    return {
      ok: false,
      configured: true,
      error: 'Enter a valid Kenyan Safaricom phone number (e.g., 0712345678 or 254712345678).',
    };
  }

  const baseUrl =
    cfg.env === 'production'
      ? 'https://api.safaricom.co.ke'
      : 'https://sandbox.safaricom.co.ke';

  try {
    const basicAuth = Buffer.from(`${cfg.consumerKey}:${cfg.consumerSecret}`).toString('base64');
    const tokenRes = await fetch(
      `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
      {
        headers: { Authorization: `Basic ${basicAuth}` },
      }
    );

    if (!tokenRes.ok) {
      return {
        ok: false,
        configured: true,
        error: `M-Pesa OAuth token request failed (${tokenRes.status}).`,
      };
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return {
        ok: false,
        configured: true,
        error: 'M-Pesa OAuth response did not include an access token.',
      };
    }

    const timestamp = getDarajaTimestamp();
    const password = Buffer.from(`${cfg.shortcode}${cfg.passkey}${timestamp}`).toString('base64');

    const stkRes = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokenJson.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        BusinessShortCode: cfg.shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: Math.max(1, Math.round(params.amountKes)),
        PartyA: normalizedPhone,
        PartyB: cfg.shortcode,
        PhoneNumber: normalizedPhone,
        CallBackURL: cfg.callbackUrl,
        AccountReference: params.accountReference.slice(0, 12),
        TransactionDesc: params.transactionDesc.slice(0, 13),
      }),
    });

    const stkData = (await stkRes.json()) as {
      ResponseCode?: string;
      CheckoutRequestID?: string;
      MerchantRequestID?: string;
      CustomerMessage?: string;
      errorMessage?: string;
    };

    if (!stkRes.ok || stkData.ResponseCode !== '0') {
      return {
        ok: false,
        configured: true,
        error: stkData.errorMessage || stkData.CustomerMessage || 'M-Pesa STK Push request rejected.',
      };
    }

    return {
      ok: true,
      configured: true,
      checkoutRequestId: stkData.CheckoutRequestID,
      merchantRequestId: stkData.MerchantRequestID,
      customerMessage:
        stkData.CustomerMessage || 'Check your phone and enter your M-Pesa PIN to complete payment.',
    };
  } catch (err) {
    return {
      ok: false,
      configured: true,
      error: err instanceof Error ? err.message : 'Unable to reach Safaricom Daraja API.',
    };
  }
}

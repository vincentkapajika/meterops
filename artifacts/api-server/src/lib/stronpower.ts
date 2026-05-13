import { logger } from "./logger.js";

const BASE_URL = process.env.STRON_API_URL ?? "http://www.server-newa.stronpower.com/api";
const COMPANY = process.env.STRON_COMPANY ?? "";
const USERNAME = process.env.STRON_USERNAME ?? "";
const PASSWORD = process.env.STRON_PASSWORD ?? "";

export interface StronCredentials {
  baseUrl?: string;
  company?: string;
  username?: string;
  password?: string;
}

function credentials(overrides?: StronCredentials) {
  return {
    CompanyName: overrides?.company || COMPANY,
    UserName: overrides?.username || USERNAME,
    PassWord: overrides?.password || PASSWORD,
  };
}

async function post(endpoint: string, body: Record<string, unknown>, baseUrl?: string): Promise<any> {
  const url = `${baseUrl || BASE_URL}/${endpoint}`;
  logger.info({ endpoint, body: { ...body, PassWord: "***" } }, "Stronpower API call");

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });

  const text = await res.text();

  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }

  logger.info({ endpoint, status: res.status, data }, "Stronpower API response");

  if (!res.ok) {
    throw new Error(`Stronpower API error ${res.status}: ${text}`);
  }

  return data;
}

/** Generate a vending token for a meter (by money amount or unit amount) */
export async function vendMeter(params: {
  meterId: string;
  amount: number;
  isByUnit?: boolean;
  creds?: StronCredentials;
}) {
  return post("VendingMeter", {
    ...credentials(params.creds),
    MeterID: params.meterId,
    is_vend_by_unit: params.isByUnit ? "true" : "false",
    Amount: params.amount.toString(),
  }, params.creds?.baseUrl);
}

/** Generate a vending token directly (no pre-registration needed) */
export async function vendMeterDirectly(params: {
  creds?: StronCredentials;
  meterId: string;
  amount: number;
}) {
  return post("VendingMeterDirectly", {
    ...credentials(params.creds),
    MeterId: params.meterId,
    Amount: params.amount.toString(),
  }, params.creds?.baseUrl);
}

/** Remote vending — sends token directly to the meter via concentrator */
export async function vendMeterRemotely(params: {
  meterId: string;
  amount: number;
  isByUnit?: boolean;
}) {
  return post("VendingMeterRemotely", {
    ...credentials(),
    MeterId: params.meterId,
    is_vend_by_unit: params.isByUnit ? "true" : "false",
    Amount: params.amount.toString(),
  });
}

/** Send an existing token to the meter remotely */
export async function sendTokenRemotely(params: {
  meterId: string;
  token: string;
}) {
  return post("VendingMeterSendToken", {
    ...credentials(),
    MeterId: params.meterId,
    Token: params.token,
  });
}

/** Clear credit on a meter (requires customer pre-registered in system) */
export async function clearCredit(params: {
  customerId: string;
  meterId: string;
}) {
  return post("ClearCredit", {
    ...credentials(),
    CustomerId: params.customerId,
    METER_ID: params.meterId,
  });
}

/** Clear credit directly (no pre-registration needed) */
export async function clearCreditDirectly(params: {
  customerId: string;
  meterId: string;
}) {
  return post("ClearCreditDirectly", {
    ...credentials(),
    CustomerID: params.customerId,
    Meter_ID: params.meterId,
  });
}

/** Clear tamper state on a meter */
export async function clearTamper(params: {
  customerId: string;
  meterId: string;
}) {
  return post("ClearTamper", {
    ...credentials(),
    CustomerId: params.customerId,
    METER_ID: params.meterId,
  });
}

/** Clear tamper directly (no pre-registration needed) */
export async function clearTamperDirectly(params: {
  meterId: string;
}) {
  return post("ClearTamperDirectly", {
    ...credentials(),
    Meter_ID: params.meterId,
  });
}

/** Query customer information */
export async function queryCustomerInfo(customerId: string) {
  return post("QueryCustomerInfo", {
    ...credentials(),
    CustomerId: customerId,
  });
}

/** Query meter information by meter ID */
export async function queryMeterInfo(meterId: string) {
  return post("QueryMeterInfo", {
    ...credentials(),
    MeterId: meterId,
  });
}

/** Query current meter credit balance */
export async function queryMeterCredit(meterId: string) {
  return post("QueryMeterCredit", {
    ...credentials(),
    MeterId: meterId,
  });
}

/** Query daily water meter reading for a past date */
export async function queryDailyWaterMeter(params: {
  meterId: string;
  date: string; // yy-mm-dd
}) {
  return post("QueryDailyWaterMeter", {
    ...credentials(),
    MeterId: params.meterId,
    Date: params.date,
  });
}

/** Query daily gas meter reading for a past date */
export async function queryDailyGasMeter(params: {
  meterId: string;
  date: string;
}) {
  return post("QueryDailyGasMeter", {
    ...credentials(),
    MeterId: params.meterId,
    Date: params.date,
  });
}

/** Remote switch (open/close valve) */
export async function remoteSwitch(params: {
  meterId: string;
  switchState: "on" | "off";
}) {
  return post("RemotelySwitch", {
    ...credentials(),
    MeterId: params.meterId,
    Switch: params.switchState,
  });
}

/** Query concentrator information by concentrator ID */
export async function queryConcentratorInfo(concentratorId: string) {
  return post("QueryConcentratorInfo", {
    ...credentials(),
    ConcentratorId: concentratorId,
  });
}

/** Query daily single-phase electricity meter reading for a past date */
export async function queryDailySinglePhaseMeter(params: {
  meterId: string;
  date: string; // yyyy-mm-dd
}) {
  return post("QueryDailySinglePhaseMeter", {
    ...credentials(),
    MeterId: params.meterId,
    Date: params.date,
  });
}

/** Query daily three-phase electricity meter reading for a past date */
export async function queryDailyThreePhaseMeter(params: {
  meterId: string;
  date: string;
}) {
  return post("QueryDailyThreePhaseMeter", {
    ...credentials(),
    MeterId: params.meterId,
    Date: params.date,
  });
}

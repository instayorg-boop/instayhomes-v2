import { createServerFn, createServerOnlyFn } from "@tanstack/react-start";
import { z } from "zod";
import { LAUNCH_SMS_MAX } from "@/lib/launch-sms";

export type LaunchSmsPreview = {
  ok: true;
  config: { devMode: boolean; configured: boolean; sandbox: boolean; senderId: boolean };
  total: number;
  otherCountry: number;
  invalid: number;
  alreadySent: number;
  pending: number;
};
export type LaunchSmsSendResult = {
  ok: true;
  sent: number;
  dev: number;
  failed: number;
  skipped: number;
  remaining: number;
};
type Fail = { ok: false; error: string };

// Owners and managers ("users.manage") only. The Edge Function checks the same roles again.
const call = createServerOnlyFn(async (body: Record<string, unknown>) => {
  const { getRequest } = await import("@tanstack/react-start/server");
  const { requirePermission } = await import("@/lib/db/auth.server");
  const request = getRequest();
  await requirePermission(request, "users.manage");
  const { callLaunchSms } = await import("@/lib/db/launch-sms.server");
  return callLaunchSms(request.headers.get("authorization") ?? "", body);
});

const message = z.string().trim().min(1).max(LAUNCH_SMS_MAX);

export const previewLaunchSmsFn = createServerFn({ method: "POST" }).handler(
  async () => (await call({ mode: "preview" })) as LaunchSmsPreview | Fail,
);

export const testLaunchSmsFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ message, phone: z.string().trim().min(9).max(20) }))
  .handler(
    async ({ data }) =>
      (await call({ mode: "test", message: data.message, phone: data.phone })) as
        { ok: true; dev: boolean } | Fail,
  );

export const sendLaunchSmsFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ message, expectedCount: z.number().int().min(1) }))
  .handler(
    async ({ data }) =>
      (await call({ mode: "send", message: data.message, expectedCount: data.expectedCount })) as
        LaunchSmsSendResult | Fail,
  );

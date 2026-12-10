import { createServerFn, createServerOnlyFn } from "@tanstack/react-start";
import { z } from "zod";
import { normalizeLaunchPhone } from "@/lib/launch";
import type { Tables } from "@/lib/db/types";

export type LaunchSignup = Pick<Tables<"launch_signups">, "id" | "phone" | "created_at">;
export type LaunchSignupResult = { ok: true } | { ok: false; error: string };

const signupSchema = z.object({
  phone: z.string().trim().min(1).max(32),
  consent: z.boolean().refine((value) => value, "Please confirm you want a launch message."),
});

const context = createServerOnlyFn(async () => {
  const { getRequest } = await import("@tanstack/react-start/server");
  const { serviceClient } = await import("@/lib/db/service.server");
  const { getOptionalUser } = await import("@/lib/db/auth.server");
  return { request: getRequest(), sb: serviceClient(), getOptionalUser };
});

export const createLaunchSignupFn = createServerFn({ method: "POST" })
  .inputValidator(signupSchema)
  .handler(async ({ data }): Promise<LaunchSignupResult> => {
    const phone = normalizeLaunchPhone(data.phone);
    if (!phone)
      return {
        ok: false,
        error: "Enter a valid international number, including + and your country code.",
      };

    const { request, sb, getOptionalUser } = await context();
    const user = await getOptionalUser(request);
    const since = new Date(Date.now() - 3_600_000).toISOString();
    const recent = await sb
      .from("launch_signups")
      .select("id", { count: "exact", head: true })
      .gte("created_at", since);
    if (recent.error) throw new Error(recent.error.message);
    if ((recent.count ?? 0) >= 300)
      return { ok: false, error: "We're receiving many requests. Please try again shortly." };

    const { error } = await sb.from("launch_signups").insert({ phone, user_id: user?.id ?? null });
    if (error && error.code !== "23505") throw new Error(error.message);
    return { ok: true };
  });

const fetchLaunchSignups = createServerOnlyFn(async (): Promise<LaunchSignup[]> => {
  const { adminClient } = await import("@/lib/db/service.server");
  const sb = await adminClient("users.view");
  const { data, error } = await sb
    .from("launch_signups")
    .select("id, phone, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data;
});

export const fetchLaunchSignupsFn = createServerFn({ method: "GET" }).handler(fetchLaunchSignups);

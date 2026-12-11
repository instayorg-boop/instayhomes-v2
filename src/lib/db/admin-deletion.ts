import { supabase } from "@/lib/db/client";

export type AdminDeletionTarget = "listing" | "landlord";

type EdgeResponse = Record<string, unknown>;

function isRecord(value: unknown): value is EdgeResponse {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function callAdminDeletion(body: Record<string, string>): Promise<EdgeResponse> {
  const { data, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw new Error(sessionError.message);
  const accessToken = data.session?.access_token;
  if (!accessToken) throw new Error("You need to sign in first.");

  const supabaseUrl = import.meta.env["VITE_SUPABASE_URL"];
  const supabaseKey = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Supabase is not configured for admin deletion.");
  }

  const response = await fetch(`${supabaseUrl.replace(/\/+$/, "")}/functions/v1/admin-deletion`, {
    method: "POST",
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (!response.ok) {
    const message =
      isRecord(result) && typeof result["error"] === "string"
        ? result["error"]
        : "The admin deletion request failed.";
    throw new Error(message);
  }
  if (!isRecord(result))
    throw new Error("The admin deletion service returned an invalid response.");
  return result;
}

export async function requestAdminDeletionCode(input: {
  targetType: AdminDeletionTarget;
  targetId: string;
}): Promise<{ challengeId: string; expiresAt: string; sentTo: string }> {
  const result = await callAdminDeletion({
    action: "request-code",
    targetType: input.targetType,
    targetId: input.targetId,
  });
  if (
    typeof result["challengeId"] !== "string" ||
    typeof result["expiresAt"] !== "string" ||
    typeof result["sentTo"] !== "string"
  ) {
    throw new Error("The admin deletion service returned an invalid response.");
  }
  return {
    challengeId: result["challengeId"],
    expiresAt: result["expiresAt"],
    sentTo: result["sentTo"],
  };
}

export async function deleteAdminResource(input: {
  targetType: AdminDeletionTarget;
  targetId: string;
  challengeId: string;
  code: string;
  confirmation: string;
}): Promise<void> {
  const result = await callAdminDeletion({
    action: "delete",
    targetType: input.targetType,
    targetId: input.targetId,
    challengeId: input.challengeId,
    code: input.code,
    confirmation: input.confirmation,
  });
  if (result["deleted"] !== true) {
    throw new Error("The admin deletion service did not confirm the deletion.");
  }
}

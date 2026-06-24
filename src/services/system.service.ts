import type { FeatureFlag, WebhookLog, SystemError, AuditLog } from "@/types/system";
import { db } from "./_client";
import { unwrap } from "./_helpers";

export async function listFeatureFlags(): Promise<FeatureFlag[]> {
  return unwrap<FeatureFlag[]>(await db.from("feature_flags").select("*").order("key"));
}

export async function setFeatureFlag(key: string, enabled: boolean): Promise<FeatureFlag> {
  return unwrap<FeatureFlag>(
    await db.from("feature_flags").update({ enabled }).eq("key", key).select().single(),
  );
}

export async function listWebhookLogs(limit = 50): Promise<WebhookLog[]> {
  return unwrap<WebhookLog[]>(
    await db.from("webhook_logs").select("*").order("received_at", { ascending: false }).limit(limit),
  );
}

export async function listSystemErrors(limit = 50): Promise<SystemError[]> {
  return unwrap<SystemError[]>(
    await db.from("system_errors").select("*").order("occurred_at", { ascending: false }).limit(limit),
  );
}

export async function listAuditLogs(opts?: { tableName?: string; limit?: number }): Promise<AuditLog[]> {
  let q = db.from("audit_logs").select("*").order("created_at", { ascending: false });
  if (opts?.tableName) q = q.eq("table_name", opts.tableName);
  q = q.limit(opts?.limit ?? 50);
  return unwrap<AuditLog[]>(await q);
}

/** Concede admin ao primeiro usuário autenticado (sem hardcode). */
export async function claimFirstAdmin(): Promise<boolean> {
  const res = await db.rpc("claim_first_admin");
  if (res.error) throw new Error(res.error.message);
  return Boolean(res.data);
}

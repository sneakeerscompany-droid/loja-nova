export interface FeatureFlag {
  key: string;
  enabled: boolean;
  description: string | null;
  updated_at: string;
}

export interface WebhookLog {
  id: string;
  provider: string;
  event_type: string | null;
  status: string | null;
  payload: Record<string, unknown> | null;
  error: string | null;
  received_at: string;
}

export interface SystemError {
  id: string;
  source: string | null;
  message: string | null;
  stack: string | null;
  context: Record<string, unknown> | null;
  occurred_at: string;
}

export interface AuditLog {
  id: string;
  table_name: string;
  record_id: string | null;
  action: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  user_id: string | null;
  created_at: string;
}

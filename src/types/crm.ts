export interface CustomerGroup {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  color: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface CustomerGroupMember {
  customer_id: string;
  group_id: string;
  assigned_at: string;
  assigned_by: string | null;
}

export interface CustomerTag {
  id: string;
  customer_id: string;
  tag: string;
  created_at: string;
}

export interface CustomerNote {
  id: string;
  customer_id: string;
  body: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

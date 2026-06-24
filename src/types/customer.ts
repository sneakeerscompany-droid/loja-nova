export interface Customer {
  id: string;
  user_id: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  document: string | null;
  total_spent: number;
  total_orders: number;
  last_order_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerAddress {
  id: string;
  customer_id: string;
  name: string | null;
  phone: string | null;
  cep: string | null;
  street: string | null;
  number: string | null;
  complement: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

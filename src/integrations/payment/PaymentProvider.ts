// Interface desacoplada para gateways de pagamento.
// Implementação concreta (ex: MercadoPago) ficará em um arquivo separado
// e será resolvida em runtime via configuração no admin.

export interface PaymentCustomer {
  name: string;
  email: string;
  document?: string;
}

export interface PaymentItem {
  id: string;
  title: string;
  quantity: number;
  unitPrice: number;
}

export interface CreatePaymentInput {
  orderId: string;
  items: PaymentItem[];
  customer: PaymentCustomer;
  amount: number;
  currency: string;
}

export interface CreatePaymentResult {
  providerPaymentId: string;
  checkoutUrl?: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  raw?: unknown;
}

export interface PaymentProvider {
  readonly id: string;
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  getPaymentStatus(providerPaymentId: string): Promise<CreatePaymentResult>;
}

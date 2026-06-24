// Interface desacoplada para provedores de frete.
// Implementação concreta (ex: MelhorEnvio) ficará em um arquivo separado.

export interface ShippingAddress {
  zip: string;
  street?: string;
  number?: string;
  city?: string;
  state?: string;
  country?: string;
}

export interface ShippingPackage {
  weightKg: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  declaredValue: number;
}

export interface ShippingQuote {
  serviceId: string;
  serviceName: string;
  price: number;
  deliveryDays: number;
}

export interface ShippingLabel {
  trackingCode: string;
  labelUrl?: string;
}

export interface ShippingProvider {
  readonly id: string;
  quote(from: ShippingAddress, to: ShippingAddress, pkg: ShippingPackage): Promise<ShippingQuote[]>;
  buyLabel(orderId: string, serviceId: string): Promise<ShippingLabel>;
}

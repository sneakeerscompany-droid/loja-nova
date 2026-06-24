const LABELS: Record<string, { label: string; bg: string; fg: string }> = {
  pending: { label: "Pendente", bg: "#fef3c7", fg: "#92400e" },
  paid: { label: "Pago", bg: "#dcfce7", fg: "#166534" },
  processing: { label: "Processando", bg: "#dbeafe", fg: "#1e40af" },
  shipped: { label: "Enviado", bg: "#e0e7ff", fg: "#3730a3" },
  delivered: { label: "Entregue", bg: "#d1fae5", fg: "#065f46" },
  canceled: { label: "Cancelado", bg: "#f3f4f6", fg: "#374151" },
  refunded: { label: "Reembolsado", bg: "#f3f4f6", fg: "#374151" },
  payment_failed: { label: "Falha no pagamento", bg: "#fee2e2", fg: "#991b1b" },
};

export function OrderStatusBadge({ status }: { status: string }) {
  const s = LABELS[status] ?? { label: status, bg: "#f3f4f6", fg: "#374151" };
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold"
      style={{ background: s.bg, color: s.fg }}
    >
      {s.label}
    </span>
  );
}

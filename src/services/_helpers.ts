// Helper genérico para erros de Supabase.
export function unwrap<T>(value: { data: T | null; error: unknown }): T {
  if (value.error) {
    const err = value.error as { message?: string };
    throw new Error(err.message ?? "Erro no Supabase");
  }
  if (value.data === null || value.data === undefined) {
    throw new Error("Nenhum dado retornado");
  }
  return value.data;
}

export function unwrapMaybe<T>(value: { data: T | null; error: unknown }): T | null {
  if (value.error) {
    const err = value.error as { message?: string };
    throw new Error(err.message ?? "Erro no Supabase");
  }
  return value.data;
}

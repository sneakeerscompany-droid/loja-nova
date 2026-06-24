// Cliente Supabase tipado para uso EXCLUSIVO dos services.
// Encapsula o cast porque o schema deste banco é definido em
// supabase/schema.sql e será aplicado ao Supabase do cliente — os
// tipos gerados em integrations/supabase/types.ts só refletirão essas
// tabelas após a primeira migration ser executada no projeto.
//
// REGRA: este módulo só pode ser importado por arquivos em
// src/services/. Components/routes/hooks NÃO podem importar daqui
// nem de @/integrations/supabase/client diretamente.
import { supabase } from "@/integrations/supabase/client";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const db = supabase as any;
export { supabase };

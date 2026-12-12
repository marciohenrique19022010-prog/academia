import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const chavePublica = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

function faltando() {
  const nomes = []
  if (!url) nomes.push('VITE_SUPABASE_URL')
  if (!chavePublica) nomes.push('VITE_SUPABASE_PUBLISHABLE_KEY')
  return nomes
}

if (import.meta.env.DEV && faltando().length > 0) {
  console.error(
    `Faltam variáveis no arquivo .env.local: ${faltando().join(', ')}`,
  )
}

// Fica null quando falta alguma variável. As telas mostram o erro.
export const supabase =
  url && chavePublica
    ? createClient(url, chavePublica, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null

export const variaveisFaltando = faltando()

export const supabaseConfigurado = Boolean(supabase)

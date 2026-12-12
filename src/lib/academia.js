import { supabase } from './supabase'

// Configuração da academia: uma única linha (id = 1).
// Qualquer usuário logado lê; só o admin salva (RLS).

function semCliente() {
  return { erro: 'O app não está configurado. Fale com a academia.' }
}

export async function lerConfigAcademia() {
  if (!supabase) return semCliente()

  const { data, error } = await supabase
    .from('config_academia')
    .select('id, nome, whatsapp, chave_pix, texto_pix')
    .eq('id', 1)
    .maybeSingle()

  if (error) {
    return { erro: 'Não foi possível carregar os dados da academia.' }
  }

  return { dados: data ?? null }
}

// Cria a linha quando ela ainda não existe.
export async function salvarConfigAcademia({ nome, whatsapp, chavePix, textoPix }) {
  if (!supabase) return semCliente()

  const nomeLimpo = String(nome ?? '').trim()

  if (nomeLimpo.length < 2) {
    return { erro: 'Informe o nome da academia.' }
  }

  const numeros = String(whatsapp ?? '').replace(/\D/g, '')

  const { error } = await supabase.from('config_academia').upsert(
    {
      id: 1,
      nome: nomeLimpo,
      whatsapp: numeros || null,
      chave_pix: String(chavePix ?? '').trim() || null,
      texto_pix: String(textoPix ?? '').trim() || null,
    },
    { onConflict: 'id' },
  )

  if (error) {
    return { erro: 'Não foi possível salvar os dados da academia.' }
  }

  return {}
}

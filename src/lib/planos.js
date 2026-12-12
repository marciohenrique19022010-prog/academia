import { supabase } from './supabase'
import { lerValor } from './formato'

// Todas as chamadas da tabela "planos" passam por aqui.
// O plano nunca é apagado: só fica ativo ou inativo.

const MENSAGEM_PADRAO = 'Não foi possível concluir. Tente de novo.'

function semCliente() {
  return { erro: 'O app não está configurado. Fale com a academia.' }
}

function mensagemDoBanco(erro, padrao) {
  const texto = String(erro?.message || '').toLowerCase()

  if (texto.includes('row-level security') || texto.includes('permission')) {
    return 'Você não tem permissão para isso.'
  }
  if (texto.includes('failed to fetch') || texto.includes('network')) {
    return 'Sem conexão. Verifique sua internet.'
  }

  return padrao || MENSAGEM_PADRAO
}

export async function listarPlanos() {
  if (!supabase) return semCliente()

  const { data, error } = await supabase
    .from('planos')
    .select('id, nome, valor, duracao_meses, ativo, criado_em')
    .order('ativo', { ascending: false })
    .order('nome', { ascending: true })

  if (error) {
    return { erro: 'Não foi possível carregar os planos.' }
  }

  return { dados: data ?? [] }
}

// Usado nos formulários de matrícula: só os planos que podem ser vendidos.
export async function listarPlanosAtivos() {
  const resposta = await listarPlanos()

  if (resposta.erro) return resposta

  return { dados: resposta.dados.filter((plano) => plano.ativo) }
}

function validar({ nome, valor, duracaoMeses }) {
  const nomeLimpo = String(nome ?? '').trim()
  const valorNumero = lerValor(valor)
  const duracao = Number(duracaoMeses)

  if (nomeLimpo.length < 2) {
    return { erro: 'Informe o nome do plano.' }
  }
  if (!Number.isFinite(valorNumero) || valorNumero < 0) {
    return { erro: 'Informe um valor mensal válido.' }
  }
  if (!Number.isInteger(duracao) || duracao < 1) {
    return { erro: 'A duração precisa ser de pelo menos 1 mês.' }
  }

  return {
    dados: {
      nome: nomeLimpo,
      valor: valorNumero,
      duracao_meses: duracao,
    },
  }
}

// Cria o plano quando não tem id; edita quando tem.
export async function salvarPlano({ id, nome, valor, duracaoMeses }) {
  if (!supabase) return semCliente()

  const conferido = validar({ nome, valor, duracaoMeses })

  if (conferido.erro) return { erro: conferido.erro }

  if (id) {
    const { error } = await supabase
      .from('planos')
      .update(conferido.dados)
      .eq('id', id)

    if (error) {
      return { erro: mensagemDoBanco(error, 'Não foi possível salvar o plano.') }
    }

    return { dados: { id } }
  }

  const { data, error } = await supabase
    .from('planos')
    .insert(conferido.dados)
    .select('id')
    .maybeSingle()

  if (error) {
    return { erro: mensagemDoBanco(error, 'Não foi possível criar o plano.') }
  }

  return { dados: data }
}

export async function definirAtivoPlano(id, ativo) {
  if (!supabase) return semCliente()

  const { error } = await supabase
    .from('planos')
    .update({ ativo: Boolean(ativo) })
    .eq('id', id)

  if (error) {
    return {
      erro: mensagemDoBanco(
        error,
        ativo ? 'Não foi possível ativar o plano.' : 'Não foi possível inativar o plano.',
      ),
    }
  }

  return {}
}

import { supabase } from './supabase'
import { lerValor } from './formato'

// Todas as chamadas de matrícula passam por aqui.
// A criação e o cancelamento usam funções do banco (supabase.rpc), que
// rodam em uma transação só e respeitam a RLS de administrador.

const MENSAGEM_PADRAO = 'Não foi possível concluir. Tente de novo.'

function semCliente() {
  return { erro: 'O app não está configurado. Fale com a academia.' }
}

// Mensagem em português vinda do banco (RAISE EXCEPTION) ou uma genérica.
function mensagemDoBanco(erro, padrao) {
  const mensagem = String(erro?.message || '').trim()
  const texto = mensagem.toLowerCase()

  if (texto.includes('row-level security') || texto.includes('permission')) {
    return 'Você não tem permissão para isso.'
  }
  if (texto.includes('failed to fetch') || texto.includes('network')) {
    return 'Sem conexão. Verifique sua internet.'
  }
  if (texto.includes('could not find the function') || texto.includes('schema cache')) {
    return 'A função de matrícula não existe no banco. Fale com a academia.'
  }
  // As funções do banco já devolvem mensagens em português.
  if (mensagem) return mensagem

  return padrao || MENSAGEM_PADRAO
}

export async function listarMatriculasDoAluno(alunoId) {
  if (!supabase) return semCliente()

  const { data, error } = await supabase
    .from('matriculas')
    .select(
      'id, aluno_id, plano_id, inicio, fim, status, criado_em, plano:planos(nome, valor, duracao_meses, ativo)',
    )
    .eq('aluno_id', alunoId)
    .order('inicio', { ascending: false })

  if (error) {
    return { erro: 'Não foi possível carregar as matrículas.' }
  }

  return { dados: data ?? [] }
}

export async function criarMatricula({ alunoId, planoId, inicio, valor, diaVencimento }) {
  if (!supabase) return semCliente()

  if (!alunoId) return { erro: 'Aluno não informado.' }
  if (!planoId) return { erro: 'Escolha o plano da matrícula.' }
  if (!inicio) return { erro: 'Informe a data de início.' }

  const valorNumero = lerValor(valor)
  if (!Number.isFinite(valorNumero) || valorNumero < 0) {
    return { erro: 'Informe um valor mensal válido.' }
  }

  const dia = Number(diaVencimento)
  if (!Number.isInteger(dia) || dia < 1 || dia > 31) {
    return { erro: 'O dia de vencimento deve ficar entre 1 e 31.' }
  }

  const { data, error } = await supabase.rpc('criar_matricula', {
    p_aluno: alunoId,
    p_plano: planoId,
    p_inicio: inicio,
    p_valor_mensal: valorNumero,
    p_dia_vencimento: dia,
  })

  if (error) {
    return { erro: mensagemDoBanco(error, 'Não foi possível criar a matrícula.') }
  }

  return { dados: data }
}

export async function cancelarMatricula(matriculaId) {
  if (!supabase) return semCliente()

  if (!matriculaId) return { erro: 'Matrícula não informada.' }

  const { error } = await supabase.rpc('cancelar_matricula', {
    p_matricula: matriculaId,
  })

  if (error) {
    return { erro: mensagemDoBanco(error, 'Não foi possível cancelar a matrícula.') }
  }

  return {}
}

// Matrícula em vigor no momento: a ativa de início mais recente.
export function matriculaAtual(lista) {
  if (!Array.isArray(lista) || lista.length === 0) return null

  return lista.find((item) => item.status === 'ativa') || null
}

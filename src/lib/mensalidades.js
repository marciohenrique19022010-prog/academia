import { supabase } from './supabase'
import { hoje, primeiroDiaDoMes, ultimoDiaDoMes } from './formato'

// Todas as chamadas da tabela "mensalidades" passam por aqui.
// "Atrasada" não é uma rotina automática: é calculada na hora da consulta,
// comparando o vencimento com hoje no fuso America/Sao_Paulo.

const MENSAGEM_PADRAO = 'Não foi possível concluir. Tente de novo.'

export const FILTROS_MENSALIDADES = [
  { valor: 'todas', rotulo: 'Todas' },
  { valor: 'pendentes', rotulo: 'Pendentes' },
  { valor: 'atrasadas', rotulo: 'Atrasadas' },
  { valor: 'pagas', rotulo: 'Pagas' },
]

export const FORMAS_PAGAMENTO = ['Pix', 'Dinheiro', 'Cartão', 'Outra']

function semCliente() {
  return { erro: 'O app não está configurado. Fale com a academia.' }
}

function mensagemDoBanco(erro, padrao) {
  const mensagem = String(erro?.message || '').trim()
  const texto = mensagem.toLowerCase()

  if (texto.includes('row-level security') || texto.includes('permission')) {
    return 'Você não tem permissão para isso.'
  }
  if (texto.includes('failed to fetch') || texto.includes('network')) {
    return 'Sem conexão. Verifique sua internet.'
  }

  return padrao || MENSAGEM_PADRAO
}

// Situação mostrada na tela: paga, atrasada (pendente e vencida), pendente
// ou cancelada.
export function situacaoMensalidade(mensalidade, dataDeHoje = hoje()) {
  if (mensalidade.status === 'paga') return 'paga'
  if (mensalidade.status === 'cancelada') return 'cancelada'
  if (mensalidade.vencimento && mensalidade.vencimento < dataDeHoje) {
    return 'atrasada'
  }
  return 'pendente'
}

export function rotuloSituacao(situacao) {
  if (situacao === 'paga') return 'Paga'
  if (situacao === 'atrasada') return 'Atrasada'
  if (situacao === 'cancelada') return 'Cancelada'
  return 'Pendente'
}

// Mensalidades do mês escolhido, já com o nome do aluno e a situação.
export async function listarMensalidadesDoMes(mes, { filtro = 'todas', busca = '' } = {}) {
  if (!supabase) return semCliente()

  if (!mes) return { erro: 'Escolha um mês.' }

  const { data, error } = await supabase
    .from('mensalidades')
    .select(
      'id, aluno_id, matricula_id, vencimento, valor, status, pago_em, forma_pagamento, aluno:perfis(nome)',
    )
    .gte('vencimento', primeiroDiaDoMes(mes))
    .lte('vencimento', ultimoDiaDoMes(mes))
    .order('vencimento', { ascending: true })

  if (error) {
    return { erro: 'Não foi possível carregar as mensalidades.' }
  }

  const dataDeHoje = hoje()
  const termo = String(busca ?? '').trim().toLowerCase()

  const lista = (data ?? [])
    .map((item) => ({
      ...item,
      aluno_nome: item.aluno?.nome || 'Aluno sem nome',
      situacao: situacaoMensalidade(item, dataDeHoje),
    }))
    .filter((item) => {
      if (filtro === 'pendentes' && item.situacao !== 'pendente') return false
      if (filtro === 'atrasadas' && item.situacao !== 'atrasada') return false
      if (filtro === 'pagas' && item.situacao !== 'paga') return false
      if (!termo) return true
      return item.aluno_nome.toLowerCase().includes(termo)
    })

  return { dados: lista }
}

// Totais do mês: a receber (pendentes + atrasadas), recebido (pagas)
// e o atraso (quantidade e valor).
export function resumoDoMes(lista) {
  const resumo = {
    aReceber: 0,
    recebido: 0,
    atrasoQuantidade: 0,
    atrasoValor: 0,
    total: 0,
  }

  for (const item of lista ?? []) {
    const valor = Number(item.valor) || 0

    if (item.situacao === 'cancelada') continue

    resumo.total += valor

    if (item.situacao === 'paga') {
      resumo.recebido += valor
    } else {
      resumo.aReceber += valor
    }

    if (item.situacao === 'atrasada') {
      resumo.atrasoQuantidade += 1
      resumo.atrasoValor += valor
    }
  }

  return resumo
}

// Marca como paga na data escolhida. Meio-dia em São Paulo evita que a
// data mude ao converter para timestamptz.
export async function marcarComoPaga(id, { data, forma }) {
  if (!supabase) return semCliente()

  if (!id) return { erro: 'Mensalidade não informada.' }
  if (!data) return { erro: 'Informe a data do pagamento.' }
  if (!FORMAS_PAGAMENTO.includes(forma)) {
    return { erro: 'Escolha a forma de pagamento.' }
  }

  const { error } = await supabase
    .from('mensalidades')
    .update({
      status: 'paga',
      pago_em: `${data}T12:00:00-03:00`,
      forma_pagamento: forma,
    })
    .eq('id', id)

  if (error) {
    return { erro: mensagemDoBanco(error, 'Não foi possível registrar o pagamento.') }
  }

  return {}
}

export async function desfazerPagamento(id) {
  if (!supabase) return semCliente()

  if (!id) return { erro: 'Mensalidade não informada.' }

  const { error } = await supabase
    .from('mensalidades')
    .update({ status: 'pendente', pago_em: null, forma_pagamento: null })
    .eq('id', id)

  if (error) {
    return { erro: mensagemDoBanco(error, 'Não foi possível desfazer o pagamento.') }
  }

  return {}
}

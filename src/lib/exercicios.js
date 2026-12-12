import { supabase } from './supabase'
import { normalizarTexto } from './exercicios-listas'

// Todas as chamadas da tabela "exercicios" passam por aqui.
// A busca e os filtros rodam no banco; a lista chega de 24 em 24.
// Ninguém apaga exercícios: "desativar" grava ativo = false.

const MENSAGEM_PADRAO = 'Não foi possível concluir. Tente de novo.'

export const TAMANHO_LOTE = 100
export const POR_PAGINA = 24

const CAMPOS =
  'id, codigo_origem, nome, musculos_principais, musculos_secundarios, ' +
  'equipamento, nivel, categoria, instrucoes, imagens, video_url, origem, ' +
  'criado_por, ativo'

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
  if (texto.includes('duplicate key') || texto.includes('unique')) {
    return 'Já existe um exercício com este código.'
  }

  return padrao || MENSAGEM_PADRAO
}

// Lista com busca e filtros. Devolve o total encontrado e se há mais páginas.
export async function listarExercicios({
  busca = '',
  musculo = '',
  equipamento = '',
  nivel = '',
  soMeus = false,
  criadoPor = null,
  pagina = 1,
} = {}) {
  if (!supabase) return semCliente()

  const paginaAtual = Math.max(1, Number(pagina) || 1)
  const inicio = (paginaAtual - 1) * POR_PAGINA

  let consulta = supabase
    .from('exercicios')
    .select(CAMPOS, { count: 'exact' })
    .eq('ativo', true)

  // nome_busca é a coluna sem acentos e em minúsculas, gerada pelo banco.
  const termo = normalizarTexto(busca)
  if (termo) consulta = consulta.like('nome_busca', `%${termo}%`)
  if (musculo) consulta = consulta.contains('musculos_principais', [musculo])
  if (equipamento) consulta = consulta.eq('equipamento', equipamento)
  if (nivel) consulta = consulta.eq('nivel', nivel)
  if (soMeus && criadoPor) consulta = consulta.eq('criado_por', criadoPor)

  const { data, error, count } = await consulta
    .order('nome', { ascending: true })
    .range(inicio, inicio + POR_PAGINA - 1)

  if (error) {
    return { erro: 'Não foi possível carregar os exercícios.' }
  }

  const lista = data ?? []
  const total = count ?? lista.length

  return { dados: lista, total, temMais: inicio + lista.length < total }
}

function limparTexto(valor) {
  return String(valor ?? '').trim()
}

// Cria (sem id) ou edita (com id) um exercício.
// criadoPor é o id do usuário logado: o personal assina a autoria.
export async function salvarExercicio({
  id = null,
  nome,
  musculoPrincipal,
  musculosSecundarios = [],
  equipamento,
  nivel,
  instrucoes,
  videoUrl,
  criadoPor = null,
}) {
  if (!supabase) return semCliente()

  const nomeLimpo = limparTexto(nome)

  if (nomeLimpo.length < 3) {
    return { erro: 'Informe o nome do exercício.' }
  }
  if (!musculoPrincipal) {
    return { erro: 'Escolha o músculo principal.' }
  }
  if (!equipamento) {
    return { erro: 'Escolha o equipamento.' }
  }
  if (!nivel) {
    return { erro: 'Escolha o nível.' }
  }
  if (!id && !criadoPor) {
    return { erro: 'Não foi possível identificar seu usuário.' }
  }

  const dados = {
    nome: nomeLimpo,
    musculos_principais: [musculoPrincipal],
    musculos_secundarios: [...new Set(musculosSecundarios)].filter(
      (item) => item !== musculoPrincipal,
    ),
    equipamento,
    nivel,
    instrucoes: limparTexto(instrucoes) || null,
    video_url: limparTexto(videoUrl) || null,
  }

  if (id) {
    const { error } = await supabase.from('exercicios').update(dados).eq('id', id)

    if (error) {
      return { erro: mensagemDoBanco(error, 'Não foi possível salvar o exercício.') }
    }

    return { id }
  }

  const { data, error } = await supabase
    .from('exercicios')
    .insert({
      ...dados,
      origem: 'proprio',
      criado_por: criadoPor,
      ativo: true,
    })
    .select('id')
    .single()

  if (error) {
    return { erro: mensagemDoBanco(error, 'Não foi possível criar o exercício.') }
  }

  return { id: data?.id }
}

// Nunca apagamos linhas: o exercício só sai da lista.
export async function desativarExercicio(id) {
  if (!supabase) return semCliente()

  if (!id) return { erro: 'Exercício não informado.' }

  const { error } = await supabase
    .from('exercicios')
    .update({ ativo: false })
    .eq('id', id)

  if (error) {
    return { erro: mensagemDoBanco(error, 'Não foi possível desativar o exercício.') }
  }

  return {}
}

// ---------------------------------------------------------------------
// Biblioteca inicial (etapa 6 A)
// Lê public/dados/exercicios-ptbr.json e grava com a sessão do admin.
// ---------------------------------------------------------------------

export async function lerBibliotecaInicial() {
  let resposta

  try {
    resposta = await fetch('/dados/exercicios-ptbr.json', { cache: 'no-store' })
  } catch {
    return { erro: 'Sem conexão. Verifique sua internet.' }
  }

  if (!resposta.ok) {
    return { erro: 'A biblioteca inicial não foi encontrada no app.' }
  }

  const dados = await resposta.json()

  if (!Array.isArray(dados) || dados.length === 0) {
    return { erro: 'A biblioteca inicial está vazia.' }
  }

  return { dados }
}

function linhaDoExercicio(item) {
  return {
    codigo_origem: item.codigo_origem,
    nome: item.nome,
    musculos_principais: item.musculos_principais ?? [],
    musculos_secundarios: item.musculos_secundarios ?? [],
    equipamento: item.equipamento ?? null,
    nivel: item.nivel ?? null,
    categoria: item.categoria ?? null,
    instrucoes: item.instrucoes ?? null,
    imagens: item.imagens ?? [],
    origem: 'banco',
    ativo: true,
  }
}

// Grava em lotes de 100 com upsert por codigo_origem.
// Pode rodar de novo: as linhas existentes são atualizadas, sem duplicar.
export async function importarBibliotecaInicial(aoProgredir) {
  if (!supabase) return semCliente()

  const { dados, erro } = await lerBibliotecaInicial()

  if (erro) return { erro }

  const total = dados.length
  let feitos = 0

  for (let inicio = 0; inicio < total; inicio += TAMANHO_LOTE) {
    const lote = dados.slice(inicio, inicio + TAMANHO_LOTE)

    const { error } = await supabase
      .from('exercicios')
      .upsert(lote.map(linhaDoExercicio), { onConflict: 'codigo_origem' })

    if (error) {
      return {
        erro:
          `Não foi possível importar o lote ${inicio + 1}–${inicio + lote.length}. ` +
          'Tente de novo. Os lotes anteriores já foram salvos.',
        feitos,
        total,
      }
    }

    feitos += lote.length
    if (typeof aoProgredir === 'function') aoProgredir({ feitos, total })
  }

  return { feitos, total }
}

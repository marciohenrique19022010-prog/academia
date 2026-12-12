import { supabase } from './supabase'

// Todas as chamadas do cadastro de pessoas passam por aqui.
// A criação, o bloqueio e a troca de senha usam a função de servidor
// "gerenciar-usuarios": o site nunca vê a chave secreta.

export const PAPEIS_PESSOA = ['aluno', 'personal']

export const FILTROS = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'aluno', rotulo: 'Alunos' },
  { valor: 'personal', rotulo: 'Personais' },
]

export const SENHA_MINIMA = 8

const MENSAGEM_PADRAO = 'Não foi possível concluir. Tente de novo.'

function semCliente() {
  return { erro: 'O app não está configurado. Fale com a academia.' }
}

// Lê o JSON de erro que a função de servidor devolveu.
async function lerErroDaFuncao(erro) {
  const resposta = erro?.context

  if (resposta && typeof resposta.json === 'function') {
    try {
      const corpo = await resposta.json()
      if (corpo?.erro) return corpo.erro
    } catch {
      // Corpo vazio ou sem JSON: usa a mensagem genérica.
    }
  }

  const texto = String(erro?.message || '').toLowerCase()

  if (texto.includes('failed to fetch') || texto.includes('network')) {
    return 'Sem conexão. Verifique sua internet.'
  }
  if (texto.includes('failed to send a request') || texto.includes('not found')) {
    return 'A função do servidor não respondeu. Tente de novo.'
  }

  return MENSAGEM_PADRAO
}

async function chamarFuncao(corpo) {
  if (!supabase) return semCliente()

  let resposta

  try {
    resposta = await supabase.functions.invoke('gerenciar-usuarios', { body: corpo })
  } catch {
    return { erro: MENSAGEM_PADRAO }
  }

  const { data, error } = resposta

  if (error) {
    return { erro: await lerErroDaFuncao(error) }
  }

  if (!data || data.ok !== true) {
    return { erro: data?.erro || MENSAGEM_PADRAO }
  }

  return { dados: data }
}

// Lista as pessoas. O administrador vê todas por causa da política RLS.
export async function listarPessoas() {
  if (!supabase) return semCliente()

  const { data, error } = await supabase
    .from('perfis')
    .select('id, nome, email, telefone, papel, ativo, criado_em')
    .order('nome', { ascending: true })

  if (error) {
    return { erro: 'Não foi possível carregar as pessoas.' }
  }

  return { dados: data ?? [] }
}

export async function buscarPessoa(id) {
  if (!supabase) return semCliente()

  const { data, error } = await supabase
    .from('perfis')
    .select('id, nome, email, telefone, papel, ativo, criado_em')
    .eq('id', id)
    .maybeSingle()

  if (error) {
    return { erro: 'Não foi possível carregar esta pessoa.' }
  }

  if (!data) {
    return { erro: 'Pessoa não encontrada.' }
  }

  return { dados: data }
}

// Nome e telefone são editados direto na tabela perfis.
export async function salvarContato(id, { nome, telefone }) {
  if (!supabase) return semCliente()

  const nomeLimpo = String(nome ?? '').trim()

  if (nomeLimpo.length < 2) {
    return { erro: 'Informe o nome da pessoa.' }
  }

  const { error } = await supabase
    .from('perfis')
    .update({ nome: nomeLimpo, telefone: String(telefone ?? '').trim() || null })
    .eq('id', id)

  if (error) {
    return { erro: 'Não foi possível salvar. Tente de novo.' }
  }

  return {}
}

export async function criarPessoa({ nome, email, telefone, papel, senha }) {
  const nomeLimpo = String(nome ?? '').trim()
  const emailLimpo = String(email ?? '').trim().toLowerCase()
  const papelLimpo = String(papel ?? '').trim()

  if (nomeLimpo.length < 2) return { erro: 'Informe o nome da pessoa.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
    return { erro: 'Informe um e-mail válido.' }
  }
  if (!PAPEIS_PESSOA.includes(papelLimpo)) {
    return { erro: 'Escolha o papel aluno ou personal.' }
  }
  if (String(senha ?? '').length < SENHA_MINIMA) {
    return { erro: `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.` }
  }

  return chamarFuncao({
    acao: 'criar',
    nome: nomeLimpo,
    email: emailLimpo,
    telefone: String(telefone ?? '').trim(),
    papel: papelLimpo,
    senha,
  })
}

export async function definirAtivo(id, ativo) {
  return chamarFuncao({ acao: 'definir-ativo', id, ativo: Boolean(ativo) })
}

export async function redefinirSenhaDe(id, senha) {
  if (String(senha ?? '').length < SENHA_MINIMA) {
    return { erro: `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.` }
  }
  return chamarFuncao({ acao: 'redefinir-senha', id, senha })
}

// Senha provisória fácil de ditar: sem letras e números que se confundem.
const ALFABETO = 'abcdefghjkmnpqrstuvwxyz23456789'

export function gerarSenha(tamanho = 10) {
  const bytes = new Uint8Array(tamanho)

  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < tamanho; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256)
    }
  }

  let senha = ''
  for (let i = 0; i < tamanho; i += 1) {
    senha += ALFABETO[bytes[i] % ALFABETO.length]
  }

  return senha
}

export function rotuloPapel(papel) {
  if (papel === 'aluno') return 'Aluno'
  if (papel === 'personal') return 'Personal'
  if (papel === 'admin') return 'Administrador'
  return '—'
}

export function situacaoPessoa(ativo) {
  return ativo ? 'Ativa' : 'Inativa'
}

export function dataCurta(valor) {
  if (!valor) return '—'
  const data = new Date(valor)
  if (Number.isNaN(data.getTime())) return '—'
  return data.toLocaleDateString('pt-BR')
}

// Texto pronto para mandar no WhatsApp.
export function dadosDeAcesso({ nome, email, senha }) {
  const primeiroNome = String(nome ?? '').split(' ')[0] || ''
  const app =
    typeof window !== 'undefined' ? window.location.origin : 'o app da Evolution'

  return [
    `Olá, ${primeiroNome}! Seu acesso ao app da Evolution está pronto.`,
    '',
    `E-mail: ${email}`,
    `Senha provisória: ${senha}`,
    '',
    `Entre em ${app} e troque a senha quando quiser.`,
  ].join('\n')
}

// Copia um texto. Devolve true quando deu certo.
export async function copiarTexto(texto) {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    try {
      const area = document.createElement('textarea')
      area.value = texto
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(area)
      return ok
    } catch {
      return false
    }
  }
}

// =====================================================================
// Função de servidor — gerenciar pessoas (usuários) da academia
//
// Só o administrador logado pode chamar. O código do site nunca vê a
// chave secreta: ela fica só no ambiente da função.
//
// Chamada: POST com JSON { acao: 'criar' | 'definir-ativo' | 'redefinir-senha', ... }
// Resposta: { ok: true, ... } ou { ok: false, erro: 'mensagem em português' }
//
// Nenhuma senha é registrada em log.
// =====================================================================

import { createClient } from 'npm:@supabase/supabase-js@2'

const CABECALHOS_CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const PAPEIS_PERMITIDOS = ['aluno', 'personal']
const SENHA_MINIMA = 8
// 100 anos em horas: é o tempo usado para bloquear a entrada.
const BANIMENTO = '876000h'

function responder(corpo: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CABECALHOS_CORS, 'Content-Type': 'application/json' },
  })
}

// Mensagem de erro curta, sempre em português.
function falha(erro: string, status = 400) {
  return responder({ ok: false, erro }, status)
}

function texto(valor: unknown) {
  return typeof valor === 'string' ? valor.trim() : ''
}

// A chave secreta vem do ambiente. Nas instalações novas ela fica em
// SUPABASE_SECRET_KEYS (JSON com a chave "default"). Nas antigas, em
// SUPABASE_SERVICE_ROLE_KEY.
function chaveSecreta(): string {
  const bruto = Deno.env.get('SUPABASE_SECRET_KEYS')

  if (bruto) {
    const conteudo = bruto.trim()
    if (conteudo.startsWith('{')) {
      try {
        const chaves = JSON.parse(conteudo) as Record<string, unknown>
        const padrao = chaves?.default
        if (typeof padrao === 'string' && padrao) return padrao
      } catch {
        // Formato inesperado: cai para a próxima opção.
      }
    } else if (conteudo) {
      return conteudo
    }
  }

  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
}

function chavePublica(): string {
  return (
    Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ??
    Deno.env.get('SUPABASE_ANON_KEY') ??
    ''
  )
}

// Traduz os erros do Auth que o administrador pode encontrar.
function erroDoAuth(mensagem: string): string {
  const texto = mensagem.toLowerCase()

  if (texto.includes('already been registered') || texto.includes('already registered') || texto.includes('duplicate')) {
    return 'Já existe uma pessoa com este e-mail.'
  }
  if (texto.includes('unable to validate email') || texto.includes('invalid email')) {
    return 'E-mail inválido.'
  }
  if (texto.includes('password should be at least')) {
    return `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`
  }
  if (texto.includes('user not found')) {
    return 'Pessoa não encontrada.'
  }
  return 'Não foi possível concluir. Tente de novo.'
}

Deno.serve(async (requisicao: Request) => {
  if (requisicao.method === 'OPTIONS') {
    return new Response('ok', { headers: CABECALHOS_CORS })
  }

  if (requisicao.method !== 'POST') {
    return falha('Método não permitido.', 405)
  }

  const url = Deno.env.get('SUPABASE_URL') ?? ''
  const segredo = chaveSecreta()

  if (!url || !segredo) {
    return falha('O servidor não está configurado.', 500)
  }

  // 1. Identifica quem está chamando pelo token do cabeçalho.
  const cabecalho = requisicao.headers.get('Authorization') ?? ''
  const token = cabecalho.replace(/^Bearer\s+/i, '').trim()

  if (!token) {
    return falha('Entre na sua conta para continuar.', 401)
  }

  const clienteToken = createClient(url, chavePublica() || segredo, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  })

  const { data: dadosUsuario, error: erroToken } = await clienteToken.auth.getUser(token)
  const quemChama = dadosUsuario?.user

  if (erroToken || !quemChama) {
    return falha('Sua sessão expirou. Entre de novo.', 401)
  }

  // 2. Confirma no banco que quem chama é administrador ativo.
  //    O cliente administrador só é criado depois desta checagem.
  const administrador = createClient(url, segredo, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: perfil, error: erroPerfil } = await administrador
    .from('perfis')
    .select('id, papel, ativo')
    .eq('id', quemChama.id)
    .maybeSingle()

  if (erroPerfil) {
    console.error('Falha ao ler perfis:', erroPerfil.code, erroPerfil.message)
    console.error('Tipo da chave secreta:', segredo.slice(0, 10))
    return falha('Não foi possível verificar sua conta. Tente de novo.', 500)
  }

  if (!perfil || perfil.papel !== 'admin' || !perfil.ativo) {
    return falha('Só o administrador pode fazer esta ação.', 403)
  }

  // 3. Lê o corpo da requisição.
  let corpo: Record<string, unknown>

  try {
    corpo = (await requisicao.json()) as Record<string, unknown>
  } catch {
    return falha('Não foi possível ler os dados enviados.', 400)
  }

  const acao = texto(corpo.acao)

  // -------------------------------------------------------------------
  // Ação: criar pessoa
  // -------------------------------------------------------------------
  if (acao === 'criar') {
    const nome = texto(corpo.nome)
    const email = texto(corpo.email).toLowerCase()
    const telefone = texto(corpo.telefone)
    const papel = texto(corpo.papel)
    const senha = typeof corpo.senha === 'string' ? corpo.senha : ''

    if (nome.length < 2) {
      return falha('Informe o nome da pessoa.')
    }
    if (!RE_EMAIL.test(email)) {
      return falha('Informe um e-mail válido.')
    }
    if (!PAPEIS_PERMITIDOS.includes(papel)) {
      return falha('Escolha o papel aluno ou personal.')
    }
    if (senha.length < SENHA_MINIMA) {
      return falha(`A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`)
    }

    const { data: criado, error: erroCriacao } = await administrador.auth.admin.createUser({
      email,
      password: senha,
      email_confirm: true,
      user_metadata: { nome, telefone: telefone || null },
    })

    if (erroCriacao || !criado?.user) {
      const mensagem = erroDoAuth(erroCriacao?.message ?? '')
      const status = mensagem.includes('Já existe') ? 409 : 400
      return falha(mensagem, status)
    }

    const id = criado.user.id

    // O gatilho do banco já cria a linha em perfis. Aqui completamos
    // nome, e-mail, telefone e papel.
    const { error: erroPerfilNovo } = await administrador
      .from('perfis')
      .upsert(
        {
          id,
          nome,
          email,
          telefone: telefone || null,
          papel,
          ativo: true,
        },
        { onConflict: 'id' },
      )

    if (erroPerfilNovo) {
      // Desfaz o usuário para não deixar conta sem perfil.
      await administrador.auth.admin.deleteUser(id)
      return falha('Não foi possível salvar o perfil da pessoa.', 500)
    }

    return responder({ ok: true, id, nome, email, papel })
  }

  // -------------------------------------------------------------------
  // Ação: definir ativo
  // -------------------------------------------------------------------
  if (acao === 'definir-ativo') {
    const id = texto(corpo.id)
    const ativo = corpo.ativo

    if (!RE_UUID.test(id)) {
      return falha('Pessoa não encontrada.', 404)
    }
    if (typeof ativo !== 'boolean') {
      return falha('Informe se a pessoa fica ativa ou inativa.', 400)
    }
    if (id === quemChama.id && !ativo) {
      return falha('Você não pode desativar a própria conta.', 400)
    }

    const { error: erroAtualizacao } = await administrador
      .from('perfis')
      .update({ ativo })
      .eq('id', id)

    if (erroAtualizacao) {
      return falha('Não foi possível mudar a situação da pessoa.', 500)
    }

    const { error: erroBan } = await administrador.auth.admin.updateUserById(id, {
      ban_duration: ativo ? 'none' : BANIMENTO,
    })

    if (erroBan) {
      // Volta atrás para o banco e o Auth não ficarem diferentes.
      await administrador.from('perfis').update({ ativo: !ativo }).eq('id', id)
      return falha(erroDoAuth(erroBan.message ?? ''), 500)
    }

    return responder({ ok: true, id, ativo })
  }

  // -------------------------------------------------------------------
  // Ação: redefinir senha
  // -------------------------------------------------------------------
  if (acao === 'redefinir-senha') {
    const id = texto(corpo.id)
    const novaSenha = typeof corpo.senha === 'string' ? corpo.senha : ''

    if (!RE_UUID.test(id)) {
      return falha('Pessoa não encontrada.', 404)
    }
    if (novaSenha.length < SENHA_MINIMA) {
      return falha(`A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`)
    }

    const { error: erroSenha } = await administrador.auth.admin.updateUserById(id, {
      password: novaSenha,
    })

    if (erroSenha) {
      return falha(erroDoAuth(erroSenha.message ?? ''), 400)
    }

    return responder({ ok: true, id })
  }

  return falha('Ação desconhecida.', 400)
})

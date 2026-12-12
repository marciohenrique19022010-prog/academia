import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { supabase } from './supabase'

const ContextoAuth = createContext(null)

export function traduzirErroDeAuth(erro) {
  const texto = String(erro?.message || '').toLowerCase()
  const codigo = String(erro?.code || '')

  if (texto.includes('invalid login credentials') || codigo === 'invalid_credentials') {
    return 'E-mail ou senha incorretos.'
  }
  if (texto.includes('email not confirmed') || codigo === 'email_not_confirmed') {
    return 'Confirme seu e-mail antes de entrar.'
  }
  if (
    texto.includes('too many requests') ||
    texto.includes('rate limit') ||
    erro?.status === 429
  ) {
    return 'Muitas tentativas. Espere um pouco e tente de novo.'
  }
  if (texto.includes('password') && texto.includes('least')) {
    return 'A senha precisa ter pelo menos 6 caracteres.'
  }
  if (texto.includes('failed to fetch') || texto.includes('networkerror')) {
    return 'Sem conexão. Verifique sua internet.'
  }
  return 'Não foi possível concluir. Tente de novo.'
}

export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(null)
  const [sessaoPronta, setSessaoPronta] = useState(false)
  const [perfil, setPerfil] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [mensagem, setMensagem] = useState('')

  // Escuta a sessão do Supabase. Ela vem do armazenamento do navegador,
  // por isso continua valendo depois de fechar e abrir o app.
  useEffect(() => {
    if (!supabase) {
      setSessaoPronta(true)
      setCarregando(false)
      return undefined
    }

    let vivo = true

    supabase.auth.getSession().then(({ data }) => {
      if (!vivo) return
      setSessao(data.session ?? null)
      setSessaoPronta(true)
    })

    const { data } = supabase.auth.onAuthStateChange((_evento, novaSessao) => {
      setSessao(novaSessao ?? null)
      setSessaoPronta(true)
    })

    return () => {
      vivo = false
      data.subscription.unsubscribe()
    }
  }, [])

  // Busca o perfil da tabela perfis. Sem perfil ou inativo: sai da conta.
  useEffect(() => {
    if (!supabase || !sessaoPronta) return undefined

    if (!sessao) {
      setPerfil(null)
      setCarregando(false)
      return undefined
    }

    let vivo = true
    setCarregando(true)

    async function buscarPerfil() {
      const { data, error } = await supabase
        .from('perfis')
        .select('id, nome, telefone, papel, ativo')
        .eq('id', sessao.user.id)
        .maybeSingle()

      if (!vivo) return

      if (error) {
        setPerfil(null)
        setMensagem(
          'Não foi possível carregar seu perfil. Entre de novo em instantes.',
        )
        setCarregando(false)
        await supabase.auth.signOut()
        return
      }

      if (!data) {
        setPerfil(null)
        setMensagem('Seu perfil não foi encontrado. Fale com a academia.')
        setCarregando(false)
        await supabase.auth.signOut()
        return
      }

      if (!data.ativo) {
        setPerfil(null)
        setMensagem('Sua conta está inativa. Fale com a academia.')
        setCarregando(false)
        await supabase.auth.signOut()
        return
      }

      setPerfil(data)
      setCarregando(false)
    }

    buscarPerfil()

    return () => {
      vivo = false
    }
  }, [sessao, sessaoPronta])

  const entrar = useCallback(async (email, senha) => {
    if (!supabase) {
      return { erro: 'O app não está configurado. Fale com a academia.' }
    }

    setMensagem('')

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: senha,
    })

    if (error) {
      return { erro: traduzirErroDeAuth(error) }
    }

    return {}
  }, [])

  const sair = useCallback(async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setPerfil(null)
    setMensagem('')
  }, [])

  const recuperarSenha = useCallback(async (email) => {
    if (!supabase) {
      return { erro: 'O app não está configurado. Fale com a academia.' }
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    })

    if (error) {
      return { erro: traduzirErroDeAuth(error) }
    }

    return {}
  }, [])

  const redefinirSenha = useCallback(async (novaSenha) => {
    if (!supabase) {
      return { erro: 'O app não está configurado. Fale com a academia.' }
    }

    const { error } = await supabase.auth.updateUser({ password: novaSenha })

    if (error) {
      return { erro: traduzirErroDeAuth(error) }
    }

    return {}
  }, [])

  const limparMensagem = useCallback(() => setMensagem(''), [])

  const valor = useMemo(
    () => ({
      sessao,
      usuario: sessao?.user ?? null,
      perfil,
      carregando: carregando || !sessaoPronta,
      mensagem,
      limparMensagem,
      entrar,
      sair,
      recuperarSenha,
      redefinirSenha,
    }),
    [
      sessao,
      perfil,
      carregando,
      sessaoPronta,
      mensagem,
      limparMensagem,
      entrar,
      sair,
      recuperarSenha,
      redefinirSenha,
    ],
  )

  return <ContextoAuth.Provider value={valor}>{children}</ContextoAuth.Provider>
}

export function useAuth() {
  const contexto = useContext(ContextoAuth)

  if (!contexto) {
    throw new Error('useAuth precisa ficar dentro de AuthProvider.')
  }

  return contexto
}

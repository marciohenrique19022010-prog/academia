import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Botao from '../components/Botao'
import Campo from '../components/Campo'
import { useAuth } from '../lib/auth'
import { INICIO_POR_PERFIL } from '../lib/sessao'
import './Auth.css'

export default function Entrar() {
  const { entrar, perfil, mensagem, limparMensagem } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  const avisoDeRota = location.state?.aviso || ''

  // Já está logado: vai para a área do papel.
  useEffect(() => {
    if (perfil) {
      navigate(INICIO_POR_PERFIL[perfil.papel], { replace: true })
    }
  }, [perfil, navigate])

  async function aoEnviar(evento) {
    evento.preventDefault()
    setErro('')
    limparMensagem()

    if (!email.trim() || !senha) {
      setErro('Preencha o e-mail e a senha.')
      return
    }

    setEnviando(true)
    const resultado = await entrar(email.trim(), senha)
    setEnviando(false)

    if (resultado.erro) {
      setErro(resultado.erro)
    }
  }

  const aviso = erro || mensagem

  return (
    <main className="auth">
      <div className="auth__marca">
        <img
          className="auth__logo"
          src="/logo-preta.png"
          alt="Evolution"
          width="200"
          height="200"
        />
        <p className="auth__lema">Treine. Evolua. Repita.</p>
      </div>

      <section className="auth__cartao">
        <h1 className="auth__titulo">Entrar</h1>

        {aviso ? (
          <p className="auth__aviso auth__aviso--erro" role="alert">
            {aviso}
          </p>
        ) : null}

        {!aviso && avisoDeRota ? (
          <p className="auth__aviso" role="status">
            {avisoDeRota}
          </p>
        ) : null}

        <form className="auth__form" onSubmit={aoEnviar} noValidate>
          <Campo
            rotulo="E-mail"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="voce@email.com"
            value={email}
            onChange={(evento) => setEmail(evento.target.value)}
          />

          <Campo rotulo="Senha">
            <div className="auth__senha">
              <input
                className="campo__controle"
                type={mostrarSenha ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Sua senha"
                value={senha}
                onChange={(evento) => setSenha(evento.target.value)}
              />
              <button
                type="button"
                className="auth__olho"
                onClick={() => setMostrarSenha((valor) => !valor)}
                aria-pressed={mostrarSenha}
              >
                {mostrarSenha ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </Campo>

          <Botao type="submit" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </Botao>
        </form>

        <div className="auth__links">
          <Link className="auth__link" to="/esqueci-senha">
            Esqueci minha senha
          </Link>
        </div>
      </section>
    </main>
  )
}

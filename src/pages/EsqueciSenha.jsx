import { useState } from 'react'
import { Link } from 'react-router-dom'
import Botao from '../components/Botao'
import Campo from '../components/Campo'
import { useAuth } from '../lib/auth'
import './Auth.css'

export default function EsqueciSenha() {
  const { recuperarSenha } = useAuth()

  const [email, setEmail] = useState('')
  const [erro, setErro] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function aoEnviar(evento) {
    evento.preventDefault()
    setErro('')

    if (!email.trim()) {
      setErro('Digite o e-mail da sua conta.')
      return
    }

    setEnviando(true)
    const resultado = await recuperarSenha(email.trim())
    setEnviando(false)

    if (resultado.erro) {
      setErro(resultado.erro)
      return
    }

    setEnviado(true)
  }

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
      </div>

      <section className="auth__cartao">
        <h1 className="auth__titulo">Esqueci minha senha</h1>

        {enviado ? (
          <>
            <p className="auth__texto" role="status">
              Se este e-mail estiver cadastrado, você vai receber um link para
              criar uma nova senha. Olhe também a caixa de spam.
            </p>
            <Link className="auth__link" to="/entrar">
              Voltar para o login
            </Link>
          </>
        ) : (
          <>
            <p className="auth__texto">
              Digite o e-mail da sua conta. Vamos enviar um link para você criar
              uma nova senha.
            </p>

            {erro ? (
              <p className="auth__aviso auth__aviso--erro" role="alert">
                {erro}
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

              <Botao type="submit" disabled={enviando}>
                {enviando ? 'Enviando…' : 'Enviar link'}
              </Botao>
            </form>

            <div className="auth__links">
              <Link className="auth__link" to="/entrar">
                Voltar para o login
              </Link>
            </div>
          </>
        )}
      </section>
    </main>
  )
}

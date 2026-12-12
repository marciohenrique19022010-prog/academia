import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Botao from '../components/Botao'
import Campo from '../components/Campo'
import Carregando from '../components/Carregando'
import { useAuth } from '../lib/auth'
import './Auth.css'

export default function RedefinirSenha() {
  const { carregando, sessao, redefinirSenha, sair } = useAuth()
  const navigate = useNavigate()

  const [senha, setSenha] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function aoEnviar(evento) {
    evento.preventDefault()
    setErro('')

    if (senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.')
      return
    }

    if (senha !== confirmar) {
      setErro('As duas senhas não são iguais.')
      return
    }

    setEnviando(true)
    const resultado = await redefinirSenha(senha)
    setEnviando(false)

    if (resultado.erro) {
      setErro(resultado.erro)
      return
    }

    await sair()
    navigate('/entrar', {
      replace: true,
      state: { aviso: 'Senha criada. Entre com a nova senha.' },
    })
  }

  if (carregando) {
    return (
      <main className="auth">
        <Carregando texto="Verificando o link…" />
      </main>
    )
  }

  // Sem sessão: o link venceu, já foi usado ou foi aberto em outro navegador.
  if (!sessao) {
    return (
      <main className="auth">
        <section className="auth__cartao">
          <h1 className="auth__titulo">Link inválido</h1>
          <p className="auth__texto">
            Este link venceu ou já foi usado. Peça um novo para criar a senha.
          </p>
          <Link className="auth__link" to="/esqueci-senha">
            Pedir um novo link
          </Link>
        </section>
      </main>
    )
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
        <h1 className="auth__titulo">Nova senha</h1>
        <p className="auth__texto">
          Escolha uma senha com pelo menos 6 caracteres.
        </p>

        {erro ? (
          <p className="auth__aviso auth__aviso--erro" role="alert">
            {erro}
          </p>
        ) : null}

        <form className="auth__form" onSubmit={aoEnviar} noValidate>
          <Campo rotulo="Nova senha">
            <div className="auth__senha">
              <input
                className="campo__controle"
                type={mostrarSenha ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Nova senha"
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

          <Campo
            rotulo="Repita a nova senha"
            type={mostrarSenha ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Repita a senha"
            value={confirmar}
            onChange={(evento) => setConfirmar(evento.target.value)}
          />

          <Botao type="submit" disabled={enviando}>
            {enviando ? 'Salvando…' : 'Salvar nova senha'}
          </Botao>
        </form>

        <div className="auth__links">
          <Link className="auth__link" to="/entrar">
            Voltar para o login
          </Link>
        </div>
      </section>
    </main>
  )
}

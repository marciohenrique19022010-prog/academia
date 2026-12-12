import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Botao from '../components/Botao'
import Cabecalho from '../components/Cabecalho'
import Campo from '../components/Campo'
import Carregando from '../components/Carregando'
import Cartao from '../components/Cartao'
import { useAuth } from '../lib/auth'
import {
  SENHA_MINIMA,
  buscarPessoa,
  copiarTexto,
  dataCurta,
  gerarSenha,
  redefinirSenhaDe,
  rotuloPapel,
  salvarContato,
  situacaoPessoa,
  definirAtivo,
} from '../lib/pessoas'
import './Pessoas.css'

export default function PessoaDetalhe() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { perfil: perfilLogado } = useAuth()

  const [pessoa, setPessoa] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState('')

  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [salvandoDados, setSalvandoDados] = useState(false)
  const [aviso, setAviso] = useState('')
  const [erro, setErro] = useState('')

  // null | 'ativar' | 'desativar'
  const [confirmacao, setConfirmacao] = useState(null)
  const [mudandoSituacao, setMudandoSituacao] = useState(false)

  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(true)
  const [salvandoSenha, setSalvandoSenha] = useState(false)

  const carregar = useCallback(async () => {
    setCarregando(true)
    const { dados, erro: falhou } = await buscarPessoa(id)

    if (falhou) {
      setErroCarga(falhou)
      setPessoa(null)
    } else {
      setErroCarga('')
      setPessoa(dados)
      setNome(dados.nome || '')
      setTelefone(dados.telefone || '')
    }

    setCarregando(false)
  }, [id])

  useEffect(() => {
    carregar()
  }, [carregar])

  function limparMensagens() {
    setAviso('')
    setErro('')
  }

  async function salvar(evento) {
    evento.preventDefault()
    limparMensagens()
    setSalvandoDados(true)

    const resposta = await salvarContato(id, { nome, telefone })

    setSalvandoDados(false)

    if (resposta.erro) {
      setErro(resposta.erro)
      return
    }

    setAviso('Dados salvos.')
    carregar()
  }

  async function mudarSituacao(novoAtivo) {
    limparMensagens()
    setMudandoSituacao(true)

    const resposta = await definirAtivo(id, novoAtivo)

    setMudandoSituacao(false)
    setConfirmacao(null)

    if (resposta.erro) {
      setErro(resposta.erro)
      return
    }

    setAviso(novoAtivo ? 'Pessoa ativada.' : 'Pessoa desativada.')
    carregar()
  }

  async function mudarSenha(evento) {
    evento.preventDefault()
    limparMensagens()
    setSalvandoSenha(true)

    const resposta = await redefinirSenhaDe(id, senha)

    setSalvandoSenha(false)

    if (resposta.erro) {
      setErro(resposta.erro)
      return
    }

    setSenha('')
    setAviso('Senha redefinida. Entregue a nova senha para a pessoa.')
  }

  async function copiarSenha() {
    const ok = await copiarTexto(senha)
    setAviso(
      ok
        ? 'Senha copiada.'
        : 'Não foi possível copiar. Selecione a senha e copie.',
    )
  }

  const souEu = Boolean(perfilLogado && pessoa && perfilLogado.id === pessoa.id)

  return (
    <>
      <button
        type="button"
        className="pessoas__voltar"
        onClick={() => navigate('/admin/pessoas')}
      >
        ← Pessoas
      </button>

      <Cabecalho titulo={pessoa?.nome || 'Pessoa'} />

      {carregando && !pessoa ? <Carregando texto="Carregando pessoa…" /> : null}

      {erroCarga ? (
        <div className="pessoas__acoes">
          <p className="pessoas__aviso pessoas__aviso--erro" role="alert">
            {erroCarga}
          </p>
          <Botao variante="secundario" onClick={() => navigate('/admin/pessoas')}>
            Voltar para a lista
          </Botao>
        </div>
      ) : null}

      {pessoa ? (
        <>
          {aviso ? (
            <p className="pessoas__aviso pessoas__aviso--sucesso" role="status">
              {aviso}
            </p>
          ) : null}
          {erro ? (
            <p className="pessoas__aviso pessoas__aviso--erro" role="alert">
              {erro}
            </p>
          ) : null}

          <Cartao className="pessoas__bloco">
            <div className="pessoas__linha-acoes">
              <span className="etiqueta">{rotuloPapel(pessoa.papel)}</span>
              <span
                className={`etiqueta ${
                  pessoa.ativo ? 'etiqueta--ativa' : 'etiqueta--inativa'
                }`}
              >
                {situacaoPessoa(pessoa.ativo)}
              </span>
            </div>

            <div className="pessoas__dados">
              <span>
                <strong>E-mail:</strong> {pessoa.email || 'Sem e-mail'}
              </span>
              <span>
                <strong>Cadastro:</strong> {dataCurta(pessoa.criado_em)}
              </span>
            </div>
          </Cartao>

          <Cartao className="pessoas__bloco">
            <h2 className="pessoas__titulo-bloco">Dados</h2>

            <form className="pessoas__form" onSubmit={salvar} noValidate>
              <Campo
                rotulo="Nome"
                value={nome}
                onChange={(evento) => setNome(evento.target.value)}
                autoComplete="name"
              />
              <Campo
                rotulo="Telefone"
                type="tel"
                value={telefone}
                onChange={(evento) => setTelefone(evento.target.value)}
                autoComplete="tel"
                inputMode="tel"
              />
              <Botao type="submit" disabled={salvandoDados}>
                {salvandoDados ? 'Salvando…' : 'Salvar dados'}
              </Botao>
            </form>
          </Cartao>

          <Cartao className="pessoas__bloco">
            <h2 className="pessoas__titulo-bloco">Situação</h2>

            {souEu ? (
              <p className="pessoas__dica">
                Você não pode desativar a própria conta. Peça para outro
                administrador fazer isso.
              </p>
            ) : null}

            {confirmacao ? (
              <>
                <p className="pessoas__dica">
                  {confirmacao === 'desativar'
                    ? `Desativar ${pessoa.nome}? A pessoa não vai conseguir entrar no app.`
                    : `Ativar ${pessoa.nome}? A pessoa volta a entrar no app.`}
                </p>
                <div className="pessoas__linha-acoes">
                  <Botao
                    onClick={() => mudarSituacao(confirmacao === 'ativar')}
                    disabled={mudandoSituacao}
                  >
                    {mudandoSituacao ? 'Salvando…' : 'Sim, confirmar'}
                  </Botao>
                  <Botao
                    variante="secundario"
                    onClick={() => setConfirmacao(null)}
                    disabled={mudandoSituacao}
                  >
                    Cancelar
                  </Botao>
                </div>
              </>
            ) : (
              <Botao
                variante="secundario"
                disabled={souEu || mudandoSituacao}
                onClick={() => {
                  limparMensagens()
                  setConfirmacao(pessoa.ativo ? 'desativar' : 'ativar')
                }}
              >
                {pessoa.ativo ? 'Desativar pessoa' : 'Ativar pessoa'}
              </Botao>
            )}
          </Cartao>

          <Cartao className="pessoas__bloco">
            <h2 className="pessoas__titulo-bloco">Redefinir senha</h2>
            <p className="pessoas__dica">
              A pessoa entra com esta senha. Peça para ela trocar depois.
            </p>

            <form className="pessoas__form" onSubmit={mudarSenha} noValidate>
              <Campo
                rotulo="Nova senha"
                id="nova-senha"
                erro={
                  senha && senha.length < SENHA_MINIMA
                    ? `Use pelo menos ${SENHA_MINIMA} caracteres.`
                    : undefined
                }
              >
                <div className="pessoas__campo-senha">
                  <input
                    id="nova-senha"
                    className="campo__controle"
                    type={mostrarSenha ? 'text' : 'password'}
                    value={senha}
                    onChange={(evento) => setSenha(evento.target.value)}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="pessoas__olho"
                    onClick={() => setMostrarSenha((valor) => !valor)}
                  >
                    {mostrarSenha ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
              </Campo>

              <div className="pessoas__linha-acoes">
                <Botao
                  variante="secundario"
                  disabled={salvandoSenha}
                  onClick={() => {
                    setSenha(gerarSenha())
                    setMostrarSenha(true)
                  }}
                >
                  Gerar senha
                </Botao>
                <Botao variante="secundario" onClick={copiarSenha} disabled={!senha}>
                  Copiar
                </Botao>
              </div>

              <Botao type="submit" disabled={salvandoSenha}>
                {salvandoSenha ? 'Salvando…' : 'Redefinir senha'}
              </Botao>
            </form>
          </Cartao>
        </>
      ) : null}
    </>
  )
}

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
import {
  diaDoMes,
  formatarData,
  formatarReais,
  hoje,
  somarDias,
  valorParaCampo,
} from '../lib/formato'
import { cancelarMatricula, criarMatricula, listarMatriculasDoAluno } from '../lib/matriculas'
import { listarPlanos } from '../lib/planos'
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

  // Matrículas do aluno
  const [matriculas, setMatriculas] = useState([])
  const [planos, setPlanos] = useState([])
  const [carregandoMatriculas, setCarregandoMatriculas] = useState(false)
  const [erroMatriculas, setErroMatriculas] = useState('')
  const [formMatricula, setFormMatricula] = useState(null)
  const [salvandoMatricula, setSalvandoMatricula] = useState(false)
  const [erroMatricula, setErroMatricula] = useState('')
  const [confirmandoCancelamento, setConfirmandoCancelamento] = useState(false)
  const [cancelando, setCancelando] = useState(false)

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

  const carregarMatriculas = useCallback(async () => {
    setCarregandoMatriculas(true)
    setErroMatriculas('')

    const [respostaMatriculas, respostaPlanos] = await Promise.all([
      listarMatriculasDoAluno(id),
      listarPlanos(),
    ])

    if (respostaMatriculas.erro) {
      setErroMatriculas(respostaMatriculas.erro)
      setMatriculas([])
    } else {
      setMatriculas(respostaMatriculas.dados)
    }

    setPlanos(respostaPlanos.erro ? [] : respostaPlanos.dados.filter((plano) => plano.ativo))
    setCarregandoMatriculas(false)
  }, [id])

  const eAluno = pessoa?.papel === 'aluno'

  useEffect(() => {
    if (eAluno) carregarMatriculas()
  }, [eAluno, carregarMatriculas])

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

  const matriculaAtual = matriculas.find((item) => item.status === 'ativa') || null
  const planoDaMatriculaAtual =
    matriculaAtual && planos.find((plano) => plano.id === matriculaAtual.plano_id)

  function abrirFormulario(inicio) {
    const plano = planoDaMatriculaAtual || planos[0]
    const dataInicio = inicio || hoje()

    setErroMatricula('')
    setFormMatricula({
      planoId: plano?.id || '',
      inicio: dataInicio,
      valor: plano ? valorParaCampo(plano.valor) : '',
      diaVencimento: String(diaDoMes(dataInicio)),
    })
  }

  function trocarPlano(planoId) {
    const plano = planos.find((item) => item.id === planoId)

    setFormMatricula((atual) => ({
      ...atual,
      planoId,
      valor: plano ? valorParaCampo(plano.valor) : atual.valor,
    }))
  }

  async function salvarMatricula(evento) {
    evento.preventDefault()
    setErroMatricula('')
    setSalvandoMatricula(true)

    const resposta = await criarMatricula({
      alunoId: id,
      planoId: formMatricula.planoId,
      inicio: formMatricula.inicio,
      valor: formMatricula.valor,
      diaVencimento: formMatricula.diaVencimento,
    })

    setSalvandoMatricula(false)

    if (resposta.erro) {
      setErroMatricula(resposta.erro)
      return
    }

    setFormMatricula(null)
    setAviso('Matrícula criada.')
    carregarMatriculas()
  }

  async function cancelarMatriculaAtual() {
    setErro('')
    setCancelando(true)

    const resposta = await cancelarMatricula(matriculaAtual.id)

    setCancelando(false)
    setConfirmandoCancelamento(false)

    if (resposta.erro) {
      setErro(resposta.erro)
      return
    }

    setAviso('Matrícula cancelada.')
    carregarMatriculas()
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

          {eAluno ? (
            <Cartao className="pessoas__bloco">
              <h2 className="pessoas__titulo-bloco">Matrícula</h2>

              {erroMatriculas ? (
                <>
                  <p className="pessoas__aviso pessoas__aviso--erro" role="alert">
                    {erroMatriculas}
                  </p>
                  <Botao variante="secundario" onClick={carregarMatriculas}>
                    Tentar de novo
                  </Botao>
                </>
              ) : null}

              {carregandoMatriculas ? <Carregando texto="Carregando matrículas…" /> : null}

              {!carregandoMatriculas && !erroMatriculas ? (
                <>
                  {matriculaAtual ? (
                    <div className="pessoas__dados">
                      <span>
                        <strong>Plano:</strong>{' '}
                        {matriculaAtual.plano?.nome || 'Plano removido'}
                      </span>
                      <span>
                        <strong>Início:</strong> {formatarData(matriculaAtual.inicio)}
                      </span>
                      <span>
                        <strong>Fim:</strong> {formatarData(matriculaAtual.fim)}
                      </span>
                      <span>
                        <strong>Situação:</strong>{' '}
                        {matriculaAtual.status === 'ativa' ? 'Ativa' : 'Vencida'}
                      </span>
                    </div>
                  ) : (
                    <p className="pessoas__dica">
                      Este aluno não tem matrícula ativa. Crie uma nova matrícula para
                      gerar as mensalidades.
                    </p>
                  )}

                  {!formMatricula ? (
                    <div className="pessoas__linha-acoes">
                      {matriculaAtual ? (
                        <Botao
                          variante="secundario"
                          onClick={() => abrirFormulario(somarDias(matriculaAtual.fim, 1))}
                        >
                          Renovar
                        </Botao>
                      ) : null}
                      <Botao onClick={() => abrirFormulario(null)}>
                        Nova matrícula
                      </Botao>
                    </div>
                  ) : null}

                  {matriculaAtual && !formMatricula ? (
                    <>
                      {confirmandoCancelamento ? (
                        <>
                          <p className="pessoas__dica">
                            Cancelar a matrícula atual de {pessoa.nome}? As mensalidades
                            pendentes também são canceladas. As pagas não mudam.
                          </p>
                          <div className="pessoas__linha-acoes">
                            <Botao onClick={cancelarMatriculaAtual} disabled={cancelando}>
                              {cancelando ? 'Salvando…' : 'Sim, cancelar'}
                            </Botao>
                            <Botao
                              variante="secundario"
                              onClick={() => setConfirmandoCancelamento(false)}
                              disabled={cancelando}
                            >
                              Voltar
                            </Botao>
                          </div>
                        </>
                      ) : (
                        <Botao
                          variante="fantasma"
                          onClick={() => {
                            limparMensagens()
                            setConfirmandoCancelamento(true)
                          }}
                        >
                          Cancelar matrícula
                        </Botao>
                      )}
                    </>
                  ) : null}

                  {formMatricula ? (
                    <form className="pessoas__form" onSubmit={salvarMatricula} noValidate>
                      <h3 className="pessoas__subtitulo-bloco">
                        {matriculaAtual ? 'Renovação' : 'Nova matrícula'}
                      </h3>

                      {planos.length === 0 ? (
                        <p className="pessoas__aviso pessoas__aviso--erro">
                          Nenhum plano ativo. Crie ou reative um plano em Planos.
                        </p>
                      ) : (
                        <Campo rotulo="Plano">
                          <select
                            className="campo__controle"
                            value={formMatricula.planoId}
                            onChange={(evento) => trocarPlano(evento.target.value)}
                          >
                            {planos.map((plano) => (
                              <option key={plano.id} value={plano.id}>
                                {plano.nome} · {formatarReais(plano.valor)} ·{' '}
                                {plano.duracao_meses}{' '}
                                {plano.duracao_meses === 1 ? 'mês' : 'meses'}
                              </option>
                            ))}
                          </select>
                        </Campo>
                      )}

                      <Campo
                        rotulo="Data de início"
                        type="date"
                        value={formMatricula.inicio}
                        onChange={(evento) =>
                          setFormMatricula((atual) => ({
                            ...atual,
                            inicio: evento.target.value,
                          }))
                        }
                        required
                      />

                      <Campo
                        rotulo="Valor mensal (R$)"
                        type="text"
                        inputMode="decimal"
                        value={formMatricula.valor}
                        onChange={(evento) =>
                          setFormMatricula((atual) => ({
                            ...atual,
                            valor: evento.target.value,
                          }))
                        }
                        required
                      />

                      <Campo rotulo="Dia de vencimento">
                        <input
                          className="campo__controle"
                          type="number"
                          inputMode="numeric"
                          min="1"
                          max="31"
                          value={formMatricula.diaVencimento}
                          onChange={(evento) =>
                            setFormMatricula((atual) => ({
                              ...atual,
                              diaVencimento: evento.target.value,
                            }))
                          }
                          required
                        />
                      </Campo>

                      <p className="pessoas__dica">
                        O sistema cria uma mensalidade por mês de duração do plano.
                      </p>

                      {erroMatricula ? (
                        <p className="pessoas__aviso pessoas__aviso--erro" role="alert">
                          {erroMatricula}
                        </p>
                      ) : null}

                      <div className="pessoas__linha-acoes">
                        <Botao type="submit" disabled={salvandoMatricula}>
                          {salvandoMatricula ? 'Salvando…' : 'Salvar matrícula'}
                        </Botao>
                        <Botao
                          variante="secundario"
                          onClick={() => {
                            setFormMatricula(null)
                            setErroMatricula('')
                          }}
                          disabled={salvandoMatricula}
                        >
                          Cancelar
                        </Botao>
                      </div>
                    </form>
                  ) : null}

                  {matriculas.length > 0 ? (
                    <div className="pessoas__historico">
                      <h3 className="pessoas__subtitulo-bloco">Histórico</h3>
                      <ul className="pessoas__lista-simples">
                        {matriculas.map((item) => (
                          <li key={item.id} className="historico-matricula">
                            <span className="historico-matricula__texto">
                              <span>{item.plano?.nome || 'Plano removido'}</span>
                              <span className="historico-matricula__datas">
                                {formatarData(item.inicio)} a {formatarData(item.fim)}
                              </span>
                            </span>
                            <span
                              className={`pessoas__situacao pessoas__situacao--${item.status}`}
                            >
                              {item.status === 'ativa'
                                ? 'Ativa'
                                : item.status === 'cancelada'
                                  ? 'Cancelada'
                                  : 'Vencida'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </>
              ) : null}
            </Cartao>
          ) : null}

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

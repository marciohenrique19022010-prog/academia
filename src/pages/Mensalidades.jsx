import { useCallback, useEffect, useMemo, useState } from 'react'
import Botao from '../components/Botao'
import Cabecalho from '../components/Cabecalho'
import Campo from '../components/Campo'
import Carregando from '../components/Carregando'
import Cartao from '../components/Cartao'
import EstadoVazio from '../components/EstadoVazio'
import {
  FILTROS_MENSALIDADES,
  FORMAS_PAGAMENTO,
  desfazerPagamento,
  listarMensalidadesDoMes,
  marcarComoPaga,
  resumoDoMes,
  rotuloSituacao,
} from '../lib/mensalidades'
import { formatarData, formatarReais, hoje, mesDeHoje, nomeDoMes } from '../lib/formato'
import './Mensalidades.css'

export default function Mensalidades() {
  const [mes, setMes] = useState(mesDeHoje())
  const [filtro, setFiltro] = useState('todas')
  const [busca, setBusca] = useState('')

  const [mensalidades, setMensalidades] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState('')

  // null = lista; objeto = detalhe da mensalidade
  const [selecionada, setSelecionada] = useState(null)
  const [dataPagamento, setDataPagamento] = useState(hoje())
  const [forma, setForma] = useState(FORMAS_PAGAMENTO[0])
  const [salvando, setSalvando] = useState(false)
  const [confirmandoDesfazer, setConfirmandoDesfazer] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')

  const carregar = useCallback(async () => {
    setCarregando(true)
    const { dados, erro: falhou } = await listarMensalidadesDoMes(mes)

    if (falhou) {
      setErroCarga(falhou)
      setMensalidades([])
    } else {
      setErroCarga('')
      setMensalidades(dados)
    }

    setCarregando(false)
  }, [mes])

  useEffect(() => {
    carregar()
  }, [carregar])

  const resumo = useMemo(() => resumoDoMes(mensalidades), [mensalidades])

  const listaFiltrada = useMemo(() => {
    const termo = busca.trim().toLowerCase()

    return mensalidades.filter((item) => {
      if (filtro === 'pendentes' && item.situacao !== 'pendente') return false
      if (filtro === 'atrasadas' && item.situacao !== 'atrasada') return false
      if (filtro === 'pagas' && item.situacao !== 'paga') return false
      if (!termo) return true
      return item.aluno_nome.toLowerCase().includes(termo)
    })
  }, [mensalidades, filtro, busca])

  function abrir(item) {
    setSelecionada(item)
    setDataPagamento(hoje())
    setForma(FORMAS_PAGAMENTO[0])
    setConfirmandoDesfazer(false)
    setErro('')
    setAviso('')
  }

  async function pagar(evento) {
    evento.preventDefault()
    setErro('')
    setSalvando(true)

    const resposta = await marcarComoPaga(selecionada.id, {
      data: dataPagamento,
      forma,
    })

    setSalvando(false)

    if (resposta.erro) {
      setErro(resposta.erro)
      return
    }

    setSelecionada(null)
    setAviso('Pagamento registrado.')
    carregar()
  }

  async function desfazer() {
    setErro('')
    setSalvando(true)

    const resposta = await desfazerPagamento(selecionada.id)

    setSalvando(false)
    setConfirmandoDesfazer(false)

    if (resposta.erro) {
      setErro(resposta.erro)
      return
    }

    setSelecionada(null)
    setAviso('Pagamento desfeito. A mensalidade voltou para pendente.')
    carregar()
  }

  return (
    <>
      <Cabecalho titulo="Mensalidades" subtitulo={nomeDoMes(mes)} />

      {selecionada ? (
        <>
          <button
            type="button"
            className="mensalidades__voltar"
            onClick={() => setSelecionada(null)}
          >
            ← Mensalidades
          </button>

          <Cartao className="mensalidades__bloco">
            <div className="mensalidades__linha-acoes">
              <span className={`mensalidade__etiqueta mensalidade__etiqueta--${selecionada.situacao}`}>
                {rotuloSituacao(selecionada.situacao)}
              </span>
            </div>

            <div className="mensalidades__dados">
              <span>
                <strong>Aluno:</strong> {selecionada.aluno_nome}
              </span>
              <span>
                <strong>Vencimento:</strong> {formatarData(selecionada.vencimento)}
              </span>
              <span>
                <strong>Valor:</strong> {formatarReais(selecionada.valor)}
              </span>
              {selecionada.pago_em ? (
                <span>
                  <strong>Pago em:</strong>{' '}
                  {formatarData(String(selecionada.pago_em).slice(0, 10))}
                </span>
              ) : null}
              {selecionada.forma_pagamento ? (
                <span>
                  <strong>Forma:</strong> {selecionada.forma_pagamento}
                </span>
              ) : null}
            </div>

            {erro ? (
              <p className="mensalidades__aviso mensalidades__aviso--erro" role="alert">
                {erro}
              </p>
            ) : null}

            {selecionada.situacao === 'paga' ? (
              confirmandoDesfazer ? (
                <>
                  <p className="mensalidades__dica">
                    Desfazer o pagamento de {selecionada.aluno_nome}? A mensalidade
                    volta para pendente.
                  </p>
                  <div className="mensalidades__acoes">
                    <Botao onClick={desfazer} disabled={salvando}>
                      {salvando ? 'Salvando…' : 'Sim, desfazer'}
                    </Botao>
                    <Botao
                      variante="secundario"
                      onClick={() => setConfirmandoDesfazer(false)}
                      disabled={salvando}
                    >
                      Cancelar
                    </Botao>
                  </div>
                </>
              ) : (
                <Botao
                  variante="secundario"
                  onClick={() => {
                    setErro('')
                    setConfirmandoDesfazer(true)
                  }}
                >
                  Desfazer pagamento
                </Botao>
              )
            ) : selecionada.situacao === 'cancelada' ? (
              <p className="mensalidades__dica">
                Esta mensalidade foi cancelada com a matrícula. Não há o que pagar.
              </p>
            ) : (
              <form className="mensalidades__form" onSubmit={pagar} noValidate>
                <Campo
                  rotulo="Data do pagamento"
                  type="date"
                  value={dataPagamento}
                  onChange={(evento) => setDataPagamento(evento.target.value)}
                  required
                />

                <Campo rotulo="Forma de pagamento">
                  <select
                    className="campo__controle"
                    value={forma}
                    onChange={(evento) => setForma(evento.target.value)}
                  >
                    {FORMAS_PAGAMENTO.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </Campo>

                <Botao type="submit" disabled={salvando}>
                  {salvando ? 'Salvando…' : 'Marcar como paga'}
                </Botao>
              </form>
            )}
          </Cartao>
        </>
      ) : (
        <>
          {aviso ? (
            <p className="mensalidades__aviso mensalidades__aviso--sucesso" role="status">
              {aviso}
            </p>
          ) : null}

          <div className="mensalidades__mes">
            <button
              type="button"
              className="mensalidades__seta"
              aria-label="Mês anterior"
              onClick={() => {
                const [ano, numero] = mes.split('-').map(Number)
                const anterior = new Date(Date.UTC(ano, numero - 2, 1))
                setMes(anterior.toISOString().slice(0, 7))
              }}
            >
              ←
            </button>
            <input
              className="mensalidades__campo-mes"
              type="month"
              value={mes}
              onChange={(evento) => {
                if (evento.target.value) setMes(evento.target.value)
              }}
              aria-label="Mês das mensalidades"
            />
            <button
              type="button"
              className="mensalidades__seta"
              aria-label="Próximo mês"
              onClick={() => {
                const [ano, numero] = mes.split('-').map(Number)
                const seguinte = new Date(Date.UTC(ano, numero, 1))
                setMes(seguinte.toISOString().slice(0, 7))
              }}
            >
              →
            </button>
          </div>

          <Cartao className="mensalidades__resumo">
            <div className="mensalidades__resumo-item">
              <span className="mensalidades__resumo-rotulo">A receber</span>
              <span className="mensalidades__resumo-valor">
                {formatarReais(resumo.aReceber)}
              </span>
            </div>
            <div className="mensalidades__resumo-item">
              <span className="mensalidades__resumo-rotulo">Recebido</span>
              <span className="mensalidades__resumo-valor">
                {formatarReais(resumo.recebido)}
              </span>
            </div>
            <div className="mensalidades__resumo-item">
              <span className="mensalidades__resumo-rotulo">Em atraso</span>
              <span className="mensalidades__resumo-valor mensalidades__resumo-valor--erro">
                {formatarReais(resumo.atrasoValor)}
              </span>
              <span className="mensalidades__resumo-nota">
                {resumo.atrasoQuantidade === 1
                  ? '1 mensalidade'
                  : `${resumo.atrasoQuantidade} mensalidades`}
              </span>
            </div>
          </Cartao>

          <Campo
            rotulo="Buscar por aluno"
            type="search"
            placeholder="Digite o nome"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
            className="mensalidades__bloco"
          />

          <div
            className="mensalidades__filtros"
            role="group"
            aria-label="Filtrar mensalidades"
          >
            {FILTROS_MENSALIDADES.map((item) => (
              <button
                key={item.valor}
                type="button"
                className={`mensalidades__filtro${
                  filtro === item.valor ? ' mensalidades__filtro--ativo' : ''
                }`}
                aria-pressed={filtro === item.valor}
                onClick={() => setFiltro(item.valor)}
              >
                {item.rotulo}
              </button>
            ))}
          </div>

          {erroCarga ? (
            <div className="mensalidades__acoes">
              <p className="mensalidades__aviso mensalidades__aviso--erro" role="alert">
                {erroCarga}
              </p>
              <Botao variante="secundario" onClick={carregar}>
                Tentar de novo
              </Botao>
            </div>
          ) : null}

          {carregando ? <Carregando texto="Carregando mensalidades…" /> : null}

          {!carregando && !erroCarga && listaFiltrada.length === 0 ? (
            <EstadoVazio
              titulo={mensalidades.length === 0 ? 'Nada neste mês' : 'Nada encontrado'}
              descricao={
                mensalidades.length === 0
                  ? 'Nenhuma mensalidade vence no mês escolhido. Troque o mês ou crie uma matrícula.'
                  : 'Mude a busca ou o filtro para ver outras mensalidades.'
              }
            />
          ) : null}

          {!carregando && listaFiltrada.length > 0 ? (
            <ul className="mensalidades__lista">
              {listaFiltrada.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="mensalidade"
                    onClick={() => abrir(item)}
                  >
                    <span className="mensalidade__texto">
                      <span className="mensalidade__nome">{item.aluno_nome}</span>
                      <span className="mensalidade__detalhe">
                        {formatarData(item.vencimento)} · {formatarReais(item.valor)}
                      </span>
                    </span>
                    <span
                      className={`mensalidade__etiqueta mensalidade__etiqueta--${item.situacao}`}
                    >
                      {rotuloSituacao(item.situacao)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      )}
    </>
  )
}

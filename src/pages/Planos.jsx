import { useCallback, useEffect, useState } from 'react'
import Botao from '../components/Botao'
import Cabecalho from '../components/Cabecalho'
import Campo from '../components/Campo'
import Carregando from '../components/Carregando'
import Cartao from '../components/Cartao'
import EstadoVazio from '../components/EstadoVazio'
import { formatarReais, lerValor, valorParaCampo } from '../lib/formato'
import { definirAtivoPlano, listarPlanos, salvarPlano } from '../lib/planos'
import './Planos.css'

const FORM_VAZIO = { id: null, nome: '', valor: '', duracaoMeses: '1' }

function rotuloDuracao(meses) {
  const numero = Number(meses)
  return numero === 1 ? '1 mês' : `${numero} meses`
}

export default function Planos() {
  const [planos, setPlanos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState('')

  // 'lista' | 'form'
  const [vista, setVista] = useState('lista')
  const [form, setForm] = useState(FORM_VAZIO)
  const [salvando, setSalvando] = useState(false)
  const [erroForm, setErroForm] = useState('')

  const [alterando, setAlterando] = useState('')
  const [aviso, setAviso] = useState('')
  const [erro, setErro] = useState('')

  const carregar = useCallback(async () => {
    setCarregando(true)
    const { dados, erro: falhou } = await listarPlanos()

    if (falhou) {
      setErroCarga(falhou)
      setPlanos([])
    } else {
      setErroCarga('')
      setPlanos(dados)
    }

    setCarregando(false)
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  function limpar() {
    setAviso('')
    setErro('')
    setErroForm('')
  }

  function abrirNovo() {
    limpar()
    setForm(FORM_VAZIO)
    setVista('form')
  }

  function editar(plano) {
    limpar()
    setForm({
      id: plano.id,
      nome: plano.nome,
      valor: valorParaCampo(plano.valor),
      duracaoMeses: String(plano.duracao_meses),
    })
    setVista('form')
  }

  function fecharFormulario() {
    setVista('lista')
    setErroForm('')
    setForm(FORM_VAZIO)
  }

  async function salvar(evento) {
    evento.preventDefault()
    limpar()
    setSalvando(true)

    const resposta = await salvarPlano(form)

    setSalvando(false)

    if (resposta.erro) {
      setErroForm(resposta.erro)
      return
    }

    setAviso(form.id ? 'Plano atualizado.' : 'Plano criado.')
    setVista('lista')
    setForm(FORM_VAZIO)
    carregar()
  }

  async function alternarSituacao(plano) {
    limpar()
    setAlterando(plano.id)

    const resposta = await definirAtivoPlano(plano.id, !plano.ativo)

    setAlterando('')

    if (resposta.erro) {
      setErro(resposta.erro)
      return
    }

    setAviso(plano.ativo ? 'Plano inativado.' : 'Plano reativado.')
    carregar()
  }

  const valorDoCampo = lerValor(form.valor)
  const duracaoDoCampo = Number(form.duracaoMeses)

  return (
    <>
      <Cabecalho
        titulo="Planos"
        subtitulo={
          planos.length === 1 ? '1 plano cadastrado' : `${planos.length} planos cadastrados`
        }
      />

      {vista === 'lista' ? (
        <>
          <div className="planos__topo">
            <Botao
              className="planos__botao-topo"
              onClick={abrirNovo}
              disabled={carregando}
            >
              Novo plano
            </Botao>
          </div>

          {aviso ? (
            <p className="planos__aviso planos__aviso--sucesso" role="status">
              {aviso}
            </p>
          ) : null}
          {erro ? (
            <p className="planos__aviso planos__aviso--erro" role="alert">
              {erro}
            </p>
          ) : null}

          {erroCarga ? (
            <div className="planos__acoes">
              <p className="planos__aviso planos__aviso--erro" role="alert">
                {erroCarga}
              </p>
              <Botao variante="secundario" onClick={carregar}>
                Tentar de novo
              </Botao>
            </div>
          ) : null}

          {carregando ? <Carregando texto="Carregando planos…" /> : null}

          {!carregando && !erroCarga && planos.length === 0 ? (
            <EstadoVazio
              titulo="Nenhum plano ainda"
              descricao="Crie o primeiro plano para poder matricular alunos."
            >
              <Botao onClick={abrirNovo}>Novo plano</Botao>
            </EstadoVazio>
          ) : null}

          {!carregando && planos.length > 0 ? (
            <ul className="planos__lista">
              {planos.map((plano) => (
                <li key={plano.id} className="planos__item">
                  <Cartao className="plano">
                    <div className="plano__topo">
                      <div className="plano__texto">
                        <p className="plano__nome">{plano.nome}</p>
                        <p className="plano__detalhe">
                          {formatarReais(plano.valor)} por mês ·{' '}
                          {rotuloDuracao(plano.duracao_meses)}
                        </p>
                      </div>
                      <span
                        className={`etiqueta ${
                          plano.ativo ? 'etiqueta--ativa' : 'etiqueta--inativa'
                        }`}
                      >
                        {plano.ativo ? 'Ativo' : 'Inativo'}
                      </span>
                    </div>

                    <div className="plano__acoes">
                      <Botao
                        variante="secundario"
                        className="plano__botao"
                        onClick={() => editar(plano)}
                        disabled={alterando === plano.id}
                      >
                        Editar
                      </Botao>
                      <Botao
                        variante="secundario"
                        className="plano__botao"
                        onClick={() => alternarSituacao(plano)}
                        disabled={alterando === plano.id}
                      >
                        {alterando === plano.id
                          ? 'Salvando…'
                          : plano.ativo
                            ? 'Inativar'
                            : 'Reativar'}
                      </Botao>
                    </div>
                  </Cartao>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}

      {vista === 'form' ? (
        <>
          <button type="button" className="planos__voltar" onClick={fecharFormulario}>
            ← Voltar para a lista
          </button>

          <Cartao className="planos__bloco">
            <h2 className="planos__titulo-bloco">
              {form.id ? 'Editar plano' : 'Novo plano'}
            </h2>

            <form className="planos__form" onSubmit={salvar} noValidate>
              <Campo
                rotulo="Nome do plano"
                value={form.nome}
                onChange={(evento) =>
                  setForm((atual) => ({ ...atual, nome: evento.target.value }))
                }
                placeholder="Mensal, trimestral…"
                required
              />

              <Campo
                rotulo="Valor mensal (R$)"
                type="text"
                inputMode="decimal"
                value={form.valor}
                onChange={(evento) =>
                  setForm((atual) => ({ ...atual, valor: evento.target.value }))
                }
                placeholder="120,00"
                required
              />

              <Campo rotulo="Duração em meses">
                <input
                  className="campo__controle"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  value={form.duracaoMeses}
                  onChange={(evento) =>
                    setForm((atual) => ({
                      ...atual,
                      duracaoMeses: evento.target.value,
                    }))
                  }
                  required
                />
              </Campo>

              {Number.isFinite(valorDoCampo) && duracaoDoCampo > 0 ? (
                <p className="planos__dica">
                  {duracaoDoCampo}{' '}
                  {duracaoDoCampo === 1 ? 'mensalidade' : 'mensalidades'} de{' '}
                  {formatarReais(valorDoCampo)}.
                </p>
              ) : null}

              {erroForm ? (
                <p className="planos__aviso planos__aviso--erro" role="alert">
                  {erroForm}
                </p>
              ) : null}

              <div className="planos__acoes">
                <Botao type="submit" disabled={salvando}>
                  {salvando ? 'Salvando…' : 'Salvar plano'}
                </Botao>
                <Botao
                  variante="fantasma"
                  onClick={fecharFormulario}
                  disabled={salvando}
                >
                  Cancelar
                </Botao>
              </div>
            </form>
          </Cartao>
        </>
      ) : null}
    </>
  )
}

import { useEffect, useState } from 'react'
import Botao from '../components/Botao'
import Cabecalho from '../components/Cabecalho'
import Campo from '../components/Campo'
import Carregando from '../components/Carregando'
import Cartao from '../components/Cartao'
import EstadoVazio from '../components/EstadoVazio'
import { useAuth } from '../lib/auth'
import {
  desativarExercicio,
  listarExercicios,
  salvarExercicio,
} from '../lib/exercicios'
import {
  EQUIPAMENTOS,
  MUSCULOS,
  NIVEIS,
  codigoDoYoutube,
  rotuloEquipamento,
  rotuloMusculo,
  rotuloNivel,
} from '../lib/exercicios-listas'
import './Exercicios.css'

const FORM_VAZIO = {
  id: null,
  nome: '',
  musculoPrincipal: '',
  secundarios: [],
  equipamento: 'peso do corpo',
  nivel: 'iniciante',
  instrucoes: '',
  videoUrl: '',
}

// Alterna as fotos do exercício a cada 800 ms.
// Com prefers-reduced-motion, fica só a primeira foto.
function ImagemExercicio({ imagens, alt, grande = false }) {
  const lista = Array.isArray(imagens) ? imagens.filter(Boolean) : []
  const [indice, setIndice] = useState(0)

  useEffect(() => {
    if (lista.length < 2) return undefined

    const semMovimento = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    if (semMovimento) return undefined

    const relogio = window.setInterval(() => {
      setIndice((atual) => (atual + 1) % lista.length)
    }, 800)

    return () => window.clearInterval(relogio)
  }, [lista.length])

  if (lista.length === 0) {
    return (
      <div
        className={`exercicio__midia${grande ? ' exercicio__midia--grande' : ''}`}
        aria-hidden="true"
      >
        <img className="exercicio__logo" src="/logo-preta.png" alt="" loading="lazy" />
      </div>
    )
  }

  return (
    <div className={`exercicio__midia${grande ? ' exercicio__midia--grande' : ''}`}>
      <img
        className="exercicio__foto"
        src={lista[indice % lista.length]}
        alt={alt}
        loading={grande ? 'eager' : 'lazy'}
      />
    </div>
  )
}

function instrucoesEmLinhas(texto) {
  return String(texto ?? '')
    .split('\n')
    .map((linha) => linha.trim())
    .filter(Boolean)
}

export default function Exercicios() {
  const { perfil } = useAuth()
  const eAdmin = perfil?.papel === 'admin'

  const [busca, setBusca] = useState('')
  const [musculo, setMusculo] = useState('')
  const [equipamento, setEquipamento] = useState('')
  const [nivel, setNivel] = useState('')
  const [soMeus, setSoMeus] = useState(false)

  const [itens, setItens] = useState([])
  const [total, setTotal] = useState(0)
  const [temMais, setTemMais] = useState(false)
  const [pagina, setPagina] = useState(1)
  const [carregando, setCarregando] = useState(true)
  const [carregandoMais, setCarregandoMais] = useState(false)
  const [erroCarga, setErroCarga] = useState('')
  const [versao, setVersao] = useState(0)

  // 'lista' | 'detalhe' | 'form'
  const [vista, setVista] = useState('lista')
  const [selecionado, setSelecionado] = useState(null)
  const [form, setForm] = useState(FORM_VAZIO)
  const [salvando, setSalvando] = useState(false)
  const [erroForm, setErroForm] = useState('')
  const [confirmandoDesativar, setConfirmandoDesativar] = useState(false)
  const [erroAcao, setErroAcao] = useState('')
  const [aviso, setAviso] = useState('')

  const criadoPor = perfil?.id ?? null

  // Busca e filtros rodam no banco. A lista chega de 24 em 24.
  useEffect(() => {
    let ativo = true

    const relogio = window.setTimeout(async () => {
      setCarregando(true)
      setErroCarga('')

      const resposta = await listarExercicios({
        busca,
        musculo,
        equipamento,
        nivel,
        soMeus,
        criadoPor,
        pagina: 1,
      })

      if (!ativo) return

      if (resposta.erro) {
        setErroCarga(resposta.erro)
        setItens([])
        setTotal(0)
        setTemMais(false)
      } else {
        setItens(resposta.dados)
        setTotal(resposta.total)
        setTemMais(resposta.temMais)
        setPagina(1)
      }

      setCarregando(false)
    }, 300)

    return () => {
      ativo = false
      window.clearTimeout(relogio)
    }
  }, [busca, musculo, equipamento, nivel, soMeus, criadoPor, versao])

  async function carregarMais() {
    const proxima = pagina + 1
    setCarregandoMais(true)

    const resposta = await listarExercicios({
      busca,
      musculo,
      equipamento,
      nivel,
      soMeus,
      criadoPor,
      pagina: proxima,
    })

    setCarregandoMais(false)

    if (resposta.erro) {
      setErroCarga(resposta.erro)
      return
    }

    setItens((atual) => [...atual, ...resposta.dados])
    setTotal(resposta.total)
    setTemMais(resposta.temMais)
    setPagina(proxima)
  }

  function limparMensagens() {
    setAviso('')
    setErroAcao('')
    setErroForm('')
  }

  function abrir(item) {
    limparMensagens()
    setSelecionado(item)
    setConfirmandoDesativar(false)
    setVista('detalhe')
  }

  function abrirNovo() {
    limparMensagens()
    setForm(FORM_VAZIO)
    setVista('form')
  }

  function editar(item) {
    limparMensagens()
    setForm({
      id: item.id,
      nome: item.nome || '',
      musculoPrincipal: item.musculos_principais?.[0] || '',
      secundarios: item.musculos_secundarios || [],
      equipamento: item.equipamento || 'não informado',
      nivel: item.nivel || 'iniciante',
      instrucoes: item.instrucoes || '',
      videoUrl: item.video_url || '',
    })
    setVista('form')
  }

  // Copia um exercício do banco para editar como exercício próprio.
  function copiar(item) {
    limparMensagens()
    setForm({
      id: null,
      nome: `${item.nome} (cópia)`,
      musculoPrincipal: item.musculos_principais?.[0] || '',
      secundarios: item.musculos_secundarios || [],
      equipamento: item.equipamento || 'não informado',
      nivel: item.nivel || 'iniciante',
      instrucoes: item.instrucoes || '',
      videoUrl: item.video_url || '',
    })
    setVista('form')
  }

  function fecharFormulario() {
    setVista('lista')
    setForm(FORM_VAZIO)
    setErroForm('')
  }

  function alternarSecundario(musculoEscolhido) {
    setForm((atual) => {
      const jaTem = atual.secundarios.includes(musculoEscolhido)

      return {
        ...atual,
        secundarios: jaTem
          ? atual.secundarios.filter((item) => item !== musculoEscolhido)
          : [...atual.secundarios, musculoEscolhido],
      }
    })
  }

  async function salvar(evento) {
    evento.preventDefault()
    setErroForm('')
    setSalvando(true)

    const resposta = await salvarExercicio({ ...form, criadoPor })

    setSalvando(false)

    if (resposta.erro) {
      setErroForm(resposta.erro)
      return
    }

    setVista('lista')
    setSelecionado(null)
    setAviso(form.id ? 'Exercício atualizado.' : 'Exercício criado.')
    setForm(FORM_VAZIO)
    setVersao((valor) => valor + 1)
  }

  async function desativar() {
    setErroAcao('')
    setSalvando(true)

    const resposta = await desativarExercicio(selecionado.id)

    setSalvando(false)
    setConfirmandoDesativar(false)

    if (resposta.erro) {
      setErroAcao(resposta.erro)
      return
    }

    setSelecionado(null)
    setVista('lista')
    setAviso('Exercício desativado. Ele não aparece mais na lista.')
    setVersao((valor) => valor + 1)
  }

  const podeEditar =
    Boolean(selecionado) &&
    (eAdmin || (selecionado.criado_por && selecionado.criado_por === perfil?.id))

  const podeCopiar =
    Boolean(selecionado) &&
    selecionado.origem === 'banco' &&
    perfil?.papel === 'personal'

  const filtrosAtivos = Boolean(busca || musculo || equipamento || nivel || soMeus)

  const codigoVideo = selecionado ? codigoDoYoutube(selecionado.video_url) : null

  return (
    <>
      <Cabecalho
        titulo="Exercícios"
        subtitulo={
          carregando
            ? 'Carregando…'
            : total === 1
              ? '1 exercício'
              : `${total} exercícios`
        }
      >
        {vista === 'lista' ? (
          <Botao className="exercicios__botao-topo" onClick={abrirNovo}>
            Nova
          </Botao>
        ) : null}
      </Cabecalho>

      {vista === 'lista' ? (
        <>
          {aviso ? (
            <p className="exercicios__aviso exercicios__aviso--sucesso" role="status">
              {aviso}
            </p>
          ) : null}

          <Campo
            rotulo="Buscar por nome"
            type="search"
            placeholder="Ex.: rosca direta"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
            className="exercicios__bloco"
          />

          <div className="exercicios__filtros">
            <Campo rotulo="Músculo principal" id="filtro-musculo">
              <select
                id="filtro-musculo"
                className="campo__controle"
                value={musculo}
                onChange={(evento) => setMusculo(evento.target.value)}
              >
                <option value="">Todos</option>
                {MUSCULOS.map((item) => (
                  <option key={item.valor} value={item.valor}>
                    {item.rotulo}
                  </option>
                ))}
              </select>
            </Campo>

            <Campo rotulo="Equipamento" id="filtro-equipamento">
              <select
                id="filtro-equipamento"
                className="campo__controle"
                value={equipamento}
                onChange={(evento) => setEquipamento(evento.target.value)}
              >
                <option value="">Todos</option>
                {EQUIPAMENTOS.map((item) => (
                  <option key={item.valor} value={item.valor}>
                    {item.rotulo}
                  </option>
                ))}
              </select>
            </Campo>

            <Campo rotulo="Nível" id="filtro-nivel">
              <select
                id="filtro-nivel"
                className="campo__controle"
                value={nivel}
                onChange={(evento) => setNivel(evento.target.value)}
              >
                <option value="">Todos</option>
                {NIVEIS.map((item) => (
                  <option key={item.valor} value={item.valor}>
                    {item.rotulo}
                  </option>
                ))}
              </select>
            </Campo>
          </div>

          <div className="exercicios__linha">
            <button
              type="button"
              className={`exercicios__filtro${soMeus ? ' exercicios__filtro--ativo' : ''}`}
              aria-pressed={soMeus}
              onClick={() => setSoMeus((valor) => !valor)}
            >
              Só os meus
            </button>

            {filtrosAtivos ? (
              <button
                type="button"
                className="exercicios__limpar"
                onClick={() => {
                  setBusca('')
                  setMusculo('')
                  setEquipamento('')
                  setNivel('')
                  setSoMeus(false)
                }}
              >
                Limpar filtros
              </button>
            ) : null}
          </div>

          {erroCarga ? (
            <div className="exercicios__acoes">
              <p className="exercicios__aviso exercicios__aviso--erro" role="alert">
                {erroCarga}
              </p>
              <Botao variante="secundario" onClick={() => setVersao((valor) => valor + 1)}>
                Tentar de novo
              </Botao>
            </div>
          ) : null}

          {carregando ? <Carregando texto="Carregando exercícios…" /> : null}

          {!carregando && !erroCarga && itens.length === 0 ? (
            <EstadoVazio
              titulo={filtrosAtivos ? 'Nada encontrado' : 'Nenhum exercício ainda'}
              descricao={
                filtrosAtivos
                  ? 'Mude a busca ou os filtros para ver outros exercícios.'
                  : 'Importe a biblioteca inicial na Conta ou crie um exercício seu.'
              }
            >
              {filtrosAtivos ? null : <Botao onClick={abrirNovo}>Novo exercício</Botao>}
            </EstadoVazio>
          ) : null}

          {!carregando && itens.length > 0 ? (
            <>
              <p className="exercicios__total">
                {total === 1 ? '1 exercício encontrado' : `${total} exercícios encontrados`}
              </p>

              <ul className="exercicios__lista">
                {itens.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="exercicio"
                      onClick={() => abrir(item)}
                    >
                      <ImagemExercicio
                        imagens={item.imagens}
                        alt={item.nome}
                      />

                      <span className="exercicio__texto">
                        <span className="exercicio__nome">{item.nome}</span>
                        <span className="exercicio__etiquetas">
                          {(item.musculos_principais || []).map((valor) => (
                            <span key={valor} className="exercicio__etiqueta">
                              {rotuloMusculo(valor)}
                            </span>
                          ))}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>

              {temMais ? (
                <div className="exercicios__acoes">
                  <Botao
                    variante="secundario"
                    onClick={carregarMais}
                    disabled={carregandoMais}
                  >
                    {carregandoMais ? 'Carregando…' : 'Carregar mais'}
                  </Botao>
                </div>
              ) : null}
            </>
          ) : null}
        </>
      ) : null}

      {vista === 'detalhe' && selecionado ? (
        <>
          <button
            type="button"
            className="exercicios__voltar"
            onClick={() => {
              setVista('lista')
              setSelecionado(null)
            }}
          >
            ← Exercícios
          </button>

          <Cartao className="exercicios__bloco">
            <ImagemExercicio
              imagens={selecionado.imagens}
              alt={selecionado.nome}
              grande
            />

            <h2 className="exercicios__titulo">{selecionado.nome}</h2>

            <div className="exercicios__etiquetas">
              {(selecionado.musculos_principais || []).map((valor) => (
                <span key={valor} className="exercicio__etiqueta exercicio__etiqueta--forte">
                  {rotuloMusculo(valor)}
                </span>
              ))}
            </div>

            <dl className="exercicios__dados">
              <div className="exercicios__dado">
                <dt>Músculos principais</dt>
                <dd>
                  {(selecionado.musculos_principais || [])
                    .map((valor) => rotuloMusculo(valor))
                    .join(', ') || '—'}
                </dd>
              </div>
              <div className="exercicios__dado">
                <dt>Músculos secundários</dt>
                <dd>
                  {(selecionado.musculos_secundarios || [])
                    .map((valor) => rotuloMusculo(valor))
                    .join(', ') || '—'}
                </dd>
              </div>
              <div className="exercicios__dado">
                <dt>Equipamento</dt>
                <dd>{rotuloEquipamento(selecionado.equipamento)}</dd>
              </div>
              <div className="exercicios__dado">
                <dt>Nível</dt>
                <dd>{rotuloNivel(selecionado.nivel)}</dd>
              </div>
            </dl>

            {instrucoesEmLinhas(selecionado.instrucoes).length > 0 ? (
              <section className="exercicios__secao">
                <h3 className="exercicios__subtitulo">Instruções</h3>
                {instrucoesEmLinhas(selecionado.instrucoes).map((linha, indice) => (
                  <p className="exercicios__instrucao" key={indice}>
                    {linha}
                  </p>
                ))}
              </section>
            ) : null}

            {codigoVideo ? (
              <section className="exercicios__secao">
                <h3 className="exercicios__subtitulo">Vídeo</h3>
                <div className="exercicios__video">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${codigoVideo}`}
                    title={`Vídeo de ${selecionado.nome}`}
                    allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    loading="lazy"
                  />
                </div>
              </section>
            ) : selecionado.video_url ? (
              <a
                className="botao botao--secundario"
                href={selecionado.video_url}
                target="_blank"
                rel="noreferrer"
              >
                Abrir vídeo
              </a>
            ) : null}

            {erroAcao ? (
              <p className="exercicios__aviso exercicios__aviso--erro" role="alert">
                {erroAcao}
              </p>
            ) : null}

            <div className="exercicios__acoes">
              {podeEditar ? (
                <Botao variante="secundario" onClick={() => editar(selecionado)}>
                  Editar
                </Botao>
              ) : null}

              {podeCopiar ? (
                <Botao variante="secundario" onClick={() => copiar(selecionado)}>
                  Criar cópia para editar
                </Botao>
              ) : null}

              {podeEditar ? (
                confirmandoDesativar ? (
                  <>
                    <p className="exercicios__dica">
                      Desativar {selecionado.nome}? Ele sai da lista, mas não é apagado.
                    </p>
                    <Botao onClick={desativar} disabled={salvando}>
                      {salvando ? 'Salvando…' : 'Sim, desativar'}
                    </Botao>
                    <Botao
                      variante="fantasma"
                      onClick={() => setConfirmandoDesativar(false)}
                      disabled={salvando}
                    >
                      Cancelar
                    </Botao>
                  </>
                ) : (
                  <Botao
                    variante="fantasma"
                    onClick={() => {
                      setErroAcao('')
                      setConfirmandoDesativar(true)
                    }}
                  >
                    Desativar
                  </Botao>
                )
              ) : null}
            </div>
          </Cartao>
        </>
      ) : null}

      {vista === 'form' ? (
        <>
          <button
            type="button"
            className="exercicios__voltar"
            onClick={fecharFormulario}
          >
            ← Voltar
          </button>

          <Cartao className="exercicios__bloco">
            <h2 className="exercicios__titulo">
              {form.id ? 'Editar exercício' : 'Novo exercício'}
            </h2>

            <form className="exercicios__form" onSubmit={salvar} noValidate>
              <Campo
                rotulo="Nome"
                value={form.nome}
                onChange={(evento) =>
                  setForm((atual) => ({ ...atual, nome: evento.target.value }))
                }
                placeholder="Ex.: Rosca direta com barra"
                required
              />

              <Campo rotulo="Músculo principal" id="exercicio-musculo">
                <select
                  id="exercicio-musculo"
                  className="campo__controle"
                  value={form.musculoPrincipal}
                  onChange={(evento) =>
                    setForm((atual) => ({
                      ...atual,
                      musculoPrincipal: evento.target.value,
                    }))
                  }
                  required
                >
                  <option value="">Escolha o músculo</option>
                  {MUSCULOS.map((item) => (
                    <option key={item.valor} value={item.valor}>
                      {item.rotulo}
                    </option>
                  ))}
                </select>
              </Campo>

              <div className="campo">
                <span className="campo__rotulo">Músculos secundários</span>
                <div className="exercicios__chips" role="group" aria-label="Músculos secundários">
                  {MUSCULOS.map((item) => (
                    <button
                      key={item.valor}
                      type="button"
                      className={`exercicios__chip${
                        form.secundarios.includes(item.valor)
                          ? ' exercicios__chip--ativo'
                          : ''
                      }`}
                      aria-pressed={form.secundarios.includes(item.valor)}
                      onClick={() => alternarSecundario(item.valor)}
                    >
                      {item.rotulo}
                    </button>
                  ))}
                </div>
              </div>

              <Campo rotulo="Equipamento" id="exercicio-equipamento">
                <select
                  id="exercicio-equipamento"
                  className="campo__controle"
                  value={form.equipamento}
                  onChange={(evento) =>
                    setForm((atual) => ({ ...atual, equipamento: evento.target.value }))
                  }
                >
                  {EQUIPAMENTOS.map((item) => (
                    <option key={item.valor} value={item.valor}>
                      {item.rotulo}
                    </option>
                  ))}
                </select>
              </Campo>

              <Campo rotulo="Nível" id="exercicio-nivel">
                <select
                  id="exercicio-nivel"
                  className="campo__controle"
                  value={form.nivel}
                  onChange={(evento) =>
                    setForm((atual) => ({ ...atual, nivel: evento.target.value }))
                  }
                >
                  {NIVEIS.map((item) => (
                    <option key={item.valor} value={item.valor}>
                      {item.rotulo}
                    </option>
                  ))}
                </select>
              </Campo>

              <Campo rotulo="Instruções (uma por linha)">
                <textarea
                  className="campo__controle exercicios__area"
                  value={form.instrucoes}
                  onChange={(evento) =>
                    setForm((atual) => ({ ...atual, instrucoes: evento.target.value }))
                  }
                  rows={6}
                  placeholder="Escreva um passo por linha."
                />
              </Campo>

              <Campo
                rotulo="Link do vídeo (opcional)"
                type="url"
                inputMode="url"
                value={form.videoUrl}
                onChange={(evento) =>
                  setForm((atual) => ({ ...atual, videoUrl: evento.target.value }))
                }
                placeholder="https://www.youtube.com/watch?v=…"
              />

              {erroForm ? (
                <p className="exercicios__aviso exercicios__aviso--erro" role="alert">
                  {erroForm}
                </p>
              ) : null}

              <div className="exercicios__acoes">
                <Botao type="submit" disabled={salvando}>
                  {salvando ? 'Salvando…' : 'Salvar exercício'}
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

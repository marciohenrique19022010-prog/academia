import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Botao from '../components/Botao'
import Cabecalho from '../components/Cabecalho'
import Campo from '../components/Campo'
import Carregando from '../components/Carregando'
import Cartao from '../components/Cartao'
import EstadoVazio from '../components/EstadoVazio'
import {
  FILTROS,
  copiarTexto,
  criarPessoa,
  dadosDeAcesso,
  gerarSenha,
  listarPessoas,
  rotuloPapel,
  situacaoPessoa,
  SENHA_MINIMA,
} from '../lib/pessoas'
import './Pessoas.css'

const FORM_VAZIO = {
  nome: '',
  email: '',
  telefone: '',
  papel: 'aluno',
  senha: '',
}

export default function Pessoas() {
  const [pessoas, setPessoas] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState('')
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('todos')

  // 'lista' | 'form' | 'acesso'
  const [vista, setVista] = useState('lista')
  const [form, setForm] = useState(FORM_VAZIO)
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erroForm, setErroForm] = useState('')
  const [acesso, setAcesso] = useState(null)
  const [copiado, setCopiado] = useState('')

  const carregar = useCallback(async () => {
    setCarregando(true)
    const { dados, erro } = await listarPessoas()

    if (erro) {
      setErroCarga(erro)
      setPessoas([])
    } else {
      setErroCarga('')
      setPessoas(dados)
    }

    setCarregando(false)
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  const listaFiltrada = useMemo(() => {
    const termo = busca.trim().toLowerCase()

    return pessoas.filter((pessoa) => {
      if (filtro !== 'todos' && pessoa.papel !== filtro) return false
      if (!termo) return true
      return String(pessoa.nome || '').toLowerCase().includes(termo)
    })
  }, [pessoas, busca, filtro])

  function abrirFormulario() {
    setForm({ ...FORM_VAZIO, senha: gerarSenha() })
    setMostrarSenha(true)
    setErroForm('')
    setVista('form')
  }

  function fecharFormulario() {
    setVista('lista')
    setErroForm('')
    setForm(FORM_VAZIO)
  }

  function alterar(campo, valor) {
    setForm((atual) => ({ ...atual, [campo]: valor }))
  }

  async function salvar(evento) {
    evento.preventDefault()
    setErroForm('')
    setSalvando(true)

    const { dados, erro } = await criarPessoa(form)

    setSalvando(false)

    if (erro) {
      setErroForm(erro)
      return
    }

    setAcesso({
      nome: dados?.nome || form.nome.trim(),
      email: dados?.email || form.email.trim().toLowerCase(),
      senha: form.senha,
    })
    setCopiado('')
    setVista('acesso')
    setForm(FORM_VAZIO)
    carregar()
  }

  async function copiarAcesso() {
    const texto = dadosDeAcesso(acesso)
    const ok = await copiarTexto(texto)

    if (ok) {
      setCopiado('Dados copiados. Cole no WhatsApp.')
    } else {
      setCopiado('Não foi possível copiar. Selecione o texto acima e copie.')
    }
  }

  return (
    <>
      <Cabecalho
        titulo="Pessoas"
        subtitulo={
          pessoas.length === 1 ? '1 pessoa cadastrada' : `${pessoas.length} pessoas cadastradas`
        }
      />

      {vista === 'lista' ? (
        <>
          <div className="pessoas__topo">
            <Botao
              className="pessoas__botao-topo"
              onClick={abrirFormulario}
              disabled={carregando}
            >
              Nova pessoa
            </Botao>
          </div>

          <Campo
            rotulo="Buscar por nome"
            type="search"
            placeholder="Digite o nome"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
            className="pessoas__bloco"
          />

          <div className="pessoas__filtros" role="group" aria-label="Filtrar pessoas">
            {FILTROS.map((item) => (
              <button
                key={item.valor}
                type="button"
                className={`pessoas__filtro${
                  filtro === item.valor ? ' pessoas__filtro--ativo' : ''
                }`}
                aria-pressed={filtro === item.valor}
                onClick={() => setFiltro(item.valor)}
              >
                {item.rotulo}
              </button>
            ))}
          </div>

          {erroCarga ? (
            <div className="pessoas__acoes">
              <p className="pessoas__aviso pessoas__aviso--erro" role="alert">
                {erroCarga}
              </p>
              <Botao variante="secundario" onClick={carregar}>
                Tentar de novo
              </Botao>
            </div>
          ) : null}

          {carregando ? <Carregando texto="Carregando pessoas…" /> : null}

          {!carregando && !erroCarga && listaFiltrada.length === 0 ? (
            <EstadoVazio
              titulo={pessoas.length === 0 ? 'Nenhuma pessoa ainda' : 'Nada encontrado'}
              descricao={
                pessoas.length === 0
                  ? 'Cadastre o primeiro aluno ou personal da academia.'
                  : 'Mude a busca ou o filtro para ver outras pessoas.'
              }
            >
              {pessoas.length === 0 ? (
                <Botao onClick={abrirFormulario}>Nova pessoa</Botao>
              ) : null}
            </EstadoVazio>
          ) : null}

          {!carregando && listaFiltrada.length > 0 ? (
            <ul className="pessoas__lista">
              {listaFiltrada.map((pessoa) => (
                <li key={pessoa.id}>
                  <Link
                    to={`/admin/pessoas/${pessoa.id}`}
                    className={`pessoa${pessoa.ativo ? '' : ' pessoa--inativa'}`}
                  >
                    <span className="pessoa__texto">
                      <span className="pessoa__nome">{pessoa.nome}</span>
                      <span className="pessoa__email">{pessoa.email || 'Sem e-mail'}</span>
                    </span>
                    <span className="pessoa__etiquetas">
                      <span className="etiqueta">{rotuloPapel(pessoa.papel)}</span>
                      <span
                        className={`etiqueta ${
                          pessoa.ativo ? 'etiqueta--ativa' : 'etiqueta--inativa'
                        }`}
                      >
                        {situacaoPessoa(pessoa.ativo)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}

      {vista === 'form' ? (
        <>
          <button type="button" className="pessoas__voltar" onClick={fecharFormulario}>
            ← Voltar para a lista
          </button>

          <Cartao className="pessoas__form">
            <h2 className="pessoas__titulo-bloco">Nova pessoa</h2>

            <form className="pessoas__form" onSubmit={salvar} noValidate>
              <Campo
                rotulo="Nome"
                value={form.nome}
                onChange={(evento) => alterar('nome', evento.target.value)}
                autoComplete="name"
                required
              />

              <Campo
                rotulo="E-mail"
                type="email"
                value={form.email}
                onChange={(evento) => alterar('email', evento.target.value)}
                autoComplete="off"
                inputMode="email"
                required
              />

              <Campo
                rotulo="Telefone (opcional)"
                type="tel"
                value={form.telefone}
                onChange={(evento) => alterar('telefone', evento.target.value)}
                autoComplete="tel"
                inputMode="tel"
              />

              <Campo rotulo="Papel" id="papel-nova-pessoa">
                <select
                  id="papel-nova-pessoa"
                  className="campo__controle"
                  value={form.papel}
                  onChange={(evento) => alterar('papel', evento.target.value)}
                >
                  <option value="aluno">Aluno</option>
                  <option value="personal">Personal</option>
                </select>
              </Campo>

              <Campo
                rotulo="Senha provisória"
                id="senha-provisoria"
                erro={
                  form.senha && form.senha.length < SENHA_MINIMA
                    ? `Use pelo menos ${SENHA_MINIMA} caracteres.`
                    : undefined
                }
              >
                <div className="pessoas__campo-senha">
                  <input
                    id="senha-provisoria"
                    className="campo__controle"
                    type={mostrarSenha ? 'text' : 'password'}
                    value={form.senha}
                    onChange={(evento) => alterar('senha', evento.target.value)}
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

              <Botao
                variante="secundario"
                onClick={() => {
                  alterar('senha', gerarSenha())
                  setMostrarSenha(true)
                }}
              >
                Gerar senha
              </Botao>

              {erroForm ? (
                <p className="pessoas__aviso pessoas__aviso--erro" role="alert">
                  {erroForm}
                </p>
              ) : null}

              <div className="pessoas__acoes">
                <Botao type="submit" disabled={salvando}>
                  {salvando ? 'Salvando…' : 'Salvar pessoa'}
                </Botao>
                <Botao variante="fantasma" onClick={fecharFormulario} disabled={salvando}>
                  Cancelar
                </Botao>
              </div>
            </form>
          </Cartao>
        </>
      ) : null}

      {vista === 'acesso' && acesso ? (
        <>
          <Cartao className="pessoas__bloco">
            <h2 className="pessoas__titulo-bloco">Pessoa criada</h2>
            <p className="pessoas__dica">
              Anote ou copie agora. A senha provisória não aparece de novo.
            </p>

            <div className="pessoas__dados">
              <span>
                <strong>E-mail:</strong> {acesso.email}
              </span>
              <span>
                <strong>Senha provisória:</strong> {acesso.senha}
              </span>
            </div>

            {copiado ? (
              <p className="pessoas__aviso" role="status">
                {copiado}
              </p>
            ) : null}

            <div className="pessoas__acoes">
              <Botao onClick={copiarAcesso}>Copiar dados de acesso</Botao>
              <Botao
                variante="secundario"
                onClick={() => {
                  setAcesso(null)
                  setVista('lista')
                }}
              >
                Voltar para a lista
              </Botao>
            </div>
          </Cartao>
        </>
      ) : null}
    </>
  )
}

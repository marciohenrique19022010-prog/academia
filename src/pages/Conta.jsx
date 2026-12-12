import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Botao from '../components/Botao'
import Cabecalho from '../components/Cabecalho'
import Campo from '../components/Campo'
import Cartao from '../components/Cartao'
import { lerConfigAcademia, salvarConfigAcademia } from '../lib/academia'
import { useAuth } from '../lib/auth'
import { importarBibliotecaInicial } from '../lib/exercicios'
import { NOME_POR_PERFIL } from '../lib/sessao'
import './Conta.css'

const CONFIG_VAZIA = { nome: 'Evolution', whatsapp: '', chavePix: '', textoPix: '' }

export default function Conta() {
  const { perfil, usuario, sair } = useAuth()
  const navigate = useNavigate()
  const [saindo, setSaindo] = useState(false)

  const eAdmin = perfil?.papel === 'admin'

  const [config, setConfig] = useState(CONFIG_VAZIA)
  const [carregandoConfig, setCarregandoConfig] = useState(false)
  const [erroConfig, setErroConfig] = useState('')
  const [avisoConfig, setAvisoConfig] = useState('')
  const [salvandoConfig, setSalvandoConfig] = useState(false)

  const [importando, setImportando] = useState(false)
  const [progressoImport, setProgressoImport] = useState(null)
  const [erroImport, setErroImport] = useState('')
  const [avisoImport, setAvisoImport] = useState('')

  useEffect(() => {
    if (!eAdmin) return

    let ativo = true

    async function carregar() {
      setCarregandoConfig(true)
      const { dados, erro } = await lerConfigAcademia()

      if (!ativo) return

      if (erro) {
        setErroConfig(erro)
      } else if (dados) {
        setConfig({
          nome: dados.nome || '',
          whatsapp: dados.whatsapp || '',
          chavePix: dados.chave_pix || '',
          textoPix: dados.texto_pix || '',
        })
      }

      setCarregandoConfig(false)
    }

    carregar()

    return () => {
      ativo = false
    }
  }, [eAdmin])

  async function aoSair() {
    setSaindo(true)
    await sair()
    navigate('/entrar', { replace: true })
  }

  async function salvarConfig(evento) {
    evento.preventDefault()
    setErroConfig('')
    setAvisoConfig('')
    setSalvandoConfig(true)

    const resposta = await salvarConfigAcademia(config)

    setSalvandoConfig(false)

    if (resposta.erro) {
      setErroConfig(resposta.erro)
      return
    }

    setAvisoConfig('Dados da academia salvos.')
  }

  async function importarBiblioteca() {
    setErroImport('')
    setAvisoImport('')
    setProgressoImport(null)
    setImportando(true)

    const resposta = await importarBibliotecaInicial(setProgressoImport)

    setImportando(false)

    if (resposta.erro) {
      setErroImport(resposta.erro)
      return
    }

    setProgressoImport({ feitos: resposta.feitos, total: resposta.total })
    setAvisoImport(
      `Biblioteca importada: ${resposta.feitos} de ${resposta.total} exercícios.`,
    )
  }

  return (
    <>
      <Cabecalho titulo="Conta" />

      <Cartao className="conta">
        <dl className="conta__dados">
          <div className="conta__linha">
            <dt className="conta__rotulo">Nome</dt>
            <dd className="conta__valor">{perfil?.nome || '—'}</dd>
          </div>
          <div className="conta__linha">
            <dt className="conta__rotulo">E-mail</dt>
            <dd className="conta__valor">{usuario?.email || '—'}</dd>
          </div>
          <div className="conta__linha">
            <dt className="conta__rotulo">Telefone</dt>
            <dd className="conta__valor">{perfil?.telefone || '—'}</dd>
          </div>
          <div className="conta__linha">
            <dt className="conta__rotulo">Perfil</dt>
            <dd className="conta__valor">
              {NOME_POR_PERFIL[perfil?.papel] || '—'}
            </dd>
          </div>
        </dl>
      </Cartao>

      {eAdmin ? (
        <Cartao className="conta">
          <h2 className="conta__titulo-bloco">Dados da academia</h2>

          {carregandoConfig ? (
            <p className="conta__dica">Carregando dados da academia…</p>
          ) : (
            <form className="conta__form" onSubmit={salvarConfig} noValidate>
              <Campo
                rotulo="Nome da academia"
                value={config.nome}
                onChange={(evento) =>
                  setConfig((atual) => ({ ...atual, nome: evento.target.value }))
                }
                required
              />

              <Campo
                rotulo="WhatsApp (só números, com DDI e DDD)"
                type="tel"
                inputMode="tel"
                value={config.whatsapp}
                onChange={(evento) =>
                  setConfig((atual) => ({
                    ...atual,
                    whatsapp: evento.target.value.replace(/\D/g, ''),
                  }))
                }
                placeholder="5511999999999"
              />

              <Campo
                rotulo="Chave Pix"
                value={config.chavePix}
                onChange={(evento) =>
                  setConfig((atual) => ({ ...atual, chavePix: evento.target.value }))
                }
                placeholder="CPF, telefone, e-mail ou chave aleatória"
              />

              <Campo rotulo="Texto de instrução do Pix">
                <textarea
                  className="campo__controle conta__area"
                  value={config.textoPix}
                  onChange={(evento) =>
                    setConfig((atual) => ({ ...atual, textoPix: evento.target.value }))
                  }
                  rows={4}
                  placeholder="Ex.: envie o comprovante no WhatsApp."
                />
              </Campo>

              {erroConfig ? (
                <p className="conta__aviso conta__aviso--erro" role="alert">
                  {erroConfig}
                </p>
              ) : null}

              {avisoConfig ? (
                <p className="conta__aviso conta__aviso--sucesso" role="status">
                  {avisoConfig}
                </p>
              ) : null}

              <Botao type="submit" disabled={salvandoConfig}>
                {salvandoConfig ? 'Salvando…' : 'Salvar dados da academia'}
              </Botao>
            </form>
          )}
        </Cartao>
      ) : null}

      {eAdmin ? (
        <Cartao className="conta">
          <h2 className="conta__titulo-bloco">Biblioteca de exercícios</h2>
          <p className="conta__dica">
            Grava a biblioteca inicial em português no banco, em lotes de 100. Pode
            rodar de novo: nada é duplicado.
          </p>

          {importando && progressoImport ? (
            <p className="conta__dica" role="status">
              Importando {progressoImport.feitos} de {progressoImport.total}{' '}
              exercícios…
            </p>
          ) : null}

          {erroImport ? (
            <p className="conta__aviso conta__aviso--erro" role="alert">
              {erroImport}
            </p>
          ) : null}

          {avisoImport ? (
            <p className="conta__aviso conta__aviso--sucesso" role="status">
              {avisoImport}
            </p>
          ) : null}

          <Botao onClick={importarBiblioteca} disabled={importando}>
            {importando ? 'Importando…' : 'Importar biblioteca inicial'}
          </Botao>
        </Cartao>
      ) : null}

      <Botao variante="secundario" onClick={aoSair} disabled={saindo}>
        {saindo ? 'Saindo…' : 'Sair'}
      </Botao>
    </>
  )
}

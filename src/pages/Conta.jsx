import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Botao from '../components/Botao'
import Cabecalho from '../components/Cabecalho'
import Cartao from '../components/Cartao'
import { useAuth } from '../lib/auth'
import { NOME_POR_PERFIL } from '../lib/sessao'
import './Conta.css'

export default function Conta() {
  const { perfil, usuario, sair } = useAuth()
  const navigate = useNavigate()
  const [saindo, setSaindo] = useState(false)

  async function aoSair() {
    setSaindo(true)
    await sair()
    navigate('/entrar', { replace: true })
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

      <Botao variante="secundario" onClick={aoSair} disabled={saindo}>
        {saindo ? 'Saindo…' : 'Sair'}
      </Botao>
    </>
  )
}

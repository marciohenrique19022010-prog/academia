import { Link } from 'react-router-dom'
import Cabecalho from '../components/Cabecalho'
import './Painel.css'

export default function Painel() {
  return (
    <>
      <Cabecalho titulo="Painel" subtitulo="Atalhos do administrador" />

      <Link to="/admin/exercicios" className="painel__atalho">
        <span className="painel__titulo">Exercícios</span>
        <span className="painel__texto">
          Biblioteca, novo exercício e edição.
        </span>
        <span className="painel__seta" aria-hidden="true">
          →
        </span>
      </Link>
    </>
  )
}

import './Carregando.css'

export default function Carregando({ texto = 'Carregando…' }) {
  return (
    <div className="carregando" role="status" aria-live="polite">
      <span className="carregando__giro" aria-hidden="true" />
      <span className="carregando__texto">{texto}</span>
    </div>
  )
}

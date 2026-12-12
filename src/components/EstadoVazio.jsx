import './EstadoVazio.css'

export default function EstadoVazio({ titulo, descricao, children }) {
  return (
    <div className="estado-vazio">
      <p className="estado-vazio__titulo">{titulo}</p>
      {descricao ? <p className="estado-vazio__descricao">{descricao}</p> : null}
      {children ? <div className="estado-vazio__acoes">{children}</div> : null}
    </div>
  )
}

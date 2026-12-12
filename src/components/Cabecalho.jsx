import './Cabecalho.css'

export default function Cabecalho({ titulo, subtitulo, children }) {
  return (
    <header className="cabecalho">
      <div className="cabecalho__texto">
        <h1 className="cabecalho__titulo">{titulo}</h1>
        {subtitulo ? <p className="cabecalho__subtitulo">{subtitulo}</p> : null}
      </div>
      {children ? <div className="cabecalho__acoes">{children}</div> : null}
    </header>
  )
}

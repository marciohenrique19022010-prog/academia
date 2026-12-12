import { useId } from 'react'
import './Campo.css'

export default function Campo({
  rotulo,
  erro,
  id,
  className = '',
  children,
  ...props
}) {
  const idGerado = useId()
  const campoId = id || idGerado
  const erroId = `${campoId}-erro`

  return (
    <div className={`campo ${className}`.trim()}>
      <label className="campo__rotulo" htmlFor={campoId}>
        {rotulo}
      </label>
      {children ? (
        children
      ) : (
        <input
          id={campoId}
          className={`campo__controle${erro ? ' campo__controle--erro' : ''}`}
          aria-invalid={erro ? 'true' : undefined}
          aria-describedby={erro ? erroId : undefined}
          {...props}
        />
      )}
      {erro ? (
        <p className="campo__erro" id={erroId} role="alert">
          {erro}
        </p>
      ) : null}
    </div>
  )
}

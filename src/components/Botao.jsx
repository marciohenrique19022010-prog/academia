import './Botao.css'

const VARIANTES = ['principal', 'secundario', 'fantasma']

export default function Botao({
  variante = 'principal',
  type = 'button',
  className = '',
  children,
  ...props
}) {
  const varianteFinal = VARIANTES.includes(variante) ? variante : 'principal'

  return (
    <button
      type={type}
      className={`botao botao--${varianteFinal} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  )
}

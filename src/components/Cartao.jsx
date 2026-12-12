import './Cartao.css'

export default function Cartao({ className = '', children, ...props }) {
  return (
    <section className={`cartao ${className}`.trim()} {...props}>
      {children}
    </section>
  )
}

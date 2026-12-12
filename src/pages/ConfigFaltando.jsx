import { Link } from 'react-router-dom'
import './Auth.css'

export default function ConfigFaltando({ variaveis = [] }) {
  return (
    <main className="auth">
      <section className="auth__cartao">
        <h1 className="auth__titulo">Configuração faltando</h1>
        <p className="auth__texto">
          O app não conseguiu conectar ao banco de dados. Faltam estas variáveis
          no arquivo <code>.env.local</code>:
        </p>
        <ul className="auth__texto">
          {variaveis.length > 0 ? (
            variaveis.map((nome) => (
              <li key={nome}>
                <code>{nome}</code>
              </li>
            ))
          ) : (
            <li>as variáveis do Supabase</li>
          )}
        </ul>
        <p className="auth__texto">
          Peça os valores para o responsável pela academia, coloque no arquivo e
          reinicie o app.
        </p>
        <Link className="auth__link" to="/entrar">
          Tentar de novo
        </Link>
      </section>
    </main>
  )
}

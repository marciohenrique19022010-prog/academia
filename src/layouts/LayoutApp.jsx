import { NavLink, Outlet } from 'react-router-dom'
import { NAVEGACAO } from '../lib/navegacao'
import './LayoutApp.css'

export default function LayoutApp({ perfil }) {
  const itens = NAVEGACAO[perfil] || []

  return (
    <div className="app">
      {perfil === 'admin' ? (
        <div className="app__topo">
          <NavLink
            to="/admin/conta"
            className={({ isActive }) =>
              `app__perfil${isActive ? ' app__perfil--ativo' : ''}`
            }
            aria-label="Conta"
            title="Conta"
          >
            <svg
              className="app__perfil-icone"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <circle
                cx="12"
                cy="8"
                r="4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </NavLink>
        </div>
      ) : null}

      <main className="app__conteudo">
        <Outlet />
      </main>

      <nav className="app__barra" aria-label="Navegação principal">
        <ul className="app__lista">
          {itens.map((item, indice) => (
            <li key={item.para} className="app__item">
              <NavLink
                to={item.para}
                end={indice === 0}
                className={({ isActive }) =>
                  `app__link${isActive ? ' app__link--ativo' : ''}`
                }
              >
                {item.rotulo}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

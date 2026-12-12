import { NavLink, Outlet } from 'react-router-dom'
import { NAVEGACAO } from '../lib/navegacao'
import './LayoutApp.css'

export default function LayoutApp({ perfil }) {
  const itens = NAVEGACAO[perfil] || []

  return (
    <div className="app">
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

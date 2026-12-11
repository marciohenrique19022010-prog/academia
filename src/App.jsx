import './App.css'

const currentYear = new Date().getFullYear()

function App() {
  return (
    <>
      <header className="site-header">
        <a className="brand" href="#inicio">
          Academia
        </a>
        <nav className="site-nav" aria-label="Navegação principal">
          <ul>
            <li>
              <a href="#inicio">Início</a>
            </li>
            <li>
              <a href="#cursos">Cursos</a>
            </li>
            <li>
              <a href="#sobre">Sobre</a>
            </li>
            <li>
              <a href="#contato">Contato</a>
            </li>
          </ul>
        </nav>
      </header>

      <main>
        <section id="inicio" className="welcome">
          <p className="eyebrow">Bem-vindo à Academia</p>
          <h1>Aprenda no seu ritmo, evolua todos os dias</h1>
          <p className="welcome-text">
            Um espaço simples para organizar seus estudos, acompanhar seu
            progresso e manter o foco no que realmente importa.
          </p>
          <div className="welcome-actions">
            <a className="button primary" href="#cursos">
              Começar agora
            </a>
            <a className="button secondary" href="#sobre">
              Saiba mais
            </a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <p>© {currentYear} Academia. Todos os direitos reservados.</p>
        <nav aria-label="Navegação do rodapé">
          <ul>
            <li>
              <a href="#inicio">Início</a>
            </li>
            <li>
              <a href="#cursos">Cursos</a>
            </li>
            <li>
              <a href="#contato">Contato</a>
            </li>
          </ul>
        </nav>
      </footer>
    </>
  )
}

export default App

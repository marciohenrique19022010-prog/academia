import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Carregando from './components/Carregando'
import RotaProtegida from './components/RotaProtegida'
import LayoutApp from './layouts/LayoutApp'
import ConfigFaltando from './pages/ConfigFaltando'
import Conta from './pages/Conta'
import Entrar from './pages/Entrar'
import Exercicios from './pages/Exercicios'
import EsqueciSenha from './pages/EsqueciSenha'
import Mensalidades from './pages/Mensalidades'
import Painel from './pages/Painel'
import PaginaSimples from './pages/PaginaSimples'
import PessoaDetalhe from './pages/PessoaDetalhe'
import Pessoas from './pages/Pessoas'
import Planos from './pages/Planos'
import RedefinirSenha from './pages/RedefinirSenha'
import { AuthProvider, useAuth } from './lib/auth'
import { INICIO_POR_PERFIL } from './lib/sessao'
import { supabaseConfigurado, variaveisFaltando } from './lib/supabase'

function Inicio() {
  const { carregando, perfil } = useAuth()

  if (carregando) {
    return <Carregando />
  }

  return (
    <Navigate to={perfil ? INICIO_POR_PERFIL[perfil.papel] : '/entrar'} replace />
  )
}

function Rotas() {
  if (!supabaseConfigurado) {
    return <ConfigFaltando variaveis={variaveisFaltando} />
  }

  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/entrar" element={<Entrar />} />
      <Route path="/esqueci-senha" element={<EsqueciSenha />} />
      <Route path="/redefinir-senha" element={<RedefinirSenha />} />

      <Route element={<RotaProtegida papel="aluno" />}>
        <Route path="/aluno" element={<LayoutApp perfil="aluno" />}>
          <Route index element={<PaginaSimples titulo="Início" />} />
          <Route path="treino" element={<PaginaSimples titulo="Treino" />} />
          <Route path="evolucao" element={<PaginaSimples titulo="Evolução" />} />
          <Route path="conta" element={<Conta />} />
        </Route>
      </Route>

      <Route element={<RotaProtegida papel="personal" />}>
        <Route path="/personal" element={<LayoutApp perfil="personal" />}>
          <Route index element={<PaginaSimples titulo="Alunos" />} />
          <Route path="fichas" element={<PaginaSimples titulo="Fichas" />} />
          <Route path="exercicios" element={<Exercicios />} />
          <Route path="conta" element={<Conta />} />
        </Route>
      </Route>

      <Route element={<RotaProtegida papel="admin" />}>
        <Route path="/admin" element={<LayoutApp perfil="admin" />}>
          <Route index element={<Painel />} />
          <Route path="pessoas" element={<Pessoas />} />
          <Route path="pessoas/:id" element={<PessoaDetalhe />} />
          <Route path="planos" element={<Planos />} />
          <Route path="mensalidades" element={<Mensalidades />} />
          <Route path="exercicios" element={<Exercicios />} />
          <Route path="conta" element={<Conta />} />
        </Route>
      </Route>

      <Route path="*" element={<Inicio />} />
    </Routes>
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Rotas />
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App

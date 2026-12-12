import { Navigate, Outlet, useLocation } from 'react-router-dom'
import Carregando from './Carregando'
import { useAuth } from '../lib/auth'
import { INICIO_POR_PERFIL } from '../lib/sessao'

export default function RotaProtegida({ papel }) {
  const { carregando, perfil } = useAuth()
  const location = useLocation()

  if (carregando) {
    return <Carregando />
  }

  if (!perfil) {
    return <Navigate to="/entrar" replace state={{ de: location.pathname }} />
  }

  if (papel && perfil.papel !== papel) {
    return <Navigate to={INICIO_POR_PERFIL[perfil.papel]} replace />
  }

  return <Outlet />
}

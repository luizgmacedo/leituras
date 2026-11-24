import { useState } from 'react'
import Hoje from './screens/Hoje'
import Estante from './screens/Estante'
import Livro from './screens/Livro'
import Adicionar from './screens/Adicionar'
import Scanner from './screens/Scanner'
import FormLivro from './screens/FormLivro'
import Registrar from './screens/Registrar'
import Historico from './screens/Historico'
import Ajustes from './screens/Ajustes'
import type { BookInfo } from './lib/lookup'

export type Route =
  | { name: 'hoje' }
  | { name: 'estante' }
  | { name: 'livro'; id: number }
  | { name: 'adicionar' }
  | { name: 'scanner' }
  | { name: 'form'; info?: Partial<BookInfo>; id?: number; aviso?: string }
  | { name: 'registrar'; id: number; minutos?: number }
  | { name: 'historico' }
  | { name: 'ajustes' }

export type Go = (r: Route) => void

const TABS: { name: Route['name']; label: string; grupo: Route['name'][] }[] = [
  { name: 'hoje', label: 'Hoje', grupo: ['hoje', 'registrar'] },
  { name: 'estante', label: 'Estante', grupo: ['estante', 'livro', 'adicionar', 'form'] },
  { name: 'historico', label: 'Histórico', grupo: ['historico'] },
  { name: 'ajustes', label: 'Ajustes', grupo: ['ajustes'] },
]

export default function App() {
  const [route, setRoute] = useState<Route>({ name: 'hoje' })
  const go: Go = (r) => {
    setRoute(r)
    window.scrollTo(0, 0)
  }
  const showNav = route.name !== 'scanner'

  return (
    <div className="app">
      <main className={showNav ? 'with-nav' : ''}>
        {route.name === 'hoje' && <Hoje go={go} />}
        {route.name === 'estante' && <Estante go={go} />}
        {route.name === 'livro' && <Livro id={route.id} go={go} />}
        {route.name === 'adicionar' && <Adicionar go={go} />}
        {route.name === 'scanner' && <Scanner go={go} />}
        {route.name === 'form' && <FormLivro key={route.id ?? route.info?.isbn ?? 'novo'} route={route} go={go} />}
        {route.name === 'registrar' && <Registrar id={route.id} minutos={route.minutos} go={go} />}
        {route.name === 'historico' && <Historico go={go} />}
        {route.name === 'ajustes' && <Ajustes />}
      </main>
      {showNav && (
        <nav className="tabbar">
          {TABS.map((t) => (
            <button key={t.name} className={t.grupo.includes(route.name) ? 'on' : ''} onClick={() => go({ name: t.name } as Route)}>
              {t.label}
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}

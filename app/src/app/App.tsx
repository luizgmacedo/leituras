import { useState } from 'react'
import Hoje from '@/features/hoje/Hoje'
import Estante from '@/features/livros/Estante'
import Livro from '@/features/livros/livro/LivroTela'
import Adicionar from '@/features/catalogo/Adicionar'
import Scanner from '@/features/catalogo/Scanner'
import FormLivro from '@/features/livros/FormLivro'
import Registrar from '@/features/leituras/Registrar'
import Historico from '@/features/historico/Historico'
import Ajustes from '@/features/ajustes/Ajustes'
import type { Go, Route } from '@/app/rotas'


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

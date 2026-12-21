import { useState } from 'react'
import './theme.css'
import { Library } from './screens/Library'
import { useBook } from './store/useBook'

export function App() {
  const [screen, setScreen] = useState<'library' | 'editor' | 'cover'>('library')
  const open = useBook(s => s.open)
  if (screen === 'library') return <Library onOpen={b => { open(b); setScreen('editor') }} />
  return <main className="library"><h1>Éditeur</h1><button className="btn" onClick={() => setScreen('library')}>Retour</button></main>
}

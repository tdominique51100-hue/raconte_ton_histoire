import { useState } from 'react'
import './fonts.css'
import './theme.css'
import { Library } from './screens/Library'
import { Editor } from './screens/Editor'
import { useBook } from './store/useBook'

export function App() {
  const [screen, setScreen] = useState<'library' | 'editor' | 'cover'>('library')
  const open = useBook(s => s.open)
  if (screen === 'library') return <Library onOpen={b => { open(b); setScreen('editor') }} />
  return <Editor onBack={() => setScreen('library')} onCover={() => setScreen('cover')} onExport={() => {}} />
}

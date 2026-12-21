import { useState } from 'react'
import './fonts.css'
import './theme.css'
import { Library } from './screens/Library'
import { Editor } from './screens/Editor'
import { CoverEditor } from './screens/CoverEditor'
import { ExportDialog } from './screens/ExportDialog'
import { useBook } from './store/useBook'
import { useUi } from './store/useUi'
import { ErrorBoundary } from './ErrorBoundary'

export function App() {
  const [key, setKey] = useState(0)
  return <ErrorBoundary key={key} onReset={() => { void useBook.getState().flush(); useUi.getState().setPage(0); setKey(k => k + 1) }}><Screens /></ErrorBoundary>
}

function Screens() {
  const [screen, setScreen] = useState<'library' | 'editor' | 'cover'>('library')
  const open = useBook(s => s.open)
  const [exporting, setExporting] = useState(false)
  if (screen === 'library') return <Library onOpen={b => { open(b); useUi.getState().setPage(0); setScreen('editor') }} />
  if (screen === 'cover') return <CoverEditor onBack={() => setScreen('editor')} />
  return <>
    <Editor onBack={() => setScreen('library')} onCover={() => setScreen('cover')} onExport={() => setExporting(true)} />
    {exporting && <ExportDialog onClose={() => setExporting(false)} />}
  </>
}

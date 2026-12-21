import { useState } from 'react'
import './fonts.css'
import './theme.css'
import { Library } from './screens/Library'
import { Editor } from './screens/Editor'
import { CoverEditor } from './screens/CoverEditor'
import { ExportDialog } from './screens/ExportDialog'
import { useBook } from './store/useBook'

export function App() {
  const [screen, setScreen] = useState<'library' | 'editor' | 'cover'>('library')
  const open = useBook(s => s.open)
  const [exporting, setExporting] = useState(false)
  if (screen === 'library') return <Library onOpen={b => { open(b); setScreen('editor') }} />
  if (screen === 'cover') return <CoverEditor onBack={() => setScreen('editor')} />
  return <>
    <Editor onBack={() => setScreen('library')} onCover={() => setScreen('cover')} onExport={() => setExporting(true)} />
    {exporting && <ExportDialog onClose={() => setExporting(false)} />}
  </>
}

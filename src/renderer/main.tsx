import { createRoot } from 'react-dom/client'
import { App } from './App'
import { registerCloseFlush } from './closeFlush'
import { useBook } from './store/useBook'

registerCloseFlush(window.api, () => useBook.getState().flush(), document)
createRoot(document.getElementById('root')!).render(<App />)

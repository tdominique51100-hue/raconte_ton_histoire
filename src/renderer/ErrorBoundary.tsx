import { Component } from 'react'
import type { ReactNode } from 'react'

/** Filet de sécurité : au lieu d'un écran blanc, un message clair et un retour à « Mes livres ». */
export class ErrorBoundary extends Component<{ onReset: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e: Error) { console.error(e) }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" style={{ padding: 40, textAlign: 'center' }}>
        <h2>Oups, quelque chose s'est mal passé</h2>
        <p>Vos livres sont en sécurité : tout ce qui avait été enregistré est conservé.</p>
        <button className="btn primary" onClick={() => { this.setState({ failed: false }); this.props.onReset() }}>Revenir à Mes livres</button>
      </div>
    )
  }
}

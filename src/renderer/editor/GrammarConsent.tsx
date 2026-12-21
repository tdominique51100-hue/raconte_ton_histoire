import { Button } from '../components/Button'

export function GrammarConsent({ onAccept, onRefuse }: { onAccept: () => void; onRefuse: () => void }) {
  return (
    <div className="modal-back"><div className="modal" role="dialog" aria-label="Grammaire en ligne">
      <h2>Vérifier la grammaire en ligne ?</h2>
      <p>Pour corriger la grammaire, les phrases que vous écrivez sont <strong>envoyées par internet</strong> au service LanguageTool (languagetool.org), qui les analyse puis répond.</p>
      <p>L'orthographe, elle, est toujours vérifiée sur votre ordinateur, sans rien envoyer. Vous pourrez désactiver la grammaire en ligne à tout moment.</p>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
        <Button onClick={onRefuse}>Non merci</Button>
        <Button variant="primary" onClick={onAccept}>Activer</Button>
      </div>
    </div></div>
  )
}

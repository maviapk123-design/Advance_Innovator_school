import { useState } from 'react'
import { KeyRound, LockKeyhole, X } from 'lucide-react'

export default function AdminCodeModal({ section, onClose, onSubmit }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  const submit = (event) => {
    event.preventDefault()
    if (!onSubmit(code)) setError('Galat Code Hai')
  }

  return (
    <div className="code-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="code-modal" role="dialog" aria-modal="true" aria-labelledby="code-modal-title">
        <button className="code-modal-close" type="button" aria-label="Close" onClick={onClose}><X size={19} /></button>
        <div className="code-modal-icon"><LockKeyhole size={25} /></div>
        <span className="code-modal-eyebrow">Advance Innovator School</span>
        <h2 id="code-modal-title">{section} Unlock Karein</h2>
        <p>Is section ko kholne ke liye Admin Code enter karein.</p>
        <form onSubmit={submit}>
          <label htmlFor="admin-code">Admin Code</label>
          <div className="code-input-wrap"><KeyRound size={18} /><input id="admin-code" type="password" autoFocus autoComplete="current-password" value={code} onChange={(event) => { setCode(event.target.value); setError('') }} placeholder="Code enter karein" /></div>
          {error && <div className="code-modal-error" role="alert">{error}</div>}
          <button className="button button-gold code-enter-button" type="submit">Enter</button>
        </form>
      </section>
    </div>
  )
}

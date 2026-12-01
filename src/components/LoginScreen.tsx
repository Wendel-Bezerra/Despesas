import { useState } from 'react'
import { Logo } from './Logo'
import { loadCloud } from '../data/config'

export function LoginScreen() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const login = async () => {
    setBusy(true)
    setError('')
    try {
      await (await loadCloud()).signInWithGoogle()
    } catch (err) {
      const code = (err as { code?: string }).code
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setError('Não foi possível entrar. Tente de novo.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen grid place-items-center px-5 bg-canvas">
      <div className="card w-full max-w-[360px] p-7 text-center animate-fade-up">
        <Logo className="w-12 h-12 mx-auto" />
        <h1 className="font-display text-[22px] font-semibold tracking-[-0.02em] mt-4">Saldo</h1>
        <p className="text-[13.5px] text-ink-muted mt-1">
          Entre para ver suas finanças em qualquer aparelho.
        </p>
        <button
          type="button"
          onClick={login}
          disabled={busy}
          className="press w-full mt-6 bg-night hover:bg-night-hover text-white rounded-[11px] py-[13px]
                     text-sm font-semibold disabled:opacity-60"
        >
          {busy ? 'Abrindo o Google…' : 'Entrar com Google'}
        </button>
        {error && <p className="text-[12.5px] text-money-out mt-3">{error}</p>}
      </div>
    </div>
  )
}

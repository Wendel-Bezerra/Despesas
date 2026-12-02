import { useRef, useState } from 'react'
import { ExportButton } from '../../components/ExportButton'
import { toast } from '../../components/Toast'
import { parseBackup, serializeBackup } from '../../data/backup'
import { loadCloud } from '../../data/config'
import { downloadFile } from '../../utils/export'
import type { AppData } from '../../types'
import { ghostButton, sectionTitle, type SettingsProps } from './shared'

export function DataSection({ data, actions, mode, user, synced, pendingWrites }: SettingsProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirmRestore, setConfirmRestore] = useState<AppData | null>(null)

  const status =
    mode === 'local'
      ? { dot: 'rgb(var(--ink-ghost))', text: 'Somente neste navegador' }
      : pendingWrites
        ? { dot: '#ef8f4a', text: synced ? 'Enviando alterações…' : 'Sem internet — salvo no aparelho, envia ao reconectar' }
        : synced
          ? { dot: 'rgb(var(--in-bright))', text: 'Sincronizado na nuvem' }
          : { dot: '#ef8f4a', text: 'Sem internet — mostrando a cópia do aparelho' }

  const onFile = async (file: File) => {
    try {
      setConfirmRestore(parseBackup(await file.text()))
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Arquivo inválido', { tone: 'error' })
    }
  }

  return (
    <section className="card p-5 sm:p-[26px]">
      <h3 className={sectionTitle}>Seus dados</h3>
      <div className="flex items-center gap-2 mt-2 text-[13.5px]">
        <span className="w-2 h-2 rounded-full flex-none" style={{ background: status.dot }} />
        <span>{status.text}</span>
      </div>
      {user && <p className="text-[12.5px] text-ink-faint mt-1">Conectado como {user.email}</p>}
      {mode === 'local' && (
        <p className="text-[12.5px] text-ink-faint mt-1">
          Configure o Firebase (veja o README) para acessar de qualquer aparelho.
        </p>
      )}

      <div className="mt-5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13.5px] text-ink-muted">
            {data.transactions.length}{' '}
            {data.transactions.length === 1 ? 'lançamento' : 'lançamentos'} · planilha
          </span>
          <ExportButton items={data.transactions} filenamePrefix="saldo-lancamentos" />
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13.5px] text-ink-muted">Backup completo (renda, fixas, orçamento)</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  serializeBackup(data),
                  `saldo-backup-${new Date().toISOString().slice(0, 10)}.json`,
                  'application/json;charset=utf-8',
                )
              }
              className={ghostButton}
            >
              Baixar
            </button>
            <button type="button" onClick={() => fileRef.current?.click()} className={ghostButton}>
              Restaurar
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void onFile(f)
                e.target.value = ''
              }}
            />
          </div>
        </div>
      </div>

      {confirmRestore && (
        <div className="mt-4 p-4 rounded-xl bg-money-out-soft border border-money-out-line animate-fade-up">
          <p className="text-[13.5px]">
            Substituir tudo por este backup ({confirmRestore.transactions.length} lançamentos)? Os
            dados atuais serão apagados.
          </p>
          <div className="flex gap-2 mt-3">
            <button
              type="button"
              onClick={() => {
                actions.replaceAll(confirmRestore)
                setConfirmRestore(null)
                toast('Backup restaurado')
              }}
              className="press bg-money-out hover:bg-money-out/90 text-white rounded-[9px] px-3 py-[7px] text-[12.5px] font-semibold"
            >
              Substituir
            </button>
            <button type="button" onClick={() => setConfirmRestore(null)} className={ghostButton}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {mode === 'cloud' && (
        <button
          type="button"
          onClick={() => void loadCloud().then((c) => c.signOutCloud())}
          className="press mt-5 text-[13px] font-medium text-ink-muted hover:text-money-out"
        >
          Sair da conta
        </button>
      )}
    </section>
  )
}

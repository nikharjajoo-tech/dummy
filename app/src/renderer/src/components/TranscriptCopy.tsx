import { useEffect, useRef, useState } from 'react'
import { ActionTooltip } from './ActionTooltip'
import { Check, Copy } from './Icons'
import { t } from '../../../shared/i18n'

/** Dummy: one click puts the whole transcript on the clipboard, "[0:30] Name: what they said" per turn, like Share › Copy transcript */
export function TranscriptCopy({ id, disabled }: { id: string; disabled: boolean }) {
  const [state, setState] = useState<'idle' | 'copied' | 'nothing' | 'failed'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { clearTimeout(timer.current); setState('idle') }, [id])
  const copy = async () => {
    const r = await window.yogurt.share.copy(id, 'transcript', 'enhanced').catch(() => 'failed' as const)
    setState(r)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setState('idle'), 1600)
  }
  const label = state === 'copied' ? t('Copied') : state === 'nothing' ? t('Nothing to copy yet') : state === 'failed' ? t("Couldn't copy. Try again.") : t('Copy transcript')
  return <>
    <ActionTooltip><button type="button" data-testid="transcript-copy" data-state={state} className="ghost-btn workspace-icon transcript-copy" disabled={disabled} aria-label={label} onClick={() => void copy()}>
      {state === 'copied' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
    </button></ActionTooltip>
    <span className="sr-only" role="status" aria-live="polite">{state === 'idle' ? '' : label}</span>
  </>
}

import { useCallback, useEffect, useState } from 'react'
import { actionItemColumns, type ActionItem } from '../../../shared/actionItems'
import { en } from '../../../shared/i18n'
import { Check } from '../components/Icons'

/** the step's words without the notes' Markdown: bold marks and links become plain text */
export const plainStep = (text: string) => text.replace(/\*\*|__/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim()

const DONE_SHOWN = 30

/**
 * Dummy: every meeting's next steps on one page, in three columns: Mine, Waiting on others, and Done. Ticking one off
 * is saved at once; the list is read again whenever the window comes back to the front.
 */
export function ActionItems({ open }: { open: (id: string) => void }) {
  const [items, setItems] = useState<ActionItem[]>()
  const [failed, setFailed] = useState(false)
  const load = useCallback(() => {
    window.yogurt.actions.list().then((x) => { setItems(x); setFailed(false) }, (e) => { console.error('Reading action items failed', e); setFailed(true) })
  }, [])
  useEffect(() => {
    load()
    window.addEventListener('focus', load)
    return () => window.removeEventListener('focus', load)
  }, [load])

  const toggle = (item: ActionItem) => {
    const done = !item.done
    setItems((list) => list?.map((x) => (x.id === item.id ? { ...x, done, doneAt: done ? Date.now() : null } : x)))
    window.yogurt.actions.setDone(item.id, done).then((ok) => { if (!ok) load() }, () => load())
  }

  const columns = items && actionItemColumns(items)
  return <div className="native-home"><div className="native-library dummy-actions" data-testid="action-items">
    <div className="library-page-heading"><h1>{en('Action items')}</h1></div>
    <p className="dummy-actions-lead">{en('From the next steps in every meeting\'s notes.')}</p>
    {failed ? <p className="dummy-actions-empty" role="alert">{en('Action items could not be read.')} <button type="button" className="dummy-actions-link" onClick={load}>{en('Try again')}</button></p>
      : !columns ? <p className="dummy-actions-empty">{en('Loading…')}</p>
        : !items!.length ? <p className="dummy-actions-empty" data-testid="action-items-empty">{en('Next steps from your meetings show up here once their notes are written.')}</p>
          : <div className="dummy-actions-columns">
            <Column title={en('Mine')} items={columns.mine} open={open} toggle={toggle} testId="actions-mine" empty={en('Nothing for you to do.')} />
            <Column title={en('Waiting on others')} items={columns.waiting} open={open} toggle={toggle} testId="actions-waiting" empty={en('Nobody owes you anything.')} showOwner />
            <Column title={en('Done')} items={columns.done.slice(0, DONE_SHOWN)} count={columns.done.length} open={open} toggle={toggle} testId="actions-done" empty={en('Tick one off and it lands here.')} showOwner />
          </div>}
  </div></div>
}

function Column({ title, items, count, open, toggle, testId, empty, showOwner }: {
  title: string; items: ActionItem[]; count?: number; open: (id: string) => void; toggle: (item: ActionItem) => void
  testId: string; empty: string; showOwner?: boolean
}) {
  return <section className="dummy-actions-column" data-testid={testId} aria-label={title}>
    <h2>{title} <span>{count ?? items.length}</span></h2>
    {!items.length ? <p className="dummy-actions-none">{empty}</p> : <ul>
      {items.map((item) => <li key={item.id} className="dummy-action" data-done={item.done || undefined}>
        <button type="button" className="dummy-action-tick" aria-pressed={item.done} onClick={() => toggle(item)}
          aria-label={item.done ? en('Mark as not done: {step}', { step: plainStep(item.text) }) : en('Mark as done: {step}', { step: plainStep(item.text) })}>
          {item.done && <Check size={12} aria-hidden="true" />}
        </button>
        <div className="dummy-action-body">
          <span className="dummy-action-text">{plainStep(item.text)}</span>
          <span className="dummy-action-meta">
            {showOwner && !item.mine && <span className="dummy-action-owner">{item.owner}</span>}
            <button type="button" className="dummy-actions-link" onClick={() => open(item.meetingId)}>{item.meetingTitle}</button>
            <span>{new Date(item.startedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
          </span>
        </div>
      </li>)}
    </ul>}
  </section>
}

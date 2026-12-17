import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { collectActionItems, isActionItemId, type ActionItem, type ActionItemsFile, type MeetingNotes } from '../../shared/actionItems'

/** Dummy: which action items are ticked off, kept in action-items.json in the data folder (beside templates.json). */
export function actionItemStore(file: string) {
  const read = (): ActionItemsFile => {
    try {
      if (!existsSync(file)) return { done: {} }
      const raw = JSON.parse(readFileSync(file, 'utf8')) as Partial<ActionItemsFile>
      const done = raw.done && typeof raw.done === 'object'
        ? Object.fromEntries(Object.entries(raw.done).filter(([id, at]) => isActionItemId(id) && typeof at === 'number' && Number.isFinite(at)))
        : {}
      return { done }
    } catch (e) {
      console.error('action-items.json could not be read', e)
      return { done: {} }
    }
  }
  const write = (f: ActionItemsFile) => {
    const tmp = `${file}.tmp`
    writeFileSync(tmp, JSON.stringify(f, null, 2))
    renameSync(tmp, file)
  }
  return {
    list(meetings: MeetingNotes[], myName?: string | null): ActionItem[] {
      return collectActionItems(meetings, read().done, myName)
    },
    setDone(id: string, done: boolean, now = Date.now()): boolean {
      if (!isActionItemId(id)) return false
      const f = read()
      if (done) f.done[id] = f.done[id] ?? now
      else delete f.done[id]
      write(f)
      return true
    },
  }
}

/**
 * Dummy: action items, read from the "Next steps" section of every meeting's notes. The notes model writes each step as
 * "- **Name:** what they will do" (notes/enhance.ts), in any language, so the section is found by those bullets rather
 * than by its heading. Ticking one off is kept apart from the notes (main/dummy/actionItems.ts), so rewriting the notes
 * never loses it while the step's words stay the same.
 */

export type ActionItem = {
  id: string
  meetingId: string
  meetingTitle: string
  startedAt: number
  owner: string
  text: string
  /** the person these notes are for */
  mine: boolean
  done: boolean
  doneAt: number | null
}

export type ActionItemsFile = { done: Record<string, number> }

export type Step = { owner: string; text: string }

const STEP = /^[-*]\s+\*\*([^*\n]+?):\*\*\s*(.+)$/
const ITEM_ID = /^[\w-]{1,64}:[0-9a-z]{1,13}$/

export const isActionItemId = (x: unknown): x is string => typeof x === 'string' && ITEM_ID.test(x)

/** the next steps in a meeting's notes: the top-level "**Name:**" bullets of the last section that has any */
export function parseNextSteps(md: string | null | undefined): Step[] {
  if (!md) return []
  const sections = md.split(/^(?=#{1,3} )/m)
  for (let i = sections.length - 1; i >= 0; i--) {
    const steps = sections[i].split('\n').flatMap((line) => {
      const m = STEP.exec(line)
      if (!m) return []
      const owner = m[1].trim()
      const text = m[2].trim()
      return owner && text ? [{ owner, text }] : []
    })
    if (steps.length) return steps
  }
  return []
}

const fold = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()

/** "You" (as the notes are told to write it), or the person's own name */
export function isMine(owner: string, myName?: string | null): boolean {
  const o = fold(owner)
  if (['you', 'me', 'myself', 'i'].includes(o)) return true
  const me = myName ? fold(myName) : ''
  return !!me && (o === me || o === me.split(' ')[0])
}

/** a short, stable hash (FNV-1a, base 36): the same step in the same meeting keeps its id */
function hash(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(36)
}

export const actionItemId = (meetingId: string, step: Step) => `${meetingId}:${hash(`${fold(step.owner)}\n${fold(step.text)}`)}`

export type MeetingNotes = { id: string; title: string; startedAt: number; enhanced: string | null }

/** every step of these meetings, newest meeting first, each marked mine and done */
export function collectActionItems(meetings: MeetingNotes[], done: Record<string, number>, myName?: string | null): ActionItem[] {
  const seen = new Set<string>()
  return [...meetings].sort((a, b) => b.startedAt - a.startedAt).flatMap((m) => parseNextSteps(m.enhanced).flatMap((step) => {
    const id = actionItemId(m.id, step)
    if (seen.has(id)) return []
    seen.add(id)
    const doneAt = done[id] ?? null
    return [{ id, meetingId: m.id, meetingTitle: m.title, startedAt: m.startedAt, owner: step.owner, text: step.text, mine: isMine(step.owner, myName), done: doneAt !== null, doneAt }]
  }))
}

export type ActionItemColumns = { mine: ActionItem[]; waiting: ActionItem[]; done: ActionItem[] }

/** Mine and Waiting on others, open ones only; Done, most recently ticked first */
export function actionItemColumns(items: ActionItem[]): ActionItemColumns {
  return {
    mine: items.filter((x) => x.mine && !x.done),
    waiting: items.filter((x) => !x.mine && !x.done),
    done: items.filter((x) => x.done).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0)),
  }
}

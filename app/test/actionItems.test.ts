import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { actionItemColumns, actionItemId, collectActionItems, isActionItemId, isMine, parseNextSteps } from '../src/shared/actionItems'
import { actionItemStore } from '../src/main/dummy/actionItems'
import { plainStep } from '../src/renderer/src/screens/ActionItems'

const NOTES = `## Pricing
- We agreed on two tiers
  - **Note:** this is a detail, not a step
## Next steps
- **You:** send the pricing sheet to Priya by Friday
- **Priya:** decide who owns the dashboard
- **The designer:** share the mockups
`

describe('parseNextSteps', () => {
  it('reads the "**Name:**" bullets of the last section that has them', () => {
    expect(parseNextSteps(NOTES)).toEqual([
      { owner: 'You', text: 'send the pricing sheet to Priya by Friday' },
      { owner: 'Priya', text: 'decide who owns the dashboard' },
      { owner: 'The designer', text: 'share the mockups' },
    ])
  })
  it('finds the section by its bullets, whatever its heading or language', () => {
    expect(parseNextSteps('## Resumen\n- algo\n## Próximos pasos\n- **Tú:** enviar el correo')).toEqual([{ owner: 'Tú', text: 'enviar el correo' }])
  })
  it('ignores nested bullets and notes with no steps', () => {
    expect(parseNextSteps('## Topic\n- point\n  - **Bob:** nested, not a step')).toEqual([])
    expect(parseNextSteps(null)).toEqual([])
    expect(parseNextSteps('')).toEqual([])
  })
})

describe('isMine', () => {
  it('is "You", or the person\'s own name or first name', () => {
    expect(isMine('You')).toBe(true)
    expect(isMine('you')).toBe(true)
    expect(isMine('Priya')).toBe(false)
    expect(isMine('Nikhar Jajoo', 'Nikhar Jajoo')).toBe(true)
    expect(isMine('Nikhar', 'Nikhar Jajoo')).toBe(true)
    expect(isMine('Jajoo team', 'Nikhar Jajoo')).toBe(false)
  })
})

describe('collectActionItems', () => {
  const meetings = [
    { id: 'old', title: 'Old sync', startedAt: 1, enhanced: '## Next steps\n- **Arjun:** book the review' },
    { id: 'new', title: 'Product sync', startedAt: 2, enhanced: NOTES },
    { id: 'none', title: 'No notes', startedAt: 3, enhanced: null },
  ]
  it('lists every step, newest meeting first, with stable ids', () => {
    const items = collectActionItems(meetings, {})
    expect(items.map((x) => [x.meetingId, x.owner, x.mine])).toEqual([
      ['new', 'You', true], ['new', 'Priya', false], ['new', 'The designer', false], ['old', 'Arjun', false],
    ])
    expect(items.every((x) => isActionItemId(x.id))).toBe(true)
    expect(collectActionItems(meetings, {})[0].id).toBe(items[0].id)
  })
  it('keeps the id when only spacing or case changes, and marks done ones', () => {
    const id = actionItemId('new', { owner: 'You', text: 'send the pricing sheet to Priya by Friday' })
    expect(actionItemId('new', { owner: 'you', text: 'Send the  pricing sheet to Priya by Friday' })).toBe(id)
    const items = collectActionItems(meetings, { [id]: 50 })
    expect(items.find((x) => x.id === id)).toMatchObject({ done: true, doneAt: 50 })
  })
  it('puts open ones in Mine or Waiting, done ones newest first', () => {
    const items = collectActionItems(meetings, {})
    const done = { [items[1].id]: 10, [items[3].id]: 20 }
    const cols = actionItemColumns(collectActionItems(meetings, done))
    expect(cols.mine.map((x) => x.owner)).toEqual(['You'])
    expect(cols.waiting.map((x) => x.owner)).toEqual(['The designer'])
    expect(cols.done.map((x) => x.owner)).toEqual(['Arjun', 'Priya'])
  })
})

describe('actionItemStore', () => {
  const file = () => join(mkdtempSync(join(tmpdir(), 'dummy-actions-')), 'action-items.json')
  const meetings = [{ id: 'm1', title: 'Sync', startedAt: 1, enhanced: NOTES }]
  it('ticks off and back, and keeps it in the file', () => {
    const f = file()
    const store = actionItemStore(f)
    const [first] = store.list(meetings)
    expect(store.setDone(first.id, true, 99)).toBe(true)
    expect(actionItemStore(f).list(meetings)[0]).toMatchObject({ done: true, doneAt: 99 })
    expect(JSON.parse(readFileSync(f, 'utf8')).done[first.id]).toBe(99)
    expect(store.setDone(first.id, false)).toBe(true)
    expect(store.list(meetings)[0].done).toBe(false)
  })
  it('refuses ids that are not action item ids and drops them from a damaged file', () => {
    const f = file()
    expect(actionItemStore(f).setDone('../etc', true)).toBe(false)
    writeFileSync(f, JSON.stringify({ done: { 'bad id': 1, 'm1:abc': 'x', 'm1:ok1': 5 } }))
    expect(JSON.stringify(actionItemStore(f).list([]))).toBe('[]')
    writeFileSync(f, '{ not json')
    expect(actionItemStore(f).list(meetings).every((x) => !x.done)).toBe(true)
  })
})

describe('plainStep', () => {
  it('drops bold marks and keeps link words', () => {
    expect(plainStep('send **the sheet** via [Drive](https://x.y)')).toBe('send the sheet via Drive')
  })
})

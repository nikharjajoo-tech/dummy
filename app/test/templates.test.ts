import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { AUTO, BUILT_IN_TEMPLATES, GENERAL, cleanTemplate, hasKeyword, pickTemplate, templateRules, type Template } from '../src/shared/templates'
import { enhancePrompt } from '../src/main/notes/enhance'
import { templateStore } from '../src/main/dummy/templates'
import { parseKeywords, parseSections } from '../src/renderer/src/components/TemplatesSettings'

const pick = (title: string, eventTitle?: string, list: Template[] = BUILT_IN_TEMPLATES) => pickTemplate(list, { title, eventTitle }).id

describe('pickTemplate', () => {
  it.each([
    ['Weekly 1:1 with Priya', 'one-on-one'],
    ['Nikhar / Sam one-on-one', 'one-on-one'],
    ['Daily Stand-up', 'standup'],
    ['Interview with Acme for AI PM', 'job-interview'],
    ['Recruiter screening call', 'job-interview'],
    ['Interview: candidate Ravi Kumar', 'hiring-interview'],
    ['Acme discovery call', 'client-call'],
    ['Q1 roadmap planning', 'project-review'],
    ['Lunch', GENERAL],
    ['', GENERAL],
  ])('%s → %s', (title, id) => expect(pick(title)).toBe(id))

  it('reads the calendar event title too', () => expect(pick('Untitled meeting', 'Sprint retro')).toBe('project-review'))
  it('matches whole words only', () => {
    expect(hasKeyword('Design reviewer sync', 'review')).toBe(false)
    expect(hasKeyword('Design review', 'review')).toBe(true)
    expect(hasKeyword('STANDUP', 'standup')).toBe(true)
  })
  it('tries their own templates first', () => {
    const own: Template = { id: 'custom-x', name: 'PRD review', keywords: ['prd'], sections: [{ title: 'Problem', guide: 'g' }] }
    expect(pick('PRD review for search', undefined, [...BUILT_IN_TEMPLATES, own])).toBe('custom-x')
  })
})

describe('templateRules and the notes prompt', () => {
  const base = { title: 'Weekly 1:1', attendees: [], mine: '', transcript: 'You: hello', language: 'English' }
  it('General keeps the topic-by-topic summary', () => {
    expect(templateRules(BUILT_IN_TEMPLATES[0], 'English')).toEqual([])
    expect(enhancePrompt({ ...base, template: BUILT_IN_TEMPLATES[0] })).toBe(enhancePrompt(base))
  })
  it('a template replaces the topics with its sections, in order', () => {
    const t = BUILT_IN_TEMPLATES.find((x) => x.id === 'one-on-one')!
    const prompt = enhancePrompt({ ...base, template: t })
    expect(prompt).toContain('These are "1:1" notes')
    expect(prompt).not.toContain('One "## " section per topic')
    const at = t.sections.map((x) => prompt.indexOf(`"## ${x.title}"`))
    expect(at.every((n) => n > 0)).toBe(true)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
    expect(prompt).toContain('## Updates\n- <point>')
    // the transcript still leads, so what was read in during the meeting is reused
    expect(prompt.startsWith('Here is the transcript of a meeting.')).toBe(true)
  })
})

describe('cleanTemplate', () => {
  it('needs a name and a section', () => {
    expect(cleanTemplate({ name: '', sections: [{ title: 'A' }] })).toBeUndefined()
    expect(cleanTemplate({ name: 'X', sections: [] })).toBeUndefined()
    expect(cleanTemplate('nope')).toBeUndefined()
  })
  it('trims, drops heading marks and fills a missing guide', () => {
    expect(cleanTemplate({ name: '  PRD  review ', keywords: ['prd', 'prd', ' '], sections: [{ title: '## Problem ' }] }))
      .toEqual({ name: 'PRD review', keywords: ['prd'], sections: [{ title: 'Problem', guide: 'what was said about this' }] })
  })
})

describe('the settings form', () => {
  it('reads sections one a line and keywords by comma', () => {
    expect(parseSections('Problem: what hurts\n\nNext steps')).toEqual([{ title: 'Problem', guide: 'what hurts' }, { title: 'Next steps', guide: '' }])
    expect(parseKeywords('prd, spec ,')).toEqual(['prd', 'spec'])
  })
})

describe('templateStore', () => {
  const fresh = () => join(mkdtempSync(join(tmpdir(), 'dummy-templates-')), 'templates.json')
  it('picks from the title until a template is chosen, and back on Auto', () => {
    const store = templateStore(fresh())
    expect(store.choice('m1', { title: 'Daily standup' })).toMatchObject({ chosen: AUTO, picked: 'standup' })
    expect(store.choose('m1', 'client-call')).toBe(true)
    expect(store.choice('m1', { title: 'Daily standup' })).toMatchObject({ chosen: 'client-call', picked: 'client-call' })
    expect(store.templateFor({ id: 'm1', title: 'Daily standup' }).id).toBe('client-call')
    expect(store.choose('m1', AUTO)).toBe(true)
    expect(store.templateFor({ id: 'm1', title: 'Daily standup' }).id).toBe('standup')
    expect(store.choose('m1', 'no-such')).toBe(false)
  })
  it('adds, changes and removes their own, and a removed one stops being chosen', () => {
    const file = fresh()
    const store = templateStore(file)
    const made = store.save({ name: 'PRD review', keywords: ['prd'], sections: [{ title: 'Problem', guide: 'what hurts' }] })!
    expect(made.id).toMatch(/^custom-/)
    expect(store.templateFor({ id: 'm2', title: 'PRD for search' }).id).toBe(made.id)
    expect(store.save({ name: 'PRD review v2', keywords: [], sections: [{ title: 'Problem', guide: 'x' }] }, made.id)?.name).toBe('PRD review v2')
    expect(store.save({ name: 'x', sections: [{ title: 'y' }] }, 'custom-missing')).toBeUndefined()
    store.choose('m2', made.id)
    expect(store.remove(made.id)).toBe(true)
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ custom: [], chosen: {} })
    expect(store.remove(made.id)).toBe(false)
  })
  it('survives a damaged file', () => {
    const file = fresh()
    writeFileSync(file, '{not json')
    expect(templateStore(file).all()).toEqual(BUILT_IN_TEMPLATES)
    writeFileSync(file, JSON.stringify({ custom: [{ id: '../evil', name: 'x', sections: [{ title: 'y' }] }], chosen: { m: 5 } }))
    expect(templateStore(file).all()).toEqual(BUILT_IN_TEMPLATES)
  })
})

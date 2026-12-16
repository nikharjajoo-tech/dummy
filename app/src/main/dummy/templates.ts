import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import {
  AUTO, BUILT_IN_TEMPLATES, CUSTOM_TEMPLATES_MAX, cleanTemplate, pickTemplate, type Template, type TemplateChoice,
} from '../../shared/templates'

/**
 * Dummy: the person's own templates and the template chosen for each meeting, kept in templates.json in the data
 * folder (beside settings.json), so Yogurt's database stays as it is.
 */
type File = { custom: Template[]; chosen: Record<string, string> }

export function templateStore(file: string) {
  const read = (): File => {
    try {
      if (!existsSync(file)) return { custom: [], chosen: {} }
      const raw = JSON.parse(readFileSync(file, 'utf8')) as Partial<File>
      const custom = Array.isArray(raw.custom)
        ? raw.custom.flatMap((x) => {
          const t = cleanTemplate(x)
          const id = (x as Template)?.id
          return t && typeof id === 'string' && /^custom-[\w-]{1,64}$/.test(id) ? [{ ...t, id }] : []
        })
        : []
      const chosen = raw.chosen && typeof raw.chosen === 'object' ? Object.fromEntries(Object.entries(raw.chosen).filter(([, v]) => typeof v === 'string')) : {}
      return { custom, chosen }
    } catch (e) {
      console.error('templates.json could not be read', e)
      return { custom: [], chosen: {} }
    }
  }
  const write = (f: File) => {
    const tmp = `${file}.tmp`
    writeFileSync(tmp, JSON.stringify(f, null, 2))
    renameSync(tmp, file)
  }
  const all = (f = read()): Template[] => [...BUILT_IN_TEMPLATES, ...f.custom]

  return {
    all: () => all(),
    /** what the meeting is set to, the template that setting gives, and the list to choose from */
    choice(meetingId: string, m: { title?: string | null; eventTitle?: string | null } | undefined): TemplateChoice {
      const f = read()
      const templates = all(f)
      const set = f.chosen[meetingId]
      const chosen = set && templates.some((t) => t.id === set) ? set : AUTO
      const picked = chosen === AUTO ? pickTemplate(templates, m ?? {}).id : chosen
      return { templates, chosen, picked }
    },
    /** the template a meeting's notes are written with */
    templateFor(m: { id: string; title?: string | null; eventTitle?: string | null }): Template {
      const f = read()
      const templates = all(f)
      return templates.find((t) => t.id === f.chosen[m.id]) ?? pickTemplate(templates, m)
    },
    choose(meetingId: string, templateId: string): boolean {
      const f = read()
      if (templateId === AUTO) delete f.chosen[meetingId]
      else if (all(f).some((t) => t.id === templateId)) f.chosen[meetingId] = templateId
      else return false
      write(f)
      return true
    },
    /** adds a template (no id) or changes one of theirs; the saved template, or undefined when it isn't one */
    save(x: unknown, id?: string): Template | undefined {
      const t = cleanTemplate(x)
      if (!t) return undefined
      const f = read()
      if (id) {
        const at = f.custom.findIndex((c) => c.id === id)
        if (at === -1) return undefined
        f.custom[at] = { ...t, id }
        write(f)
        return f.custom[at]
      }
      if (f.custom.length >= CUSTOM_TEMPLATES_MAX) return undefined
      const made = { ...t, id: `custom-${randomUUID()}` }
      f.custom.push(made)
      write(f)
      return made
    },
    /** removes one of theirs; meetings set to it go back to Auto */
    remove(id: string): boolean {
      const f = read()
      const before = f.custom.length
      f.custom = f.custom.filter((c) => c.id !== id)
      if (f.custom.length === before) return false
      for (const [m, t] of Object.entries(f.chosen)) if (t === id) delete f.chosen[m]
      write(f)
      return true
    },
  }
}
export type TemplateStore = ReturnType<typeof templateStore>

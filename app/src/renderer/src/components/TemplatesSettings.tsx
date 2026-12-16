import { useEffect, useState } from 'react'
import { en } from '../../../shared/i18n'
import { SECTION_GUIDE_MAX, TEMPLATE_SECTIONS_MAX, type Template, type TemplateSection } from '../../../shared/templates'
import { templateName } from './TemplatePicker'

/**
 * Dummy: Settings › Recording & notes › Templates. The built-in templates, and the person's own: a name, the words in a
 * meeting's title that pick it, and its sections, one a line as "Heading: what goes in it".
 */
type Draft = { id?: string; name: string; keywords: string; sections: string }

const toLines = (sections: TemplateSection[]) => sections.map((x) => `${x.title}: ${x.guide}`).join('\n')
export function parseSections(text: string): TemplateSection[] {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, TEMPLATE_SECTIONS_MAX).map((l) => {
    const at = l.indexOf(':')
    return at === -1 ? { title: l, guide: '' } : { title: l.slice(0, at).trim(), guide: l.slice(at + 1).trim().slice(0, SECTION_GUIDE_MAX) }
  }).filter((x) => x.title)
}
export const parseKeywords = (text: string) => text.split(',').map((k) => k.trim()).filter(Boolean)

export function TemplatesSettings() {
  const [list, setList] = useState<Template[]>()
  const [draft, setDraft] = useState<Draft>()
  const [open, setOpen] = useState<string>()
  const [error, setError] = useState('')
  const load = () => { void window.yogurt.templates.list().then(setList, () => setList([])) }
  useEffect(load, [])

  const save = async () => {
    if (!draft) return
    const saved = await window.yogurt.templates.save({ name: draft.name, keywords: parseKeywords(draft.keywords), sections: parseSections(draft.sections) }, draft.id)
    if (!saved) { setError(en('A template needs a name and at least one section.')); return }
    setDraft(undefined); setError(''); load()
  }
  const remove = async (id: string) => { await window.yogurt.templates.remove(id); if (draft?.id === id) setDraft(undefined); load() }

  return <div data-testid="settings-templates">
    <div className="settings-group">
      <p className="settings-description templates-intro">{en('A template sets the sections of a summary. Each meeting uses the first template whose words appear in its title, your own templates first, or General. You can pick another one when you regenerate a summary.')}</p>
      {list?.map((x) => <div key={x.id} className="settings-row templates-row" data-testid={`template-${x.id}`}>
        <div className="settings-row-copy">
          <button type="button" className="templates-name" aria-expanded={open === x.id} onClick={() => setOpen(open === x.id ? undefined : x.id)}>
            <span className="settings-label">{templateName(x)}</span>
          </button>
          <p className="settings-description">{x.id === 'general' ? en('Topic by topic, as each meeting needs.') : x.keywords.length ? en('Picked by: {words}', { words: x.keywords.join(', ') }) : en('Only when you pick it')}</p>
          {open === x.id && x.sections.length > 0 && <ul className="templates-sections">{x.sections.map((sec) => <li key={sec.title}><strong>{sec.title}</strong>: {sec.guide}</li>)}</ul>}
        </div>
        {!x.builtIn && <div className="templates-actions">
          <button type="button" className="workspace-button" onClick={() => { setError(''); setDraft({ id: x.id, name: x.name, keywords: x.keywords.join(', '), sections: toLines(x.sections) }) }}>{en('Edit')}</button>
          <button type="button" className="workspace-button" data-testid={`template-delete-${x.id}`} onClick={() => { void remove(x.id) }}>{en('Delete')}</button>
        </div>}
      </div>)}
    </div>
    {draft ? <form className="settings-group templates-form" data-testid="template-form" onSubmit={(e) => { e.preventDefault(); void save() }}>
      <label className="templates-field"><span className="settings-label">{en('Name')}</span>
        <input data-testid="template-name" className="summary-regenerate-input" value={draft.name} maxLength={60} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder={en('Product review')} />
      </label>
      <label className="templates-field"><span className="settings-label">{en('Words in the title that pick it')}</span>
        <input data-testid="template-keywords" className="summary-regenerate-input" value={draft.keywords} onChange={(e) => setDraft({ ...draft, keywords: e.target.value })} placeholder={en('product review, PRD, spec')} />
        <span className="settings-description">{en('Separate them with commas. Leave empty to use it only when you pick it.')}</span>
      </label>
      <label className="templates-field"><span className="settings-label">{en('Sections')}</span>
        <textarea data-testid="template-sections" className="templates-textarea" rows={7} value={draft.sections} onChange={(e) => setDraft({ ...draft, sections: e.target.value })}
          placeholder={en('One a line, as “Heading: what goes in it”. For example:\nProblem: what users are struggling with\nProposal: what was suggested and why\nNext steps: who will do what')} />
      </label>
      {error && <p role="alert" className="settings-description templates-error">{error}</p>}
      <div className="templates-actions">
        <button type="button" className="workspace-button" onClick={() => { setDraft(undefined); setError('') }}>{en('Cancel')}</button>
        <button type="submit" data-testid="template-save" className="workspace-button primary">{en('Save')}</button>
      </div>
    </form> : <div className="settings-group"><button type="button" data-testid="template-new" className="workspace-button" onClick={() => { setError(''); setDraft({ name: '', keywords: '', sections: '' }) }}>{en('New template')}</button></div>}
  </div>
}

import { useEffect, useState } from 'react'
import { en, t } from '../../../shared/i18n'
import { AUTO, type Template, type TemplateChoice } from '../../../shared/templates'

/** a template's name as shown: the built-in ones in the app's language */
export const templateName = (x: Template) => (x.builtIn ? t(x.name) : x.name)

/**
 * Dummy: which template a meeting's summary is written with, above the note in "Regenerate summary". A choice is
 * saved as it is made, so the next summary (this one, or one written again for new people) uses it.
 */
export function TemplatePicker({ meetingId, active }: { meetingId: string; active: boolean }) {
  const [choice, setChoice] = useState<TemplateChoice>()
  useEffect(() => {
    if (!active) return
    let live = true
    void window.yogurt.templates.forMeeting(meetingId).then((c) => { if (live) setChoice(c) }, () => {})
    return () => { live = false }
  }, [active, meetingId])
  if (!choice) return null
  const picked = choice.templates.find((x) => x.id === choice.picked)
  const change = (id: string) => {
    setChoice({ ...choice, chosen: id, picked: id === AUTO ? choice.picked : id })
    void window.yogurt.templates.choose(meetingId, id).then(() => window.yogurt.templates.forMeeting(meetingId)).then(setChoice, () => {})
  }
  return <label className="summary-regenerate-template">
    <span>{en('Template')}</span>
    <select data-testid="note-template" className="summary-regenerate-select" value={choice.chosen} onChange={(e) => change(e.target.value)}>
      <option value={AUTO}>{choice.chosen === AUTO && picked ? en('Auto ({name})', { name: templateName(picked) }) : en('Auto')}</option>
      {choice.templates.map((x) => <option key={x.id} value={x.id}>{templateName(x)}</option>)}
    </select>
  </label>
}

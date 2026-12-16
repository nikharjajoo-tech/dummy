/**
 * Dummy: note templates. A template says which "## " sections a meeting's summary has, in what order, and what goes
 * in each. "General" is Yogurt's own topic-by-topic summary (no fixed sections). A meeting uses the template chosen
 * for it, or else the first template whose keywords appear in its title or calendar event's title.
 */

export type TemplateSection = { title: string; guide: string }
export type Template = {
  id: string; name: string
  /** words or short phrases in a meeting's title that pick this template ("standup", "1:1") */
  keywords: string[]
  /** empty: the General summary, topic by topic */
  sections: TemplateSection[]
  builtIn?: boolean
}
/** what a meeting is set to: a template's id, or AUTO to pick from its title */
export const AUTO = 'auto'
export const GENERAL = 'general'

export const TEMPLATE_NAME_MAX = 60
export const TEMPLATE_KEYWORDS_MAX = 20
export const TEMPLATE_SECTIONS_MAX = 12
export const SECTION_TITLE_MAX = 60
export const SECTION_GUIDE_MAX = 300
export const CUSTOM_TEMPLATES_MAX = 50

const s = (title: string, guide: string): TemplateSection => ({ title, guide })
const NEXT = s('Next steps', 'who will do what after the meeting')

export const BUILT_IN_TEMPLATES: Template[] = [
  { id: GENERAL, name: 'General', keywords: [], sections: [], builtIn: true },
  {
    id: 'one-on-one', name: '1:1', builtIn: true,
    keywords: ['1:1', '1-1', '1 on 1', 'one on one', 'one-on-one', '1on1', 'check-in', 'check in', 'catch up', 'catch-up'],
    sections: [
      s('Updates', 'what each person has been working on and how it is going'),
      s('Challenges and blockers', 'problems, worries and anything in the way'),
      s('Feedback', 'feedback given or asked for, in either direction'),
      s('Growth and goals', 'career, learning and longer-term goals, if talked about'),
      s('Decisions', 'what was agreed'),
      NEXT,
    ],
  },
  {
    id: 'standup', name: 'Standup', builtIn: true,
    keywords: ['standup', 'stand-up', 'stand up', 'daily sync', 'daily scrum', 'scrum', 'huddle', 'daily'],
    sections: [
      s('Done since last time', 'what each person finished, one bullet per person'),
      s('Working on next', 'what each person will work on now, one bullet per person'),
      s('Blockers', 'what is stopping someone, and who can help'),
      NEXT,
    ],
  },
  {
    id: 'hiring-interview', name: "Hiring interview (I'm interviewing)", builtIn: true,
    keywords: ['candidate', 'hiring panel', 'interview debrief', 'debrief'],
    sections: [
      s('Candidate background', 'experience, current role and what they are looking for'),
      s('Strengths', 'what stood out positively, with the evidence from their answers'),
      s('Concerns', 'gaps, weak answers or risks, with the evidence'),
      s('Key questions and answers', 'the most telling questions and how they answered'),
      s('Logistics', 'notice period, pay expectations, location and timeline, if mentioned'),
      NEXT,
    ],
  },
  {
    id: 'job-interview', name: "Job interview (I'm the candidate)", builtIn: true,
    keywords: ['interview', 'screening', 'screen call', 'recruiter', 'hr round', 'hiring manager', 'technical round', 'final round', 'case study round'],
    sections: [
      s('About the role and company', 'the role, team, product, expectations and anything the company shared about itself'),
      s('Questions I was asked', 'each question they asked "You", and the gist of how "You" answered'),
      s('My questions and their answers', 'what "You" asked them, and what they said'),
      s('Signals', 'how it seemed to go: interest, concerns or doubts they voiced, and things to improve next time'),
      s('Process, pay and timeline', 'next rounds, who decides, salary or notice period if mentioned, and when to expect news'),
      NEXT,
    ],
  },
  {
    id: 'client-call', name: 'Client call', builtIn: true,
    keywords: ['client', 'customer', 'demo', 'sales', 'discovery', 'kickoff', 'kick-off', 'proposal', 'pitch', 'onboarding', 'qbr'],
    sections: [
      s('Client context', 'who they are, their situation and who was on their side'),
      s('Needs and problems', 'what they want to achieve and what is hard for them today'),
      s('What we proposed', 'solutions, scope or demos shown and how they reacted'),
      s('Questions and objections', 'their questions, doubts and pushback, and the answers given'),
      s('Commercials and timeline', 'pricing, budget, contract, dates and deadlines mentioned'),
      s('Decisions', 'what was agreed'),
      NEXT,
    ],
  },
  {
    id: 'project-review', name: 'Planning or project review', builtIn: true,
    keywords: ['planning', 'roadmap', 'sprint', 'review', 'retro', 'retrospective', 'status', 'steering', 'project sync', 'weekly sync'],
    sections: [
      s('Goals', 'what the project or period is trying to achieve'),
      s('Progress', 'where things stand, with numbers and dates'),
      s('Risks and issues', 'what could go wrong or is already going wrong, and the plan for it'),
      s('Decisions', 'what was decided, and why'),
      s('Open questions', 'what is still undecided and who will answer it'),
      NEXT,
    ],
  },
]

/** lower case, accents and punctuation spacing folded, so "Stand-Up" and "standup" both match their keyword */
const fold = (x: string) => x.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()
const escape = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** whether a keyword appears in the text as its own word or phrase ("review" in "Design review", not in "reviewer") */
export function hasKeyword(text: string, keyword: string): boolean {
  const k = fold(keyword)
  if (!k) return false
  return new RegExp(`(?<![\\p{L}\\p{N}])${escape(k)}(?![\\p{L}\\p{N}])`, 'u').test(fold(text))
}

/**
 * The template a meeting's title picks: the person's own templates first, then the built-in ones in order, the first
 * with a keyword in the title or the event's title. General when none matches.
 */
export function pickTemplate(templates: Template[], o: { title?: string | null; eventTitle?: string | null }): Template {
  const text = [o.title, o.eventTitle].filter(Boolean).join(' \n ')
  const general = templates.find((t) => t.id === GENERAL) ?? BUILT_IN_TEMPLATES[0]
  if (!text.trim()) return general
  const ordered = [...templates.filter((t) => !t.builtIn), ...templates.filter((t) => t.builtIn)]
  return ordered.find((t) => t.id !== GENERAL && t.keywords.some((k) => hasKeyword(text, k))) ?? general
}

/** the lines the notes prompt gets for a template with sections: none for General */
export function templateRules(t: Template | undefined, notesLanguage: string): string[] {
  if (!t || !t.sections.length) return []
  return [
    `- These are "${t.name}" notes: use exactly these "## " sections, in this order, with these headings (in ${notesLanguage}). Under each, what goes in it:`,
    ...t.sections.map((x) => `  - "## ${x.title}": ${x.guide}`),
    '- Leave out a section the meeting had nothing for, rather than writing "None" or "Not discussed". Never add sections of your own. Anything important that fits no section goes in the closest one.',
  ]
}

export type TemplateChoice = { templates: Template[]; chosen: string; picked: string }

/** a custom template as the window sent it, checked and trimmed; undefined when it can't be one */
export function cleanTemplate(x: unknown): Omit<Template, 'id' | 'builtIn'> | undefined {
  if (!x || typeof x !== 'object') return undefined
  const o = x as Record<string, unknown>
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')
  const name = str(o.name, TEMPLATE_NAME_MAX)
  if (!name) return undefined
  const keywords = Array.isArray(o.keywords) ? [...new Set(o.keywords.map((k) => str(k, 40)).filter(Boolean))].slice(0, TEMPLATE_KEYWORDS_MAX) : []
  const sections = Array.isArray(o.sections)
    ? o.sections.flatMap((v) => {
      const sec = v && typeof v === 'object' ? (v as Record<string, unknown>) : {}
      const title = str(sec.title, SECTION_TITLE_MAX).replace(/^#+\s*/, '')
      return title ? [{ title, guide: str(sec.guide, SECTION_GUIDE_MAX) || 'what was said about this' }] : []
    }).slice(0, TEMPLATE_SECTIONS_MAX)
    : []
  if (!sections.length) return undefined
  return { name, keywords, sections }
}

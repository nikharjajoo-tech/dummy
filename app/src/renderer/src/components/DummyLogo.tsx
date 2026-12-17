import { BRAND } from '../../../shared/brand'
import { LOCKUP_PILLS, LOGO_LIGHT, MARK, PILLS, PILL_WIDTH, WORDMARK_FONT } from '../../../shared/logo'

type Props = {
  /** the pills alone, or the pills with the name */
  variant?: 'mark' | 'lockup'
  /** the height in px; the mark is square, the lockup about 4 times as wide */
  size?: number
  /** colour: the brand colours, light and dark from dummy-theme.css. mono: one colour, from the text colour (currentColor) */
  tone?: 'color' | 'mono'
  className?: string
  /** read out by screen readers; leave out where the name is said next to it */
  label?: string | false
}

// before dummy-theme.css loads (a window's first paint, a test) the light colours stand in
const fill = (i: number) => `var(--logo-pill-${i + 1}, ${LOGO_LIGHT.pills[i]})`

/** Dummy's logo: the 3-pill voice wave, and with variant="lockup" the serif name after it. */
export function DummyLogo({ variant = 'mark', size = 28, tone = 'color', className = '', label = BRAND }: Props) {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const }
  const mono = tone === 'mono'
  if (variant === 'lockup') return (
    <svg data-testid="wordmark" {...a11y} height={size} width={size * 520 / 128} viewBox="0 0 520 128" fill="none" className={`dummy-logo shrink-0 ${className}`}>
      {LOCKUP_PILLS.map((p, i) => <rect key={i} x={p.x} y={p.y} width={PILL_WIDTH} height={p.h} rx={PILL_WIDTH / 2} fill={mono ? 'currentColor' : fill(i)} />)}
      <text x="112" y="92" fill={mono ? 'currentColor' : `var(--logo-word, ${LOGO_LIGHT.word})`} fontFamily={WORDMARK_FONT} fontSize="84" fontWeight="600" letterSpacing="-1.5">{BRAND}</text>
    </svg>
  )
  return (
    <svg data-testid="logo" {...a11y} width={size} height={size} viewBox="0 0 128 128" fill="none" className={`dummy-logo shrink-0 ${className}`}>
      {mono ? <path d={MARK} fill="currentColor" /> : PILLS.map((p, i) => <rect key={i} x={p.x} y={p.y} width={PILL_WIDTH} height={p.h} rx={PILL_WIDTH / 2} fill={fill(i)} />)}
    </svg>
  )
}

/**
 * Dummy's mark: three pills of a voice wave on a 128-unit square (short, tall, medium). scripts/dummy-icons.cjs draws
 * every packaged icon from the same numbers.
 */
export const PILL_WIDTH = 18
export const PILLS = [{ x: 23, y: 42, h: 44 }, { x: 55, y: 18, h: 92 }, { x: 87, y: 34, h: 60 }] as const
/** the lockup sets the pills closer together, with the name after them */
export const LOCKUP_PILLS = [{ x: 12, y: 42, h: 44 }, { x: 40, y: 18, h: 92 }, { x: 68, y: 34, h: 60 }] as const

const pill = ({ x, y, h }: { x: number; y: number; h: number }) => {
  const r = PILL_WIDTH / 2
  return `M${x} ${y + r}A${r} ${r} 0 0 1 ${x + PILL_WIDTH} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x} ${y + h - r}Z`
}
/** the mark as one outline, for one-colour uses (a clip, the boot screen, white on the recording pill) */
export const MARK = PILLS.map(pill).join('')
/** Fits the 128-unit mark to the same 100-unit canvas as the app icon and recording controls. */
export const MARK_FIT = 'scale(0.78125)'

/** the brand colours: the pills short, tall, medium, then the name */
export const LOGO_LIGHT = { pills: ['#1E1D1A', '#2F6B57', '#9CC7B5'], word: '#161513', paper: '#FBF8F1' } as const
export const LOGO_DARK = { pills: ['#EDE9E0', '#86C9AF', '#4D8B74'], word: '#EDE9E0', paper: '#171614' } as const
export const WORDMARK_FONT = "'New York', 'Iowan Old Style', Georgia, serif"

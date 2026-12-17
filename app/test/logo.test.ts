import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { LOCKUP_PILLS, LOGO_DARK, LOGO_LIGHT, MARK, PILLS } from '../src/shared/logo'
import { DummyLogo } from '../src/renderer/src/components/DummyLogo'

const build = (name: string) => readFileSync(join(import.meta.dirname, '../build', name), 'utf8')
const rects = (text: string) => [...text.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="18" height="([\d.]+)" rx="9"/g)].map(m => ({ x: +m[1], y: +m[2], h: +m[3] }))

it('draws the approved 3-pill mark: short, tall, medium on a 128 square', () => {
  expect(PILLS).toEqual([{ x: 23, y: 42, h: 44 }, { x: 55, y: 18, h: 92 }, { x: 87, y: 34, h: 60 }])
  expect(LOCKUP_PILLS).toEqual([{ x: 12, y: 42, h: 44 }, { x: 40, y: 18, h: 92 }, { x: 68, y: 34, h: 60 }])
  expect(LOGO_LIGHT.pills).toEqual(['#1E1D1A', '#2F6B57', '#9CC7B5'])
  expect(LOGO_DARK.pills).toEqual(['#EDE9E0', '#86C9AF', '#4D8B74'])
  // one outline per pill, for one-colour uses
  expect(MARK.match(/M/g)).toHaveLength(3)
})

it('ships the same mark in the packaged SVGs', () => {
  expect(rects(build('logo.svg'))).toEqual(PILLS)
  expect(rects(build('wordmark.svg'))).toEqual(LOCKUP_PILLS)
  expect(build('wordmark.svg')).toContain('>Dummy</text>')
  expect(rects(build('icon.svg'))).toEqual(PILLS)
  const composer = JSON.parse(build('AppIcon.icon/icon.json'))
  expect(composer.groups[0].layers.map((l: { 'image-name': string }) => l['image-name'])).toEqual(['Short.svg', 'Tall.svg', 'Medium.svg'])
  for (const name of ['Short', 'Tall', 'Medium']) expect(existsSync(join(import.meta.dirname, '../build/AppIcon.icon/Assets', `${name}.svg`))).toBe(true)
  expect(existsSync(join(import.meta.dirname, '../build/AppIcon.icon/Assets/Glug.svg'))).toBe(false)
})

it('the mark follows the theme in colour, or the text colour in mono', () => {
  const color = renderToStaticMarkup(createElement(DummyLogo, { size: 18 }))
  expect(color).toContain('width="18" height="18"')
  expect(color).toContain('viewBox="0 0 128 128"')
  expect(rects(color)).toEqual(PILLS)
  expect(color).toContain('var(--logo-pill-2, #2F6B57)')
  expect(color).toContain('aria-label="Dummy"')
  const mono = renderToStaticMarkup(createElement(DummyLogo, { size: 24, tone: 'mono', label: false }))
  expect(mono).toContain(`d="${MARK}"`)
  expect(mono).toContain('fill="currentColor"')
  expect(mono).toContain('aria-hidden="true"')
})

it('the lockup sets the serif name after the pills', () => {
  const lockup = renderToStaticMarkup(createElement(DummyLogo, { variant: 'lockup', size: 22 }))
  expect(lockup).toContain('viewBox="0 0 520 128"')
  expect(rects(lockup)).toEqual(LOCKUP_PILLS)
  expect(lockup).toContain('>Dummy</text>')
  expect(lockup).toContain('font-weight="600"')
  expect(lockup).toContain('New York')
  expect(lockup).toContain('var(--logo-word, #161513)')
})

// Dummy: the transcript's copy-all button puts every line on the clipboard. Local only (zz- is skipped on CI).
import { _electron as electron, expect, test, type ElectronApplication, type Page } from '@playwright/test'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const out = process.env.SHOTS_DIR ?? join(tmpdir(), 'dummy-shots')
const fake = (app: ElectronApplication, fn: string, arg?: unknown) =>
  app.evaluate((_e, [fn, arg]) => (globalThis as unknown as Record<string, Record<string, (a?: unknown) => unknown>>).__fake__[fn as string](arg), [fn, arg] as const)
const windowOf = async (app: ElectronApplication, hash: string): Promise<Page> => {
  for (let i = 0; i < 100; i++) {
    const w = app.windows().find((p) => p.url().includes(hash))
    if (w) return w
    await new Promise((r) => setTimeout(r, 50))
  }
  throw new Error(`no ${hash} window`)
}

test('copy the whole transcript in one click', async () => {
  mkdirSync(out, { recursive: true })
  const app = await electron.launch({ args: [join(import.meta.dirname, '../out/main/index.js')], env: {
    ...process.env, YOGURT_FAKE: '1', YOGURT_USER_DATA: mkdtempSync(join(tmpdir(), 'dummy-copy-')),
  } })
  try {
    const page = await app.firstWindow()
    await expect(page.getByTestId('home')).toBeVisible()
    await fake(app, 'signals', { micApps: [{ bundleId: 'us.zoom.xos', name: 'zoom.us' }], events: [] })
    await (await windowOf(app, '#prompt')).getByTestId('prompt-take-notes').click()
    await page.getByRole('tab', { name: 'Transcript', exact: true }).click()
    await expect(page.getByTestId('transcript-line').first()).toBeVisible({ timeout: 30_000 })
    await page.screenshot({ path: join(out, 'transcript-copy-before.png') })
    const button = page.getByTestId('transcript-copy')
    await expect(button).toBeEnabled()
    await button.click()
    await expect(button).toHaveAttribute('data-state', 'copied')
    const text = await app.evaluate(({ clipboard }) => clipboard.readText())
    expect(text).toMatch(/^\[\d+:\d\d\] .+: .+/m)
    expect(text).toContain('Can we go over the launch plan')
    await page.screenshot({ path: join(out, 'transcript-copy.png') })
  } finally {
    await app.close()
  }
})

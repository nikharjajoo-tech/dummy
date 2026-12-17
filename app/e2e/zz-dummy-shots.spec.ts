// Dummy: screenshots of the main screens in light and dark, for checking the theme. Local only (zz- is skipped on CI).
// Run: SHOTS_DIR=/some/folder pnpm exec playwright test e2e/zz-dummy-shots.spec.ts
import { _electron as electron, test } from '@playwright/test'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const out = process.env.SHOTS_DIR ?? join(tmpdir(), 'dummy-shots')

for (const scheme of ['light', 'dark'] as const) {
  test(`screens in ${scheme}`, async () => {
    mkdirSync(out, { recursive: true })
    const app = await electron.launch({ args: [join(import.meta.dirname, '../out/main/index.js')], env: {
      ...process.env, YOGURT_FAKE: '1', YOGURT_USER_DATA: mkdtempSync(join(tmpdir(), 'dummy-shots-')),
    } })
    try {
      const page = await app.firstWindow()
      await page.emulateMedia({ colorScheme: scheme })
      await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(1360, 860))
      await page.waitForTimeout(2500)
      await page.screenshot({ path: join(out, `${scheme}-home.png`) })
      // sample action items, so the page has something to show without real meetings
      await app.evaluate(({ ipcMain }) => {
        const day = 86_400_000
        const now = Date.now()
        const items = [
          { id: 'a:1', meetingId: 'a', meetingTitle: 'Product sync with Priya', startedAt: now - 7 * day, owner: 'You', text: 'Send the pricing sheet to Priya by Friday', mine: true, done: false, doneAt: null },
          { id: 'b:1', meetingId: 'b', meetingTitle: 'Interview · Acme, round 2', startedAt: now - day, owner: 'You', text: 'Send a thank-you note to the panel by Wednesday', mine: true, done: false, doneAt: null },
          { id: 'c:1', meetingId: 'c', meetingTitle: 'Standup', startedAt: now, owner: 'You', text: 'Review the onboarding copy', mine: true, done: false, doneAt: null },
          { id: 'b:2', meetingId: 'b', meetingTitle: 'Interview · Acme, round 2', startedAt: now - day, owner: 'Meera', text: 'Share the case study brief on Friday', mine: false, done: false, doneAt: null },
          { id: 'a:2', meetingId: 'a', meetingTitle: 'Product sync with Priya', startedAt: now - 7 * day, owner: 'Priya', text: 'Decide who owns the analytics dashboard', mine: false, done: false, doneAt: null },
          { id: 'd:1', meetingId: 'd', meetingTitle: '1:1 with Arjun', startedAt: now - 3 * day, owner: 'You', text: 'Book a design review for templates', mine: true, done: true, doneAt: now - day },
        ]
        ipcMain.removeHandler('actions:list')
        ipcMain.handle('actions:list', () => items)
      })
      await page.getByTestId('nav-actions').click()
      await page.waitForTimeout(800)
      await page.screenshot({ path: join(out, `${scheme}-actions.png`) })
      await page.getByTestId('nav-home').click()
      await page.waitForTimeout(500)
      const meeting = page.locator('[data-testid=meeting-row], .native-meeting-day button, .native-meeting-day a').first()
      if (await meeting.count()) {
        await meeting.click()
        await page.waitForTimeout(2000)
        await page.screenshot({ path: join(out, `${scheme}-note.png`) })
      }
    } finally {
      await app.close()
    }
  })
}

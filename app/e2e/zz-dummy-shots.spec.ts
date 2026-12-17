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

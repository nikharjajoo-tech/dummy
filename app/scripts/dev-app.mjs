// Dummy: "pnpm dev:real" opens a copy of Electron.app named Dummy.app, so the Mac shows Dummy and its icon in the
// menu bar, the Dock, the app switcher and the microphone and screen-recording prompts, and not "Electron".
// The copy is made again when Electron or the icon changes. It has a bundle id of its own (the Mac asks once more
// for the microphone and the computer's sound, in Dummy's name) and is signed for this Mac only.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export const DEV_BUNDLE_ID = 'com.nikharjajoo.dummy.dev'

/** the stamp a made copy carries: Electron's version and the icon's time */
export const devAppStamp = (electronVersion, iconTime) => `${electronVersion}|${Math.round(iconTime)}`

export function devApp({ electronApp, electronVersion, icon, target }) {
  const stampFile = join(target, 'Contents', 'dummy-dev-stamp')
  const stamp = devAppStamp(electronVersion, statSync(icon).mtimeMs)
  if (existsSync(stampFile) && readFileSync(stampFile, 'utf8') === stamp) return target
  const temp = `${target}.making`
  rmSync(temp, { recursive: true, force: true })
  mkdirSync(join(temp, '..'), { recursive: true })
  // verbatimSymlinks: the frameworks' own links stay links
  cpSync(electronApp, temp, { recursive: true, verbatimSymlinks: true })
  const plist = join(temp, 'Contents', 'Info.plist')
  const set = (key, value) => execFileSync('plutil', ['-replace', key, '-string', value, plist])
  set('CFBundleName', 'Dummy')
  set('CFBundleDisplayName', 'Dummy')
  set('CFBundleIdentifier', DEV_BUNDLE_ID)
  set('NSMicrophoneUsageDescription', 'Dummy listens to your meetings to write their notes, on this Mac.')
  writeFileSync(join(temp, 'Contents', 'Resources', 'electron.icns'), readFileSync(icon))
  // the edited bundle is signed again, for this Mac only, or the Mac refuses to open it
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', temp], { stdio: 'ignore' })
  writeFileSync(join(temp, 'Contents', 'dummy-dev-stamp'), stamp)
  rmSync(target, { recursive: true, force: true })
  renameSync(temp, target)
  // Finder and the Dock read the icon again
  try { execFileSync('touch', [target]) } catch {}
  return target
}

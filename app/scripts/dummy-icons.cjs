// Dummy: every packaged picture of the logo, drawn from the one 3-pill mark (src/shared/logo.ts holds the same numbers).
// Run from app/: pnpm exec electron scripts/dummy-icons.cjs
// Writes the app icons (Mac .icns and Icon Composer, Windows and Linux PNGs), the Dock icon choices and their recording
// versions, the menu bar and tray icons, the favicons, the build SVGs and the DMG background.
const { app, BrowserWindow } = require('electron')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const ROOT = path.join(__dirname, '..')
const at = (...p) => path.join(ROOT, ...p)

// the mark on its 128-unit square: short, tall, medium
const PILLS = [{ x: 23, y: 42, h: 44 }, { x: 55, y: 18, h: 92 }, { x: 87, y: 34, h: 60 }]
const W = 18
// the lockup sets the pills closer together
const LOCKUP_PILLS = [{ x: 12, y: 42, h: 44 }, { x: 40, y: 18, h: 92 }, { x: 68, y: 34, h: 60 }]
const LIGHT = ['#1E1D1A', '#2F6B57', '#9CC7B5']
const DARK = ['#EDE9E0', '#86C9AF', '#4D8B74']
const PAPER = '#FBF8F1', NIGHT = '#171614', RED = '#E5484D'
const SERIF = "'New York', 'Iowan Old Style', Georgia, serif"

const pills = (colors, t = '') => `<g${t ? ` transform="${t}"` : ''}>${PILLS.map((p, i) =>
  `<rect x="${p.x}" y="${p.y}" width="${W}" height="${p.h}" rx="9" fill="${colors[i]}"/>`).join('')}</g>`
const markSvg = (colors) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" fill="none">${pills(colors)}</svg>\n`
const lockupSvg = (colors, word) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 128" fill="none">
  <g id="dummy-mark">${LOCKUP_PILLS.map((p, i) => `<rect x="${p.x}" y="${p.y}" width="${W}" height="${p.h}" rx="9" fill="${colors[i]}"/>`).join('')}</g>
  <text x="112" y="92" fill="${word}" font-family="${SERIF.replace(/'/g, '&apos;')}" font-size="84" font-weight="600" letter-spacing="-1.5">Dummy</text>
</svg>\n`

// The Dock icons. Each: a fill (one colour or a top-to-bottom gradient) and the three pills' colours.
const TILES = {
  'dynamic-light': { bg: [PAPER, '#F2EEE3'], pills: LIGHT, edge: 'rgba(30,29,26,.10)' },
  'dynamic-dark': { bg: ['#22211E', NIGHT], pills: DARK, edge: 'rgba(237,233,224,.10)' },
  sprout: { bg: ['#3A7D66', '#2A5E4C'], pills: ['#E3EEE7', PAPER, '#9CC7B5'] },
  tiers: { bg: [PAPER, '#F2EEE3'], pills: ['#1E1D1A', '#1E1D1A', '#1E1D1A'], edge: 'rgba(30,29,26,.10)' },
  ribbon: { bg: ['#B3D6C7', '#8DBBA8'], pills: ['#1E1D1A', PAPER, '#2F6B57'] },
  cultured: { bg: ['#EEF5F0', '#DCEAE1'], pills: LIGHT, edge: 'rgba(30,29,26,.08)' },
  alloy: { bg: ['#F1EFEA', '#C9C6BF'], pills: ['#1E1D1A', '#55524B', '#8C887F'], edge: 'rgba(30,29,26,.12)' },
  proof: { bg: ['#2A2926', '#141311'], pills: [PAPER, PAPER, PAPER] },
  dusk: { bg: ['#25322D', '#121715'], pills: DARK },
  frost: { bg: ['#FFFFFF', '#F1F5F3'], pills: ['#9CC7B5', '#2F6B57', '#C9E2D7'], edge: 'rgba(30,29,26,.10)' },
  // Settings shows the Mac's own icon styles with these
  'mac-default': { bg: [PAPER, '#F2EEE3'], pills: LIGHT, edge: 'rgba(30,29,26,.10)' },
  'mac-dark': { bg: ['#22211E', NIGHT], pills: DARK, edge: 'rgba(237,233,224,.10)' },
  'mac-clear': { bg: ['rgba(255,255,255,.55)', 'rgba(200,200,200,.35)'], pills: ['#FFFFFF', '#FFFFFF', '#FFFFFF'], edge: 'rgba(255,255,255,.7)' },
}
const ALTERNATES = ['sprout', 'tiers', 'ribbon', 'cultured', 'alloy', 'proof', 'dusk', 'frost']

// a Mac icon on its 1024 canvas: the 824 tile at 100, a soft shadow, the mark at 80% of the tile
const MARK_IN_TILE = 'translate(512 512) scale(5.15) translate(-64 -64)'
function tileSvg({ bg, pills: colors, edge }, { recording = false, shadow = true } = {}) {
  const [top, bottom] = bg
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity=".22"/></filter></defs>
<rect x="100" y="100" width="824" height="824" rx="185" fill="url(#bg)"${shadow ? ' filter="url(#sh)"' : ''}/>
${edge ? `<rect x="101.5" y="101.5" width="821" height="821" rx="183.5" fill="none" stroke="${edge}" stroke-width="3"/>` : ''}
${pills(colors, MARK_IN_TILE)}
${recording ? `<circle cx="846" cy="846" r="118" fill="#fff"/><circle cx="846" cy="846" r="94" fill="${RED}"/>` : ''}
</svg>`
}

// the menu bar and tray: the mark alone, big in its square; the title version leaves room on the right
const traySvg = (colors, { recording = false, titled = false } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${titled ? 132.36 : 128} 128">
${pills(colors, 'translate(64 64) scale(1.2) translate(-64 -64)')}
${recording ? `<circle cx="104" cy="100" r="26" fill="#fff"/><circle cx="104" cy="100" r="19" fill="${RED}"/>` : ''}
</svg>`

const DMG = `<svg xmlns="http://www.w3.org/2000/svg" width="660" height="400" viewBox="0 0 660 400">
<title>Install Dummy</title>
<!-- Finder draws the 128pt icons and their names at (180, 170) and (480, 170): electron-builder.yml, dmg.contents -->
<defs><linearGradient id="arrow" x1="0" x2="1"><stop offset="0" stop-color="#9CC7B5"/><stop offset="1" stop-color="#2F6B57"/></linearGradient>
<marker id="head" viewBox="0 0 12 12" refX="8" refY="6" markerWidth="14" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto"><path d="M2.5 2 L8.5 6 L2.5 10" fill="none" stroke="#2F6B57" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></marker></defs><rect width="660" height="400" fill="${PAPER}"/><path d="M276 172 C306 151 352 151 380 170" fill="none" stroke="url(#arrow)" stroke-width="2.75" stroke-linecap="round" marker-end="url(#head)"/></svg>
`

// Icon Composer (macOS 26): the fill per appearance, and one layer per pill with its light and dark colour
const srgb = (hex) => `srgb:${[1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(5)).join(',')},1.00000`
function iconComposer() {
  const dir = at('build/AppIcon.icon')
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(path.join(dir, 'Assets'), { recursive: true })
  const layers = PILLS.map((p, i) => {
    const name = ['Short', 'Tall', 'Medium'][i]
    // the pill alone on the tile's 824 square, where the tile's mark puts it
    fs.writeFileSync(path.join(dir, 'Assets', `${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="100 100 824 824"><g transform="${MARK_IN_TILE}"><rect x="${p.x}" y="${p.y}" width="${W}" height="${p.h}" rx="9" fill="#fff"/></g></svg>\n`)
    return {
      name, 'image-name': `${name}.svg`,
      'fill-specializations': [{ value: { solid: srgb(LIGHT[i]) } }, { appearance: 'dark', value: { solid: srgb(DARK[i]) } }],
      'glass-specializations': [{ value: false }, { appearance: 'dark', value: false }],
      position: { scale: 1, 'translation-in-points': [0, 0] },
    }
  })
  const json = {
    'fill-specializations': [
      { value: { 'linear-gradient': [srgb(PAPER), srgb('#F2EEE3')], orientation: { start: { x: 0, y: 0 }, stop: { x: 0, y: 1 } } } },
      { appearance: 'dark', value: { 'linear-gradient': [srgb('#22211E'), srgb(NIGHT)], orientation: { start: { x: 0, y: 0 }, stop: { x: 0, y: 1 } } } },
    ],
    groups: [{ name: 'Mark', layers, shadow: { kind: 'neutral', opacity: 0.15 }, translucency: { enabled: false, value: 0 } }],
    'supported-platforms': { squares: ['macOS'] },
  }
  fs.writeFileSync(path.join(dir, 'icon.json'), JSON.stringify(json, null, 2) + '\n')
}

// one window draws every picture: a second window's page does not start in some sandboxes
async function render(jobs) {
  const W_MAX = 1400, H_MAX = 1100
  const win = new BrowserWindow({ show: false, width: W_MAX, height: H_MAX, transparent: true, frame: false, useContentSize: true, webPreferences: { offscreen: true } })
  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent('<html><head><style>html,body{margin:0;background:transparent;overflow:hidden}img{display:block}</style></head><body></body></html>'))
  for (const j of jobs) {
    // drawn big, then scaled down: small sizes stay smooth
    const big = Math.max(1, Math.min(Math.ceil(512 / Math.max(j.w, j.h)), Math.floor(W_MAX / j.w), Math.floor(H_MAX / j.h)))
    const src = `data:image/svg+xml;base64,${Buffer.from(j.svg).toString('base64')}`
    await win.webContents.executeJavaScript(`new Promise(done => { document.body.innerHTML = ''; const i = new Image(); i.style.width = '${j.w * big}px'; i.style.height = '${j.h * big}px'; i.onload = () => requestAnimationFrame(() => requestAnimationFrame(done)); i.src = ${JSON.stringify(src)}; document.body.append(i) })`)
    await new Promise(r => setTimeout(r, 60))
    const shot = await win.webContents.capturePage({ x: 0, y: 0, width: j.w * big, height: j.h * big })
    fs.mkdirSync(path.dirname(j.out), { recursive: true })
    fs.writeFileSync(j.out, shot.resize({ width: j.w, height: j.h, quality: 'best' }).toPNG())
  }
  win.destroy()
}

app.disableHardwareAcceleration()
app.commandLine.appendSwitch('force-device-scale-factor', '1')
app.whenReady().then(async () => {
  const jobs = []
  const png = (out, svg, w, h = w) => jobs.push({ out: at(out), svg, w, h })

  // the app icon: Windows and Linux PNGs, and the Mac .icns
  const standard = tileSvg(TILES['dynamic-light'])
  png('build/icon.png', standard, 1024)
  for (const s of [16, 24, 32, 48, 64, 128, 256, 512, 1024]) png(`build/icons/${s}x${s}.png`, standard, s)
  const iconset = fs.mkdtempSync(path.join(os.tmpdir(), 'dummy-iconset-')) + '/icon.iconset'
  for (const s of [16, 32, 128, 256, 512]) {
    jobs.push({ out: `${iconset}/icon_${s}x${s}.png`, svg: standard, w: s, h: s })
    jobs.push({ out: `${iconset}/icon_${s}x${s}@2x.png`, svg: standard, w: s * 2, h: s * 2 })
  }

  // the Dock icon choices (512 in the package, 128 in Settings), each with its recording version
  for (const name of ['dynamic-light', 'dynamic-dark', ...ALTERNATES]) {
    png(`resources/app-icons/${name}.png`, tileSvg(TILES[name]), 512)
    png(`resources/app-icons/${name}-recording.png`, tileSvg(TILES[name], { recording: true }), 512)
  }
  for (const name of [...ALTERNATES, 'dynamic-light', 'dynamic-dark', 'mac-default', 'mac-dark', 'mac-clear']) {
    png(`src/renderer/src/assets/app-icons/${name}.png`, tileSvg(TILES[name]), 128)
  }

  // the favicons and the dark tile on Yogurt's cards
  png('src/renderer/public/favicon.png', markSvg(LIGHT), 64)
  png('src/renderer/public/favicon-dark.png', markSvg(DARK), 128)
  png('src/renderer/public/prompt-icon-dark.png', tileSvg(TILES['dynamic-dark']), 128)

  // the Mac menu bar (a template: black, the Mac recolours it) and the Windows and Linux tray in colour
  const black = ['#000', '#000', '#000']
  for (const [suffix, k] of [['', 1], ['@2x', 2]]) {
    png(`resources/tray${suffix}.png`, traySvg(black), 22 * k)
    png(`resources/tray-titled${suffix}.png`, traySvg(black, { titled: true }), 23 * k, 22 * k)
    png(`resources/tray-color${suffix}.png`, traySvg(LIGHT), 16 * k)
    png(`resources/tray-color-dark${suffix}.png`, traySvg(DARK), 16 * k)
    png(`resources/tray-recording${suffix}.png`, traySvg(LIGHT, { recording: true }), 16 * k)
    png(`resources/tray-recording-dark${suffix}.png`, traySvg(DARK, { recording: true }), 16 * k)
  }

  // the DMG window
  png('build/background.png', DMG, 660, 400)
  png('build/background@2x.png', DMG, 1320, 800)

  await render(jobs)
  execFileSync('iconutil', ['-c', 'icns', iconset, '-o', at('build/icon.icns')])

  // the SVGs: the mark and lockup for the renderer and the repo, the Mac tile, the DMG source, Icon Composer
  fs.writeFileSync(at('src/renderer/public/dummy-mark-light.svg'), markSvg(LIGHT))
  fs.writeFileSync(at('src/renderer/public/dummy-mark-dark.svg'), markSvg(DARK))
  fs.writeFileSync(at('build/logo.svg'), markSvg(LIGHT))
  fs.writeFileSync(at('build/logo-dark.svg'), markSvg(DARK))
  fs.writeFileSync(at('build/wordmark.svg'), lockupSvg(LIGHT, '#161513'))
  fs.writeFileSync(at('build/wordmark-dark.svg'), lockupSvg(DARK, '#EDE9E0'))
  fs.writeFileSync(at('build/icon.svg'), tileSvg(TILES['dynamic-light']) + '\n')
  fs.writeFileSync(at('build/dmg-background.svg'), DMG)
  iconComposer()
  console.log(`wrote ${jobs.length} pictures, build/icon.icns and build/AppIcon.icon`)
  app.quit()
})

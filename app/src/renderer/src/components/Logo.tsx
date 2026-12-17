import { appIconImage, appTile, useAppIcon } from '../appIcon'

/** The app tile on Dummy's cards follows the icon picked in Settings. Onboarding keeps the standard one: nothing is picked yet. */
export function AppIcon({ className, onboarding = false }: { className: string; onboarding?: boolean }) {
  const icon = useAppIcon()
  const light = onboarding ? appIconImage('mac-default') : appTile(icon, false), dark = onboarding ? light : appTile(icon, true)
  return <picture className={className}>
    {dark !== light && <source media="(prefers-color-scheme: dark)" srcSet={dark} />}
    <img src={light} alt="" className="size-full" />
  </picture>
}

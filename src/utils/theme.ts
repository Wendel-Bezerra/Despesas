/* Appearance is a per-device choice (a phone in dark mode, a desktop in light), so it lives in
   localStorage and is never synced. index.html applies it before the first paint. */
export type ThemeChoice = 'system' | 'light' | 'dark'

const KEY = 'saldo:theme'
const media = () => window.matchMedia('(prefers-color-scheme: dark)')

export const getTheme = (): ThemeChoice => {
  const v = window.localStorage.getItem(KEY)
  return v === 'light' || v === 'dark' ? v : 'system'
}

export const applyTheme = (choice: ThemeChoice = getTheme()) => {
  const dark = choice === 'dark' || (choice === 'system' && media().matches)
  document.documentElement.classList.toggle('dark', dark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0e1013' : '#f4f4f1')
}

export const setTheme = (choice: ThemeChoice) => {
  if (choice === 'system') window.localStorage.removeItem(KEY)
  else window.localStorage.setItem(KEY, choice)
  applyTheme(choice)
}

/* Follow the system switch while the choice is "Sistema". */
export const watchSystemTheme = () => {
  const onChange = () => getTheme() === 'system' && applyTheme('system')
  media().addEventListener('change', onChange)
  return () => media().removeEventListener('change', onChange)
}

'use client'

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react'

interface ThemeContextValue {
  isDark: boolean | null
  mode: 'system' | 'light' | 'dark'
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)
const THEME_STORAGE_KEY = 'a-pie-de-obra-theme'
const subscribeToHydration = () => () => {}
const getHydrationSnapshot = () => true
const getServerHydrationSnapshot = () => false

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState<boolean | null>(null)
  const [mode, setMode] = useState<'system' | 'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'system'
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)
    return savedTheme === 'dark' || savedTheme === 'light' || savedTheme === 'system'
      ? savedTheme
      : 'system'
  })

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const followsSystem = mode === 'system'

    const applyTheme = (dark: boolean) => {
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
      setIsDark(dark)
    }

    applyTheme(followsSystem ? mediaQuery.matches : mode === 'dark')

    if (followsSystem) {
      const handleSystemThemeChange = (event: MediaQueryListEvent) => {
        applyTheme(event.matches)
      }

      mediaQuery.addEventListener('change', handleSystemThemeChange)
      return () => mediaQuery.removeEventListener('change', handleSystemThemeChange)
    }
  }, [mode])

  const toggleTheme = () => {
    const nextMode =
      mode === 'system'
        ? isDark === true
          ? 'light'
          : 'dark'
        : 'system'
    const nextIsDark =
      nextMode === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
        : nextMode === 'dark'

    window.localStorage.setItem(THEME_STORAGE_KEY, nextMode)
    document.documentElement.dataset.theme = nextIsDark ? 'dark' : 'light'
    setMode(nextMode)
    setIsDark(nextIsDark)
  }

  return (
    <ThemeContext.Provider value={{ isDark, mode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme debe usarse dentro de ThemeProvider')
  }
  return context
}

export function useIsHydrated() {
  return useSyncExternalStore(
    subscribeToHydration,
    getHydrationSnapshot,
    getServerHydrationSnapshot
  )
}

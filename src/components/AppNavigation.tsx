'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Boxes, BriefcaseBusiness, FolderKanban, Monitor, Moon, Sun, Ruler } from 'lucide-react'
import { useIsHydrated, useTheme } from '@/components/ThemeProvider'

const sections = [
  { href: '/planos', label: 'Planos', icon: Ruler },
  { href: '/proyectos', label: 'Proyectos', icon: FolderKanban },
  { href: '/obras', label: 'Obras', icon: BriefcaseBusiness },
  { href: '/materiales', label: 'Materiales', icon: Boxes },
]

export function ThemeToggle() {
  const { isDark, mode, toggleTheme } = useTheme()
  const isHydrated = useIsHydrated()
  const darkModeEnabled = isHydrated && isDark === true
  const activeMode = isHydrated ? mode : 'system'
  const Icon = activeMode !== 'system' ? Monitor : darkModeEnabled ? Sun : Moon
  const label =
    activeMode !== 'system'
      ? 'Volver al tema del teléfono'
      : darkModeEnabled
        ? 'Cambiar a modo claro'
        : 'Cambiar a modo oscuro'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={darkModeEnabled}
      title={label}
      className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-[var(--app-text-secondary)] transition hover:bg-[var(--app-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-accent)]"
    >
      <Icon className="h-5 w-5" />
    </button>
  )
}

export default function AppNavigation() {
  const pathname = usePathname()
  const { isDark, mode, toggleTheme } = useTheme()
  const isHydrated = useIsHydrated()
  const darkModeEnabled = isHydrated && isDark === true
  const activeMode = isHydrated ? mode : 'system'
  const themeActionLabel =
    activeMode !== 'system'
      ? 'Volver al tema del teléfono'
      : darkModeEnabled
        ? 'Cambiar a modo claro'
        : 'Cambiar a modo oscuro'

  if (pathname === '/login') return null

  return (
    <nav
      aria-label="Navegación principal"
      className="mobile-navigation fixed inset-x-0 bottom-0 z-30 border-t border-[var(--app-border)] bg-[var(--app-surface)]/95 backdrop-blur"
    >
      <div className="mx-auto grid max-w-xl grid-cols-5">
        {sections.map(({ href, label, icon: Icon }) => {
          const isActive =
            pathname === href ||
            pathname.startsWith(`${href}/`) ||
            (href === '/obras' && pathname.startsWith('/trabajos'))

          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold transition ${
                isActive
                  ? 'text-[var(--app-accent)]'
                  : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)]'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 1.8} />
              <span>{label}</span>
            </Link>
          )
        })}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={themeActionLabel}
          aria-pressed={darkModeEnabled}
          className="flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold text-[var(--app-text-muted)] transition hover:text-[var(--app-text)]"
        >
          {activeMode !== 'system' ? (
            <Monitor className="h-5 w-5" />
          ) : darkModeEnabled ? (
            <Sun className="h-5 w-5" />
          ) : (
            <Moon className="h-5 w-5" />
          )}
          <span>{activeMode !== 'system' ? 'Sistema' : darkModeEnabled ? 'Claro' : 'Oscuro'}</span>
        </button>
      </div>
    </nav>
  )
}

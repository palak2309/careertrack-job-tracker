import type { ReactNode } from 'react'
import { ArrowLeft, Moon, ShieldCheck, Sun } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/ui/BrandMark'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/hooks/useTheme'

interface AuthShellProps {
  eyebrow: string
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}

export function AuthShell({ eyebrow, title, subtitle, children, footer }: AuthShellProps) {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top minimal navigation */}
      <header className="border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3 group">
            <BrandMark />
            <div>
              <span className="font-display text-sm font-semibold tracking-tight text-foreground">
                CareerTrack
              </span>
              <span className="hidden sm:inline-block ml-2.5 font-mono text-[11px] text-muted-foreground">
                Account Access
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <Button asChild variant="ghost" size="sm" className="h-9 px-3 text-muted-foreground hover:text-foreground">
              <Link to="/">
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                Back to Home
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" strokeWidth={1.65} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.65} />
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Main asymmetric editorial container */}
      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:px-6 lg:py-14">
        <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
          {/* Left editorial brand narrative */}
          <aside className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/75 px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {eyebrow}
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight text-foreground leading-[1.05]">
                {title}
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] max-w-md">
                {subtitle}
              </p>
            </div>

            <div className="rounded-[var(--radius-card)] border border-border bg-secondary/60 p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2.5 text-xs font-medium text-foreground">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0" strokeWidth={1.75} />
                <span>Private, row-isolated career workspace</span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Your applications, interview prep notes, contacts, and resumes remain isolated to your verified CareerTrack account through PostgreSQL Row Level Security.
              </p>
            </div>
          </aside>

          {/* Right elevated form surface */}
          <section className="lg:col-span-7">
            <div className="rounded-[var(--radius-modal)] border border-border bg-card p-6 sm:p-8 shadow-[var(--shadow-sm)]">
              {children}
              {footer && (
                <div className="mt-6 border-t border-border/80 pt-5 text-center text-xs text-muted-foreground">
                  {footer}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}

import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { HeroCommandPreview } from '@/components/landing/HeroCommandPreview'

describe('HeroCommandPreview', () => {
  it('renders Dashboard by default and keeps Companies & Contacts and Resume Vault interactive', async () => {
    const user = userEvent.setup()
    render(<HeroCommandPreview scrollSettle={1} enableMotion={false} />)

    expect(screen.getByText('Command Center Overview')).toBeInTheDocument()

    const companiesBtn = screen.getByRole('button', { name: /Companies & Contacts/i })
    const resumesBtn = screen.getByRole('button', { name: /Resume Vault/i })

    expect(companiesBtn).toBeEnabled()
    expect(resumesBtn).toBeEnabled()

    await user.click(companiesBtn)
    expect(screen.getByText(/Companies & Recruiter Contacts/i)).toBeInTheDocument()
    expect(screen.getByText('CRM Linked')).toBeInTheDocument()

    await user.click(resumesBtn)
    expect(screen.getByText('Private Resume Vault')).toBeInTheDocument()
    expect(screen.getByText('Private Bucket')).toBeInTheDocument()
  })

  it('switches across all four top stage tabs (Dashboard, Applications, Discovery, Intelligence)', async () => {
    const user = userEvent.setup()
    render(<HeroCommandPreview scrollSettle={1} enableMotion={false} />)

    const topTabs = within(screen.getByRole('tablist', { name: 'Hero command stage views' }))

    await user.click(topTabs.getByRole('tab', { name: /Applications/i }))
    expect(screen.getByText('Applications & Kanban Pipeline')).toBeInTheDocument()

    await user.click(topTabs.getByRole('tab', { name: /Discovery/i }))
    expect(screen.getByText('Unified Job Discovery')).toBeInTheDocument()

    await user.click(topTabs.getByRole('tab', { name: /Intelligence/i }))
    expect(screen.getByText('Personalised Career Intelligence')).toBeInTheDocument()
  })
})

import { DESK } from '../../../styles/deskTokens'
import type { AdStatus } from './types'

export const AD_STATUS: Record<AdStatus, { label: string; bg: string; fg: string }> = {
	published: { label: 'Live', bg: '#E6F4EC', fg: '#1E7A4E' },
	scheduled: { label: 'Scheduled', bg: DESK.primarySoft, fg: DESK.primary },
	draft: { label: 'Draft', bg: '#F0F3F3', fg: DESK.muted },
	expired: { label: 'Expired', bg: '#FDECEA', fg: '#B42318' },
}

/** '2026-12-27' -> '27 Dec 2026'. */
export const adDay = (value: string | null): string =>
	value
		? new Date(`${value}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
		: '—'

// src/features/admin/contact/contactFormat.ts
import type { DeskTone } from '../../../styles/deskTokens'
import { clockText, dayText } from '../shared/people/peopleFormat'

const STATUS: Record<string, { label: string; tone: DeskTone }> = {
	OPEN: { label: 'Needs reply', tone: 'wait' },
	REPLIED: { label: 'Replied', tone: 'ok' },
}

export const statusOf = (status: string) =>
	STATUS[status] ?? { label: status.charAt(0) + status.slice(1).toLowerCase(), tone: 'done' as DeskTone }

/**
 * The link that opens the admin's mail app to answer a message. The address is typed by a stranger on a public form, so each part of it
 * is encoded: a "?" or "&" in it must stay part of the address and never become a Bcc, a Cc or a body.
 */
export const replyHref = (email: string, topic: string) => {
	const at = email.lastIndexOf('@')
	const address =
		at < 0
			? encodeURIComponent(email)
			: `${encodeURIComponent(email.slice(0, at))}@${encodeURIComponent(email.slice(at + 1))}`
	return `mailto:${address}?subject=${encodeURIComponent(`Re: ${topic}`)}`
}

/** "Today · 3:33 PM", from the server's "2026-12-29T15:33:53". */
export const whenText = (value: string | null | undefined) =>
	value ? `${dayText(value)} · ${clockText(value.slice(11))}` : '—'

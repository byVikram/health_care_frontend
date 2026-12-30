// src/features/admin/contact/ContactMessagePanel.tsx
//
// One message from the public Contact us page: who sent it, how to reach them, what they wrote, and whether it was replied to.
// "Reply by email" opens the admin's own mail app; the admin then marks the message replied here.
import { Box } from '@mui/material'
import { useEffect, useState } from 'react'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import { DESK } from '../../../styles/deskTokens'
import DetailDrawer, { Facts } from '../shared/DetailDrawer'
import { PANEL_BUTTON, PANEL_PRIMARY } from '../shared/panelButtons'
import { CAPS, CARD } from '../verification/consoleStyles'
import { replyHref, statusOf, whenText } from './contactFormat'
import { getContactMessage, setContactMessageReplied } from './contactService'
import type { ContactMessageDetail } from './types'

interface ContactMessagePanelProps {
	/** The message to show; null closes the panel. */
	id: string | null
	onClose: () => void
	/** The reply status changed, so the list and its counts are read again. */
	onChanged: () => void
}

export default function ContactMessagePanel({ id, onClose, onChanged }: ContactMessagePanelProps) {
	const [data, setData] = useState<ContactMessageDetail | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [saving, setSaving] = useState(false)

	useEffect(() => {
		if (!id) return
		let stale = false
		const load = async () => {
			setError(null)
			try {
				const result = await getContactMessage(id)
				if (!stale) setData(result)
			} catch (err: unknown) {
				if (!stale) setError(err instanceof Error ? err.message : 'Could not load the message')
			}
		}
		load()
		return () => {
			stale = true
		}
	}, [id])

	// what is held may belong to the message opened before
	const found = data && data.id === id ? data : null
	const status = found ? statusOf(found.status) : null
	const replied = found?.status === 'REPLIED'

	const handleToggleReplied = async () => {
		if (!found || saving) return
		setSaving(true)
		try {
			const updated = await setContactMessageReplied(found.id, !replied)
			// the message text stays as loaded: opening it again would be a second audited read
			setData({
				...found,
				status: updated.status,
				replied_at: updated.replied_at,
				replied_by: updated.replied_by,
			})
			onChanged()
		} catch {
			// the request layer has already said why
		} finally {
			setSaving(false)
		}
	}

	return (
		<DetailDrawer
			open={!!id}
			onClose={onClose}
			loading={!found && !error}
			error={error}
			eyebrow={found ? `CONTACT US · ${found.role.toUpperCase()}` : undefined}
			title={found?.topic}
			meta={
				found &&
				status && (
					<>
						<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
							{whenText(found.received_at)}
						</Box>
						<StatusPill label={status.label} tone={status.tone} size="md" />
					</>
				)
			}
			footer={
				found && (
					<>
						<Box component="a" href={replyHref(found.email, found.topic)} sx={PANEL_PRIMARY}>
							Reply by email
						</Box>
						<Box
							component="button"
							type="button"
							disabled={saving}
							onClick={() => void handleToggleReplied()}
							sx={{ ...PANEL_BUTTON, ...(saving ? { opacity: 0.6, cursor: 'default' } : {}) }}
						>
							{replied ? 'Mark as not replied' : 'Mark as replied'}
						</Box>
					</>
				)
			}
		>
			{found && (
				<>
					<Facts
						items={[
							{ label: 'Name', value: found.name },
							{ label: 'Role', value: found.role },
							{ label: 'Email', value: found.email },
							{ label: 'Phone', value: found.mobile ? `+91 ${found.mobile}` : '—' },
							{ label: 'Received', value: whenText(found.received_at) },
							{
								label: 'Reply',
								value: replied
									? `${whenText(found.replied_at)} · ${found.replied_by ?? 'An admin'}`
									: 'Not replied yet',
							},
						]}
					/>
					<Box sx={{ ...CARD, p: '14px 16px' }}>
						<Box sx={CAPS}>MESSAGE</Box>
						<Box
							sx={{
								mt: '6px',
								fontSize: 14,
								color: DESK.ink,
								whiteSpace: 'pre-wrap',
								overflowWrap: 'anywhere',
							}}
						>
							{found.message}
						</Box>
					</Box>
				</>
			)}
		</DetailDrawer>
	)
}

import { Box, CircularProgress } from '@mui/material'
import { useState, useEffect, type ChangeEvent } from 'react'
import DeskDialog from '../../../components/common/Modal/DeskDialog'
import DialogNotice from '../../../components/common/DialogNotice/DialogNotice'
import { customScrollbar } from '../../../styles/commonStyles'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { getActiveConsent, ActiveConsentResponse } from '../../doctor/doctorService'

interface Props {
	open: boolean
	onClose: () => void
	onAgree: (consentId: string) => void
}

export default function ConsentModal({ open, onClose, onAgree }: Props) {
	const [checked, setChecked] = useState(false)
	const [consent, setConsent] = useState<ActiveConsentResponse['data'] | null>(null)
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState(false)

	useEffect(() => {
		if (open) {
			setChecked(false)
			setLoading(true)
			setError(false)
			getActiveConsent()
				.then((data) => setConsent(data))
				.catch(() => setError(true))
				.finally(() => setLoading(false))
		}
	}, [open])

	const parsedContent =
		typeof consent?.content === 'string'
			? (() => {
					try {
						return JSON.parse(consent.content)
					} catch {
						return { points: [] }
					}
				})()
			: consent?.content

	return (
		<DeskDialog
			open={open}
			icon={DESK_ICONS.shield}
			title="Patient appointment consent"
			sub="Please read the following terms carefully before booking your appointment."
			okLabel="Agree & continue"
			okDisabled={!checked || !consent || loading}
			width={620}
			onClose={onClose}
			onOk={() => consent && onAgree(consent.id)}
		>
			{loading ? (
				<Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
					<CircularProgress size={32} sx={{ color: DESK.primary }} />
				</Box>
			) : error ? (
				<DialogNotice tone="danger">Failed to load consent terms. Please try again.</DialogNotice>
			) : (
				<>
					{/* Scrollable rules area */}
					<Box
						sx={{
							border: `1px solid ${DESK.line}`,
							borderRadius: '12px',
							maxHeight: 300,
							overflowY: 'auto',
							p: 2.5,
							bgcolor: DESK.page,
							...customScrollbar,
						}}
					>
						<Box component="ul" sx={{ pl: 2.5, m: 0 }}>
							{parsedContent?.points?.map((point: string, i: number) => (
								<Box
									component="li"
									key={i}
									sx={{ mb: 0.8, fontSize: 13, color: DESK.inkSoft, lineHeight: 1.6 }}
								>
									{point}
								</Box>
							))}
						</Box>
					</Box>

					{/* Checkbox */}
					<Box
						component="label"
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: '10px',
							p: '12px 14px',
							borderRadius: '12px',
							border: `1px solid ${checked ? DESK.primary : DESK.lineStrong}`,
							bgcolor: checked ? DESK.primaryTint : DESK.raised,
							fontSize: 14,
							fontWeight: 600,
							color: DESK.ink,
							cursor: 'pointer',
							userSelect: 'none',
						}}
					>
						<Box
							component="input"
							type="checkbox"
							checked={checked}
							onChange={(e: ChangeEvent<HTMLInputElement>) => setChecked(e.target.checked)}
							sx={{ width: 18, height: 18, m: 0, accentColor: DESK.primary }}
						/>
						I agree to the appointment booking terms and conditions.
					</Box>
				</>
			)}
		</DeskDialog>
	)
}

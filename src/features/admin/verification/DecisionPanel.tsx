// src/features/admin/verification/DecisionPanel.tsx
//
// "Final verification": what has been checked, the council register check, and the three verdicts. Approve waits for every
// document to be verified and for the register check (the server refuses an unverified document; the register check is
// asked for here).
import { Box } from '@mui/material'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { BUTTON, CARD } from './consoleStyles'
import type { Application } from './verificationService'

interface DecisionPanelProps {
	application: Application
	busy: boolean
	onMatch: (matched: boolean) => void
	onApprove: () => void
	onAskReupload: () => void
	onReject: () => void
}

export default function DecisionPanel({
	application,
	busy,
	onMatch,
	onApprove,
	onAskReupload,
	onReject,
}: DecisionPanelProps) {
	const { documents, register } = application
	const uploaded = documents.filter((d) => d.url)
	const verified = uploaded.filter((d) => d.status === 'approved').length
	const reupload = uploaded.filter((d) => d.status === 'reupload').length
	const bad = uploaded.filter((d) => d.status === 'rejected').length + documents.length - uploaded.length
	const counts: [string, number, string][] = [
		['Verified', verified, DESK.success],
		['Needs check', uploaded.filter((d) => d.status === 'pending').length, DESK.warning],
		['Re-upload asked', reupload, DESK.faint],
		['Rejected or missing', bad, DESK.danger],
	]
	const proofMissing = documents.some((d) => !d.url && ['registration', 'license'].includes(d.document_type))

	// An ICU hospital: no photo or council register is asked for, and every document must be there.
	const icu = application.type === 'icu'
	const blocked = icu
		? application.work.hospital?.is_complete === false
			? 'The hospital details are not complete.'
			: verified < documents.length
				? 'Upload and verify every document to approve.'
				: null
		: !application.photo_url
			? 'A profile photo is needed before approval.'
		: proofMissing
			? 'The registration proof has not been uploaded.'
			: uploaded.length === 0
				? 'No documents have been uploaded.'
				: verified < uploaded.length
					? uploaded.length === 1
						? 'Verify the document to approve.'
						: `Verify all ${uploaded.length} documents to approve.`
					: register.number && !register.matched
						? 'Confirm the council register check to approve.'
						: null

	return (
		<Box
			component="section"
			aria-label="Final verification"
			sx={{
				...CARD,
				borderColor: '#E6ECEC',
				p: '16px',
				display: 'flex',
				flexDirection: 'column',
				gap: '12px',
				boxShadow: '0 1px 2px #12373E14, 0 16px 32px -16px #12373E33',
			}}
		>
			<Box component="h2" sx={{ m: 0, fontSize: 16, fontWeight: 800 }}>
				Final verification
			</Box>
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
				<Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
					<Box component="span" sx={{ color: DESK.muted }}>
						Documents verified
					</Box>
					<b>
						{verified} of {documents.length} verified
					</b>
				</Box>
				<Box
					role="progressbar"
					aria-label="Documents verified"
					aria-valuenow={verified}
					aria-valuemin={0}
					aria-valuemax={documents.length}
					sx={{ height: 8, borderRadius: '999px', bgcolor: '#E3EAEB', overflow: 'hidden' }}
				>
					<Box
						sx={{
							height: '100%',
							width: `${documents.length ? (verified / documents.length) * 100 : 0}%`,
							bgcolor: DESK.success,
						}}
					/>
				</Box>
			</Box>
			<Box
				component="ul"
				sx={{
					m: 0,
					p: 0,
					listStyle: 'none',
					display: 'flex',
					flexDirection: 'column',
					gap: '6px',
					fontSize: 13,
				}}
			>
				{counts.map(([label, count, colour]) => (
					<Box component="li" key={label} sx={{ display: 'flex', justifyContent: 'space-between' }}>
						<Box component="span" sx={{ color: DESK.muted }}>
							{label}
						</Box>
						<Box component="b" sx={{ color: colour }}>
							{count}
						</Box>
					</Box>
				))}
				<Box
					component="li"
					sx={{ display: icu ? 'none' : 'flex', justifyContent: 'space-between', gap: '12px' }}
				>
					<Box component="span" sx={{ color: DESK.muted }}>
						Registration on council register
					</Box>
					<Box
						component="b"
						sx={{ color: register.matched ? DESK.success : DESK.warning, textAlign: 'right' }}
					>
						{register.matched ? 'Matched' : 'Not checked'}
					</Box>
				</Box>
			</Box>
			{register.number && (
				<Box
					component="button"
					type="button"
					role="checkbox"
					aria-checked={register.matched}
					disabled={busy}
					onClick={() => onMatch(!register.matched)}
					sx={{
						...BUTTON,
						justifyContent: 'flex-start',
						alignItems: 'flex-start',
						textAlign: 'left',
						whiteSpace: 'normal',
						p: '10px',
						fontSize: 13,
					}}
				>
					<Box
						sx={{
							width: 20,
							height: 20,
							flexShrink: 0,
							borderRadius: '5px',
							border: `1px solid ${register.matched ? DESK.primary : DESK.faint}`,
							bgcolor: register.matched ? DESK.primary : DESK.raised,
							color: DESK.raised,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
						}}
					>
						{register.matched && <DeskIcon d={DESK_ICONS.check} size={12} strokeWidth={3} />}
					</Box>
					I matched the name and registration no. on the council’s public register.
				</Box>
			)}
			<Box
				component="button"
				type="button"
				disabled={busy || !!blocked}
				onClick={onApprove}
				sx={{
					...BUTTON,
					border: 0,
					height: 46,
					fontSize: 14,
					fontWeight: 800,
					bgcolor: DESK.primary,
					color: DESK.raised,
					'&:disabled': { bgcolor: '#C9E0E0', color: DESK.muted, cursor: 'default' },
				}}
			>
				Approve
			</Box>
			<Box sx={{ fontSize: 12, color: DESK.muted, textAlign: 'center' }}>
				{blocked ?? 'The provider goes live and is notified.'}
			</Box>
			<Box
				component="button"
				type="button"
				disabled={busy || reupload === 0}
				onClick={onAskReupload}
				sx={{
					...BUTTON,
					height: 42,
					fontSize: 14,
					fontWeight: 700,
					color: DESK.warning,
					borderColor: DESK.warning,
					'&:disabled': { color: '#A3B0B2', borderColor: '#E3EAEB', cursor: 'default' },
				}}
			>
				{reupload ? `Ask re-upload (${reupload})` : 'Ask re-upload'}
			</Box>
			<Box
				component="button"
				type="button"
				disabled={busy}
				onClick={onReject}
				sx={{
					...BUTTON,
					height: 42,
					fontSize: 14,
					fontWeight: 700,
					color: DESK.danger,
					borderColor: DESK.dangerLine,
				}}
			>
				Reject
			</Box>
		</Box>
	)
}

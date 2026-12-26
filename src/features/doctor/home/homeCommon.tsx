// src/features/doctor/home/homeCommon.tsx
//
// The small pieces every card of Doctor Dashboard V2 shares: the white card, a section heading with its link on the right, and a
// text link with a chevron.
import type { ReactNode } from 'react'
import { Box } from '@mui/material'
import DeskButton from '../../../components/common/Button/DeskButton'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'

/** Every row's main button (Check in / Start consult / Start video / Open consultation) is this wide, here and on the Up next card. */

export function TextLink({ label, onClick }: { label: string; onClick: () => void }) {
	return (
		<Box
			component="button"
			type="button"
			onClick={onClick}
			sx={{
				display: 'inline-flex',
				alignItems: 'center',
				gap: '2px',
				p: 0,
				border: 0,
				bgcolor: 'transparent',
				color: DESK.primary,
				fontFamily: 'inherit',
				fontSize: 14,
				fontWeight: 800,
				cursor: 'pointer',
				whiteSpace: 'nowrap',
				'&:hover': { textDecoration: 'underline' },
			}}
		>
			{label}
			<DeskIcon d={DESK_ICONS.chevronRight} size={16} strokeWidth={2.6} />
		</Box>
	)
}

interface SectionHeadProps {
	title: string
	/** The grey text after the title ("5 of 12 patients seen today", a count). */
	note?: ReactNode
	action?: { label: string; onClick: () => void }
	/** Something right after the title (the "Showing: …" picker). */
	after?: ReactNode
}

export function SectionHead({ title, note, action, after }: SectionHeadProps) {
	return (
		<Box sx={{ display: 'flex', alignItems: after ? 'center' : 'baseline', gap: '10px', px: '2px' }}>
			<Box component="h2" sx={{ m: 0, fontSize: 20, lineHeight: '28px', fontWeight: 800, color: DESK.ink }}>
				{title}
			</Box>
			{after}
			{note ? (
				<Box component="span" sx={{ flexGrow: 1, fontSize: 14, fontWeight: 600, color: DESK.muted }}>
					{note}
				</Box>
			) : (
				<Box sx={{ flexGrow: 1 }} />
			)}
			{action ? <TextLink label={action.label} onClick={action.onClick} /> : null}
		</Box>
	)
}

/** A quiet message inside a card (nothing to show, or a read that failed, with a retry). */
export function CardNote({ text, onRetry }: { text: string; onRetry?: () => void }) {
	return (
		<Box sx={{ p: '20px 16px', textAlign: 'center', fontSize: 14, color: DESK.muted }}>
			{text}
			{onRetry ? (
				<>
					{' '}
					<Box
						component="button"
						type="button"
						onClick={onRetry}
						sx={{
							p: 0,
							border: 0,
							bgcolor: 'transparent',
							color: DESK.primary,
							fontFamily: 'inherit',
							fontSize: 14,
							fontWeight: 800,
							cursor: 'pointer',
						}}
					>
						Retry
					</Box>
				</>
			) : null}
		</Box>
	)
}

/** The square phone button beside a patient's main action; a call link when the patient's number is known, else greyed out. */
export function CallButton({ phone, size = 'sm' }: { phone?: string | null; size?: 'sm' | 'md' }) {
	const number = phone?.trim()
	return (
		<DeskButton
			label={number ? `Call ${number}` : 'No phone number'}
			kind="secondary"
			size={size}
			icon={DESK_ICONS.phone}
			iconOnly
			fullWidth={false}
			href={number ? `tel:${number}` : undefined}
			disabled={!number}
		/>
	)
}

/** The patient's condition and allergy chips on the Up next card (nothing when the API has none). */
export function PatientTags({ conditions, allergies }: { conditions?: string[] | null; allergies?: string[] | null }) {
	const chips = [
		...(conditions ?? []).filter(Boolean).slice(0, 3).map((label, i) => ({
			label,
			bg: i % 2 === 0 ? DESK.warningSoft : DESK.infoSoft,
			fg: i % 2 === 0 ? DESK.warning : DESK.info,
		})),
		...(allergies ?? []).filter(Boolean).slice(0, 2).map((a) => ({
			label: `Allergic to ${a}`,
			bg: DESK.dangerSoft,
			fg: DESK.danger,
		})),
	]
	if (chips.length === 0) return null
	return (
		<Box sx={{ mt: '10px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
			{chips.map((c) => (
				<Box
					key={c.label}
					component="span"
					sx={{ px: '8px', height: 22, display: 'inline-flex', alignItems: 'center', borderRadius: '6px', fontSize: 11, fontWeight: 800, bgcolor: c.bg, color: c.fg }}
				>
					{c.label}
				</Box>
			))}
		</Box>
	)
}

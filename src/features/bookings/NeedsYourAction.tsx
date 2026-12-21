// src/features/bookings/NeedsYourAction.tsx
//
// "NEEDS YOUR ACTION" on My bookings (the same section as the mobile Bookings tab): first the open REFERRALS ("Book Dr. X", "Referred by
// Dr. Y", a click opens that doctor to book), then what a doctor prescribed that the patient has not ordered yet. One white card per prescribed visit; in it one row per kind of order ("Book 2 lab tests" in the Lab tone, "Order 2 medicines"
// in the Pharmacy tone) with the names under it, a "Pending" chip and a chevron, then a footer: "Prescribed by Dr. X today" and "View Rx".
// A click on a row hands the visit to the parent, which fetches that booking's prescription, fills the existing cart and opens it
// (prescriptionOrders.ts). Display only. Only the newest visits show until "View N more", so the section never pushes the bookings off the page.
import { Box } from '@mui/material'
import { useState } from 'react'
import DeskIcon from '../../components/common/Icon/DeskIcon'
import SectionLabel from '../../components/common/SectionLabel/SectionLabel'
import { DESK, DESK_ICONS, DESK_TILES } from '../../styles/deskTokens'
import type { PrescriptionAction } from './prescriptionActionsService'
import { drName } from '../../services/referralService'
import type { PendingReferral } from '../../types/referral'
import type { BookingsCategoryFilter } from './bookingsTypes'

export type NeedsActionKind = 'lab' | 'medicine'

/** Newest visits shown before "View N more". */
const COLLAPSED_VISITS = 3

type Row = {
	key: string
	kind: NeedsActionKind
	title: string
	items: string
	tile: { bg: string; ink: string }
	icon: string
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** The rows a visit shows for the selected category: lab rows under All / Doctor / Lab, medicine rows under All / Doctor / Pharmacy. */
const rowsOf = (action: PrescriptionAction, category: BookingsCategoryFilter): Row[] => {
	const rows: Row[] = []
	const showLab = category === 'all' || category === 'doctor' || category === 'lab'
	const showMedicines = category === 'all' || category === 'doctor' || category === 'pharmacy'
	if (showLab && action.lab.items.length > 0) {
		rows.push({
			key: `${action.appointment_id}:lab`,
			kind: 'lab',
			title: `Book ${plural(action.lab.items.length, 'lab test', 'lab tests')}`,
			items: action.lab.items.map((i) => i.item_name).join(' · '),
			tile: DESK_TILES.lab,
			icon: DESK_ICONS.lab,
		})
	}
	if (showMedicines && action.medicines.items.length > 0) {
		rows.push({
			key: `${action.appointment_id}:medicine`,
			kind: 'medicine',
			title: `Order ${plural(action.medicines.items.length, 'medicine', 'medicines')}`,
			items: action.medicines.items.map((m) => m.medicine_name).join(' · '),
			tile: DESK_TILES.pharmacy,
			icon: DESK_ICONS.pill,
		})
	}
	return rows
}

const doctorTitle = (name: string | null) => {
	const trimmed = (name ?? '').trim()
	if (!trimmed) return 'your doctor'
	return /^dr\.?\s/i.test(trimmed) ? trimmed : `Dr. ${trimmed}`
}

interface Props {
	actions: PrescriptionAction[]
	category: BookingsCategoryFilter
	/** `appointmentId:kind` of the row whose order is being prepared (every row is disabled while it runs). */
	busyKey: string | null
	onOrder: (action: PrescriptionAction, kind: NeedsActionKind) => void
	onViewRx: (action: PrescriptionAction) => void
	/** Open referrals (a doctor sent the patient or a family member to another doctor): a click opens that doctor to book. */
	referrals?: PendingReferral[]
	onOpenReferral?: (referral: PendingReferral) => void
}

const REFER_ICON = 'M7 7h11l-3-3M17 17H6l3 3'
const CHEVRON_DOWN = 'M6 9l6 6 6-6'
const CHEVRON_UP = 'M6 15l6-6 6 6'

export default function NeedsYourAction({
	actions,
	category,
	busyKey,
	onOrder,
	onViewRx,
	referrals = [],
	onOpenReferral,
}: Props) {
	const [expanded, setExpanded] = useState(false)
	const visible = actions
		.map((action) => ({ action, rows: rowsOf(action, category) }))
		.filter((v) => v.rows.length > 0)
	const shownReferrals = category === 'all' || category === 'doctor' ? referrals : []
	if (visible.length === 0 && shownReferrals.length === 0) return null
	const shown = expanded ? visible : visible.slice(0, COLLAPSED_VISITS)

	return (
		<Box
			component="section"
			aria-label="Needs your action"
			sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
		>
			<SectionLabel label="NEEDS YOUR ACTION" />
			{shownReferrals.map((referral) => (
				<Box
					key={referral.id}
					sx={{
						borderRadius: '14px',
						bgcolor: DESK.raised,
						border: `1px solid ${DESK.line}`,
						overflow: 'hidden',
					}}
				>
					<Box
						component="button"
						type="button"
						disabled={!!busyKey}
						onClick={() => onOpenReferral?.(referral)}
						aria-label={`Book ${drName(referral.referred_doctor.name)}. Referred by ${drName(referral.referring_doctor.name)}${
							referral.patient.is_family_member ? ` for ${referral.patient.name}` : ''
						}`}
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: '12px',
							width: '100%',
							p: '12px 14px',
							textAlign: 'left',
							font: 'inherit',
							color: DESK.ink,
							bgcolor: 'transparent',
							border: 0,
							cursor: busyKey ? 'default' : 'pointer',
							'&:hover': { bgcolor: busyKey ? 'transparent' : DESK.primaryTint },
						}}
					>
						<Box
							aria-hidden="true"
							sx={{
								width: 40,
								height: 40,
								flexShrink: 0,
								borderRadius: '12px',
								bgcolor: DESK_TILES.all.bg,
								color: DESK_TILES.all.ink,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
							}}
						>
							<DeskIcon d={REFER_ICON} size={20} strokeWidth={2} />
						</Box>
						<Box sx={{ flex: 1, minWidth: 0 }}>
							<Box component="b" sx={{ display: 'block', fontSize: 15, lineHeight: '20px' }}>
								{`Book ${drName(referral.referred_doctor.name)}`}
							</Box>
							<Box
								component="span"
								sx={{
									display: 'block',
									fontSize: 12,
									lineHeight: '16px',
									color: DESK.muted,
									overflow: 'hidden',
									textOverflow: 'ellipsis',
									whiteSpace: 'nowrap',
								}}
							>
								{`Referred by ${drName(referral.referring_doctor.name)}${
									referral.patient.is_family_member ? ` · for ${referral.patient.name}` : ''
								}`}
							</Box>
						</Box>
						<Box
							component="span"
							sx={{
								px: '8px',
								py: '2px',
								borderRadius: '6px',
								fontSize: 11,
								lineHeight: '16px',
								fontWeight: 700,
								bgcolor: DESK.primarySoft,
								color: DESK.primary,
							}}
						>
							Referral
						</Box>
						<Box component="span" sx={{ color: DESK.muted, display: 'flex' }}>
							<DeskIcon d={DESK_ICONS.chevronRight} size={18} strokeWidth={2.2} />
						</Box>
					</Box>
				</Box>
			))}
			{shown.map(({ action, rows }) => (
				<Box
					key={action.appointment_id}
					sx={{
						borderRadius: '14px',
						bgcolor: DESK.raised,
						border: `1px solid ${DESK.line}`,
						overflow: 'hidden',
					}}
				>
					{rows.map((row, index) => (
						<Box
							key={row.key}
							component="button"
							type="button"
							disabled={!!busyKey}
							onClick={() => onOrder(action, row.kind)}
							aria-label={`${row.title}. Pending. ${row.items}`}
							sx={{
								display: 'flex',
								alignItems: 'center',
								gap: '12px',
								width: '100%',
								p: '12px 14px',
								textAlign: 'left',
								font: 'inherit',
								color: DESK.ink,
								bgcolor: 'transparent',
								border: 0,
								borderTop: index > 0 ? `1px solid ${DESK.lineSoft}` : 0,
								cursor: busyKey ? 'default' : 'pointer',
								opacity: busyKey && busyKey !== row.key ? 0.6 : 1,
								'&:hover': { bgcolor: busyKey ? 'transparent' : DESK.primaryTint },
							}}
						>
							<Box
								aria-hidden="true"
								sx={{
									width: 40,
									height: 40,
									flexShrink: 0,
									borderRadius: '12px',
									bgcolor: row.tile.bg,
									color: row.tile.ink,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
								}}
							>
								<DeskIcon d={row.icon} size={20} strokeWidth={2} />
							</Box>
							<Box sx={{ flex: 1, minWidth: 0 }}>
								<Box component="b" sx={{ display: 'block', fontSize: 15, lineHeight: '20px' }}>
									{row.title}
								</Box>
								<Box
									component="span"
									sx={{
										display: 'block',
										fontSize: 12,
										lineHeight: '16px',
										color: DESK.muted,
										overflow: 'hidden',
										textOverflow: 'ellipsis',
										whiteSpace: 'nowrap',
									}}
								>
									{row.items}
								</Box>
							</Box>
							<Box
								component="span"
								sx={{
									px: '8px',
									py: '2px',
									borderRadius: '6px',
									fontSize: 11,
									lineHeight: '16px',
									fontWeight: 700,
									bgcolor: DESK.warningSoft,
									color: DESK.warning,
								}}
							>
								{busyKey === row.key ? 'Opening…' : 'Pending'}
							</Box>
							<Box component="span" sx={{ color: DESK.muted, display: 'flex' }}>
								<DeskIcon d={DESK_ICONS.chevronRight} size={18} strokeWidth={2.2} />
							</Box>
						</Box>
					))}
					<Box
						component="button"
						type="button"
						disabled={!!busyKey}
						onClick={() => onViewRx(action)}
						aria-label="View prescription"
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: '8px',
							width: '100%',
							p: '10px 14px',
							textAlign: 'left',
							font: 'inherit',
							bgcolor: DESK.page,
							border: 0,
							borderTop: `1px solid ${DESK.lineSoft}`,
							cursor: busyKey ? 'default' : 'pointer',
						}}
					>
						<Box component="span" sx={{ color: DESK.primary, display: 'flex' }}>
							<DeskIcon d={DESK_ICONS.file} size={14} strokeWidth={2.2} />
						</Box>
						<Box
							component="span"
							sx={{ flex: 1, minWidth: 0, fontSize: 12, lineHeight: '16px', color: DESK.muted }}
						>
							{`Prescribed by ${doctorTitle(action.doctor_name)} ${action.prescribed_label}`}
							{action.patient ? ` · for ${action.patient.name}` : ''}
						</Box>
						<Box
							component="span"
							sx={{ fontSize: 12, lineHeight: '16px', fontWeight: 700, color: DESK.primary }}
						>
							View Rx
						</Box>
					</Box>
				</Box>
			))}
			{visible.length > COLLAPSED_VISITS && (
				<Box
					component="button"
					type="button"
					onClick={() => setExpanded((v) => !v)}
					aria-label={expanded ? 'Show fewer prescriptions' : `View all ${visible.length} prescriptions`}
					sx={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						gap: '6px',
						minHeight: 44,
						width: '100%',
						font: 'inherit',
						fontSize: 13,
						fontWeight: 700,
						color: DESK.primary,
						bgcolor: DESK.raised,
						border: `1px solid ${DESK.line}`,
						borderRadius: '14px',
						cursor: 'pointer',
					}}
				>
					{expanded ? 'Show less' : `View ${visible.length - COLLAPSED_VISITS} more`}
					<DeskIcon d={expanded ? CHEVRON_UP : CHEVRON_DOWN} size={16} strokeWidth={2.4} />
				</Box>
			)}
		</Box>
	)
}

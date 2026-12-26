// src/features/admin/ancillary-visits/VisitPanel.tsx
//
// One home visit: who, when, where and its history. No medical notes or visit codes are sent to the console.
import { Box } from '@mui/material'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import { ROUTES } from '../../../constants/routes'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import DetailDrawer, { Facts, Timeline } from '../shared/DetailDrawer'
import { PANEL_BUTTON, PANEL_DANGER, PANEL_PRIMARY } from '../shared/panelButtons'
import { ageGender, rupees, shortId, whenText } from '../shared/people/peopleFormat'
import { BUTTON } from '../verification/consoleStyles'
import { getVisit } from './careVisitsService'
import type { VisitDetail } from './types'
import { VISIT_STATE, visitWhen } from './visitFormat'

interface VisitPanelProps {
	/** The visit to show; null closes the panel. */
	visitId: string | null
	/** Changes when an action changed the visit, so it is read again. */
	version: number
	onClose: () => void
	onReschedule: (visit: VisitDetail) => void
	onCancel: (visit: VisitDetail) => void
}

const call = (label: string, phone: string) => (
	<Box
		component="a"
		href={`tel:${phone}`}
		sx={{ ...BUTTON, flex: '1 1 180px', height: 40, px: '12px', fontSize: 13, fontWeight: 700 }}
	>
		<DeskIcon d={DESK_ICONS.phone} size={16} />
		{label} · {phone}
	</Box>
)

export default function VisitPanel({ visitId, version, onClose, onReschedule, onCancel }: VisitPanelProps) {
	const [data, setData] = useState<VisitDetail | null>(null)
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		if (!visitId) return
		let stale = false
		const load = async () => {
			setError(null)
			try {
				const result = await getVisit(visitId)
				if (!stale) setData(result)
			} catch (err: unknown) {
				if (!stale) setError(err instanceof Error ? err.message : 'Could not load the visit')
			}
		}
		load()
		return () => {
			stale = true
		}
	}, [visitId, version])

	// what is held may belong to the visit opened before
	const found = data && data.visit_id === visitId ? data : null
	const state = found ? VISIT_STATE[found.state] : null
	const first = found?.patient_name?.split(' ')[0] ?? 'patient'

	return (
		<DetailDrawer
			open={!!visitId}
			onClose={onClose}
			loading={!found && !error}
			error={error}
			eyebrow={found ? `${(found.specialty ?? 'Home care').toUpperCase()} · HOME VISIT` : undefined}
			title={found?.service}
			meta={
				found &&
				state && (
					<>
						<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
							{shortId(found.request_id)}
						</Box>
						<StatusPill {...state} size="md" />
					</>
				)
			}
			footer={
				found && (
					<>
						{found.patient_id && (
							<Box
								component={Link}
								to={ROUTES.ADMIN.PATIENT.replace(':id', found.patient_id)}
								sx={PANEL_PRIMARY}
							>
								Open {first} in Patients
							</Box>
						)}
						{found.can_reschedule && (
							<Box component="button" type="button" onClick={() => onReschedule(found)} sx={PANEL_BUTTON}>
								Reschedule
							</Box>
						)}
						{found.can_cancel_booking && (
							<Box component="button" type="button" onClick={() => onCancel(found)} sx={PANEL_DANGER}>
								Cancel booking
							</Box>
						)}
					</>
				)
			}
		>
			{found && (
				<>
					{found.issues
						.filter((issue) => issue.open)
						.map((issue) => (
							<Box
								key={`${issue.reason}-${issue.minutes_ago}`}
								sx={{ p: '12px 14px', borderRadius: '12px', bgcolor: DESK.warningSoft, fontSize: 14 }}
							>
								Reported by the provider: <b>{issue.reason}</b> · {whenText(issue.minutes_ago, true)}
							</Box>
						))}
					<Facts
						items={[
							{
								label: 'Patient',
								value: `${found.patient_name} · ${ageGender(found.patient_age, found.patient_gender)}`,
							},
							{ label: 'Provider', value: found.provider_name ?? 'Not accepted yet' },
							{ label: 'When', value: visitWhen(found) },
							{ label: 'Where', value: found.area ?? '—' },
							{ label: 'Amount', value: rupees(found.amount) },
							{ label: 'Visit', value: `${found.visit_number} of ${found.visit_count}` },
						]}
					/>
					{(found.patient_phone || found.provider_phone) && (
						<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
							{found.patient_phone && call('Patient', found.patient_phone)}
							{found.provider_phone && call('Provider', found.provider_phone)}
						</Box>
					)}
					<Timeline
						steps={found.timeline.map((step) => ({
							title: step.label,
							when: whenText(step.minutes_ago, true),
						}))}
					/>
				</>
			)}
		</DetailDrawer>
	)
}

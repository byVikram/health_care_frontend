// src/features/admin/appointments/AppointmentPanel.tsx
//
// One booking: who, when, where, what happened to it, and whether a prescription was written (counts only).
import { Box } from '@mui/material'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import { ROUTES } from '../../../constants/routes'
import { DESK } from '../../../styles/deskTokens'
import DetailDrawer, { Facts, Timeline } from '../shared/DetailDrawer'
import { PANEL_BUTTON, PANEL_DANGER, PANEL_PRIMARY } from '../shared/panelButtons'
import { clockText, dayText, rupees, shortId, whenText } from '../shared/people/peopleFormat'
import { CAPS, CARD } from '../verification/consoleStyles'
import { doctorName, statusOf } from './appointmentFormat'
import { getAppointment } from './appointmentsService'
import type { AdminAppointmentItem, AppointmentDetail } from './types'

interface AppointmentPanelProps {
	/** The booking to show; null closes the panel. */
	id: string | null
	/** Changes when an action changed the booking, so it is read again. */
	version: number
	onClose: () => void
	onReschedule: (row: AdminAppointmentItem) => void
	onCancel: (row: AdminAppointmentItem) => void
}

const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`

export default function AppointmentPanel({ id, version, onClose, onReschedule, onCancel }: AppointmentPanelProps) {
	const [data, setData] = useState<AppointmentDetail | null>(null)
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		if (!id) return
		let stale = false
		const load = async () => {
			setError(null)
			try {
				const result = await getAppointment(id)
				if (!stale) setData(result)
			} catch (err: unknown) {
				if (!stale) setError(err instanceof Error ? err.message : 'Could not load the booking')
			}
		}
		load()
		return () => {
			stale = true
		}
	}, [id, version])

	// what is held may belong to the booking opened before
	const found = data && data.id === id ? data : null
	const status = found ? statusOf(found.status) : null
	const video = found?.mode === 'video_call'
	const first = (found?.holder_name ?? found?.patient_name ?? 'patient').split(' ')[0]
	const written = found?.prescription

	return (
		<DetailDrawer
			open={!!id}
			onClose={onClose}
			loading={!found && !error}
			error={error}
			eyebrow={found ? `DOCTOR · ${video ? 'VIDEO' : 'IN-CLINIC'}` : undefined}
			title={found ? `${found.doctor_speciality ?? 'Doctor'} consult` : undefined}
			meta={
				found &&
				status && (
					<>
						<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
							{shortId(found.id)}
						</Box>
						<StatusPill label={status.label} tone={status.tone} size="md" />
					</>
				)
			}
			footer={
				found && (
					<>
						<Box
							component={Link}
							to={ROUTES.ADMIN.PATIENT.replace(':id', found.holder_id ?? found.patient_id ?? '')}
							sx={PANEL_PRIMARY}
						>
							Open {first} in Patients
						</Box>
						{found.action?.can_reschedule && (
							<Box component="button" type="button" onClick={() => onReschedule(found)} sx={PANEL_BUTTON}>
								Reschedule
							</Box>
						)}
						{found.action?.can_cancel && (
							<Box component="button" type="button" onClick={() => onCancel(found)} sx={PANEL_DANGER}>
								Cancel booking
							</Box>
						)}
					</>
				)
			}
		>
			{found && written && (
				<>
					{found.note && (
						<Box sx={{ p: '12px 14px', borderRadius: '12px', bgcolor: DESK.warningSoft, fontSize: 14 }}>
							{found.note}
						</Box>
					)}
					<Facts
						items={[
							{
								label: 'Patient',
								value: found.holder_name
									? `${found.patient_name} (booked by ${found.holder_name})`
									: found.patient_name,
							},
							{ label: 'Phone', value: found.patient_phone ?? '—' },
							{
								label: 'Provider',
								value: [doctorName(found.doctor_name), found.doctor_speciality]
									.filter(Boolean)
									.join(' · '),
							},
							{
								label: 'When',
								value: `${dayText(found.appointment_date)} · ${clockText(found.start_time)}`,
							},
							{ label: 'Where', value: video ? 'Video call in the app' : (found.hospital_name ?? '—') },
							{ label: 'Fee', value: rupees(found.fees) },
							{ label: 'City', value: found.city ?? '—' },
						]}
					/>
					<Timeline
						steps={found.timeline.map((step) => ({
							title: step.by ? `${step.label} · ${step.by}` : step.label,
							when: whenText(step.minutes_ago, true),
						}))}
					/>
					<Box sx={{ ...CARD, p: '14px 16px' }}>
						<Box sx={CAPS}>PRESCRIPTION & LINKED ORDERS</Box>
						<Box sx={{ mt: '6px', fontSize: 14, color: DESK.inkSoft }}>
							{!written.written
								? 'No prescription written yet.'
								: `Prescription written: ${count(written.medicines, 'medicine')}, ${count(written.lab_tests, 'lab test')}.`}
						</Box>
					</Box>
				</>
			)}
		</DetailDrawer>
	)
}

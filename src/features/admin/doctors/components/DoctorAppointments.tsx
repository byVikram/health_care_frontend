// src/features/admin/doctors/components/DoctorAppointments.tsx
import { Box } from '@mui/material'
import { useCallback } from 'react'
import StatusPill from '../../../../components/common/StatusPill/StatusPill'
import type { DataColumn } from '../../../../components/common/Table/DataTable'
import { DESK } from '../../../../styles/deskTokens'
import BookingsTable, { type BookingsQuery } from '../../shared/people/BookingsTable'
import { ageGender, bookingStatus, clockText, dayText, rupees, shortId } from '../../shared/people/peopleFormat'
import { getDoctorAppointments } from '../doctorsService'
import type { DoctorAppointment } from '../types'

const MODE: Record<DoctorAppointment['mode'], string> = { clinic_visit: 'Clinic visit', video_call: 'Video consult' }

const COLUMNS: DataColumn<DoctorAppointment>[] = [
	{
		key: 'booking',
		header: 'Booking',
		render: (row) => (
			<>
				<Box title={row.id} sx={{ fontWeight: 700, color: DESK.primary }}>
					{shortId(row.id)}
				</Box>
				<Box sx={{ fontSize: 12, color: DESK.muted }}>{MODE[row.mode]}</Box>
			</>
		),
	},
	{
		key: 'patient',
		header: 'Patient',
		render: (row) => (
			<>
				<Box sx={{ fontWeight: 600 }}>{row.patient.name}</Box>
				<Box sx={{ fontSize: 12, color: DESK.muted }}>{ageGender(row.patient.age, row.patient.gender)}</Box>
			</>
		),
	},
	{
		key: 'when',
		header: 'Date & time',
		render: (row) => (
			<Box sx={{ whiteSpace: 'nowrap' }}>
				<Box sx={{ fontWeight: 600 }}>{dayText(row.date)}</Box>
				<Box sx={{ fontSize: 12, color: DESK.muted }}>{clockText(row.start_time)}</Box>
			</Box>
		),
	},
	{ key: 'visit', header: 'Visit', render: (row) => (row.follow_up ? 'Follow-up' : 'New consult') },
	{ key: 'fee', header: 'Fee', render: (row) => <Box sx={{ fontWeight: 600 }}>{rupees(row.fee)}</Box> },
	{
		key: 'status',
		header: 'Status',
		render: (row) => <StatusPill size="md" {...bookingStatus(row.status)} />,
	},
]

export default function DoctorAppointments({ doctorId }: { doctorId: string }) {
	const fetchBookings = useCallback((query: BookingsQuery) => getDoctorAppointments(doctorId, query), [doctorId])

	return (
		<BookingsTable
			fetchBookings={fetchBookings}
			columns={COLUMNS}
			csv={[
				{ header: 'Booking ID', value: (row) => row.id },
				{ header: 'Type', value: (row) => MODE[row.mode] },
				{ header: 'Patient', value: (row) => row.patient.name },
				{ header: 'Date', value: (row) => row.date },
				{ header: 'Time', value: (row) => clockText(row.start_time) },
				{ header: 'Visit', value: (row) => (row.follow_up ? 'Follow-up' : 'New consult') },
				{ header: 'Fee', value: (row) => row.fee },
				{ header: 'Status', value: (row) => bookingStatus(row.status).label },
			]}
			fileName="doctor-appointments"
			rowKey={(row) => row.id}
			noun="appointments"
			modes
		/>
	)
}

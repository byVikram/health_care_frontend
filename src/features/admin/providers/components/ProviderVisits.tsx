// src/features/admin/providers/components/ProviderVisits.tsx
import { Box } from '@mui/material'
import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import StatusPill from '../../../../components/common/StatusPill/StatusPill'
import type { DataColumn } from '../../../../components/common/Table/DataTable'
import { ROUTES } from '../../../../constants/routes'
import { DESK } from '../../../../styles/deskTokens'
import BookingsTable, { type BookingsQuery } from '../../shared/people/BookingsTable'
import { ageGender, bookingStatus, clockText, dayText, rupees, shortId } from '../../shared/people/peopleFormat'
import { getProviderVisits } from '../providersService'
import type { ProviderVisit } from '../types'

const COLUMNS: DataColumn<ProviderVisit>[] = [
	{
		key: 'booking',
		header: 'Booking',
		render: (row) => (
			<>
				<Box
					component={Link}
					to={`${ROUTES.ADMIN.ANCILLARY}?period=all&q=${encodeURIComponent(row.order_id)}`}
					title={row.order_id}
					sx={{ fontWeight: 700, color: DESK.primary, textDecoration: 'none', whiteSpace: 'nowrap' }}
				>
					{shortId(row.order_id)}
				</Box>
				<Box sx={{ fontSize: 12, color: DESK.muted }}>Home visit</Box>
			</>
		),
	},
	{
		key: 'patient',
		header: 'Patient',
		render: (row) =>
			row.patient ? (
				<>
					<Box sx={{ fontWeight: 600 }}>{row.patient.name}</Box>
					<Box sx={{ fontSize: 12, color: DESK.muted }}>{ageGender(row.patient.age, row.patient.gender)}</Box>
				</>
			) : (
				'—'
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
	{ key: 'service', header: 'Service', render: (row) => row.service || '—' },
	{
		key: 'fee',
		header: 'Fee',
		render: (row) => (
			<>
				<Box sx={{ fontWeight: 600 }}>{rupees(row.fee)}</Box>
				<Box sx={{ fontSize: 12, color: DESK.muted }}>Pay after visit</Box>
			</>
		),
	},
	{ key: 'address', header: 'Address', render: (row) => row.address_label || '—' },
	{ key: 'status', header: 'Status', render: (row) => <StatusPill size="md" {...bookingStatus(row.status)} /> },
]

export default function ProviderVisits({ providerId }: { providerId: string }) {
	const fetchBookings = useCallback((query: BookingsQuery) => getProviderVisits(providerId, query), [providerId])

	return (
		<BookingsTable
			fetchBookings={fetchBookings}
			columns={COLUMNS}
			csv={[
				{ header: 'Order ID', value: (row) => row.order_id },
				{ header: 'Patient', value: (row) => row.patient?.name },
				{ header: 'Date', value: (row) => row.date },
				{ header: 'Time', value: (row) => clockText(row.start_time) },
				{ header: 'Service', value: (row) => row.service },
				{ header: 'Fee', value: (row) => row.fee },
				{ header: 'Address', value: (row) => row.address_label },
				{ header: 'Status', value: (row) => bookingStatus(row.status).label },
			]}
			fileName="provider-visits"
			rowKey={(row) => row.id}
			noun="visits"
		/>
	)
}

// src/features/admin/orders/OrderSide.tsx
//
// The right column of one order: who advised it, who and where, the partner, and what support can do.
import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ROUTES } from '../../../constants/routes'
import { DESK } from '../../../styles/deskTokens'
import { dayText } from '../shared/people/peopleFormat'
import { SectionCard } from '../shared/people/RecordParts'
import { PANEL_BUTTON, PANEL_DANGER, PANEL_PRIMARY } from '../shared/panelButtons'
import { CAPS } from '../verification/consoleStyles'
import { doctorTitle, KIND_PAGE, stampText } from './orderFormat'
import type { OrderDetail, OrderKind } from './types'

const SMALL_BUTTON = { ...PANEL_BUTTON, height: 34, fontSize: 13, textDecoration: 'none' }

function Fact({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
	return (
		<Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
			<Box sx={{ fontSize: 12, color: DESK.muted }}>{label}</Box>
			<Box sx={{ fontSize: 14, fontWeight: 700 }}>{value}</Box>
			{note && <Box sx={{ fontSize: 12, color: DESK.muted }}>{note}</Box>}
		</Box>
	)
}

const reportText = (order: OrderDetail) => {
	const reports = order.reports
	if (reports?.count) return { value: 'Ready', note: `Received ${stampText(reports.latest_at)}` }
	if (reports?.fetch_status === 'failed') return { value: 'Not received', note: 'Fetch it from the lab again' }
	return { value: 'Not ready yet', note: 'Shared in the app when ready' }
}

interface OrderSideProps {
	kind: OrderKind
	order: OrderDetail
	busy: boolean
	onRefresh: () => void
	onCancel: () => void
}

export default function OrderSide({ kind, order, busy, onRefresh, onCancel }: OrderSideProps) {
	const lab = kind === 'lab'
	const page = KIND_PAGE[kind]
	const { patient, visit } = order
	const who = lab ? order.collector : order.delivery
	const phone = patient.phone

	return (
		<SectionCard title={lab ? 'Order details' : 'Delivery details'} caps>
			{visit && visit.doctor_name && (
				<Box sx={{ border: `1px solid ${DESK.line}`, borderRadius: '12px', p: '12px' }}>
					<Box sx={{ ...CAPS, mb: '6px' }}>{lab ? 'ADVISED BY' : 'PRESCRIBED BY'}</Box>
					<Box sx={{ fontSize: 14, fontWeight: 800 }}>{doctorTitle(visit.doctor_name)}</Box>
					<Box sx={{ fontSize: 12, color: DESK.muted }}>
						In a consultation on {dayText(visit.date)} · {visit.mode.replace(/_/g, ' ').toLowerCase()}
					</Box>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px', mt: '10px' }}>
						{visit.doctor_id && (
							<Box
								component={Link}
								to={ROUTES.ADMIN.DOCTOR.replace(':id', visit.doctor_id)}
								sx={SMALL_BUTTON}
							>
								Doctor record
							</Box>
						)}
						<Box
							component={Link}
							to={`${ROUTES.ADMIN.APPOINTMENTS}?q=${encodeURIComponent(visit.appointment_id)}`}
							sx={SMALL_BUTTON}
						>
							Appointment
						</Box>
					</Box>
				</Box>
			)}

			<Fact
				label="Patient"
				value={
					<Link to={ROUTES.ADMIN.PATIENT.replace(':id', order.patient_id)} style={{ color: DESK.primary }}>
						{patient.name ?? '—'}
					</Link>
				}
				note={[patient.gender, patient.age === null ? '' : `${patient.age} yrs`, phone]
					.filter(Boolean)
					.join(' · ')}
			/>
			<Fact
				label={lab ? 'Collection address' : 'Delivery address'}
				value={order.address ?? '—'}
				note={[order.city, order.state, order.pincode].filter(Boolean).join(', ')}
			/>
			{lab ? (
				<Fact label="Slot" value={stampText(order.appointment_at)} />
			) : (
				<Fact label="Expected by" value={stampText(order.expected_by)} />
			)}
			<Fact
				label={lab ? 'Sample collector' : 'Delivery'}
				value={who?.name ?? (lab ? 'Not assigned yet' : 'Handled by the pharmacy partner')}
				note={who?.phone ?? (lab ? 'Assigned by the lab' : 'Rider details appear once it is out')}
			/>
			<Fact
				label={page.partnerLabel}
				value={order.partner ?? '—'}
				note={`Our reference: ${order.reference_id}`}
			/>
			{lab ? (
				<Fact label="Report" {...reportText(order)} />
			) : (
				<Fact
					label="Prescription"
					value={order.prescriptions?.count ? 'Sent with the order' : 'None'}
					note={order.prescriptions?.count ? `${order.prescriptions.count} file(s)` : undefined}
				/>
			)}

			<Box
				sx={{
					display: 'flex',
					flexDirection: 'column',
					gap: '8px',
					borderTop: `1px solid ${DESK.line}`,
					pt: '14px',
				}}
			>
				<Box sx={CAPS}>ACTIONS</Box>
				{order.can_refresh && (
					<Box
						component="button"
						type="button"
						disabled={busy}
						onClick={onRefresh}
						sx={{ ...PANEL_PRIMARY, flex: 'none' }}
					>
						{page.refreshLabel}
					</Box>
				)}
				{order.tracking_link && /^https?:\/\//.test(order.tracking_link) && (
					<Box
						component="a"
						href={order.tracking_link}
						target="_blank"
						rel="noopener noreferrer"
						sx={{ ...PANEL_BUTTON, flex: 'none', textDecoration: 'none' }}
					>
						Open tracking
					</Box>
				)}
				{order.can_cancel && (
					<Box
						component="button"
						type="button"
						disabled={busy}
						onClick={onCancel}
						sx={{ ...PANEL_DANGER, flex: 'none' }}
					>
						Cancel order
					</Box>
				)}
				<Box sx={{ fontSize: 12, color: DESK.muted }}>
					Every action is saved in the admin activity log with your name.
				</Box>
			</Box>
		</SectionCard>
	)
}

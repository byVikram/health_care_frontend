// src/features/admin/doctors/components/DoctorPerformance.tsx
//
// The last 30 days: consults, what was prescribed and referrals. Counts only: no medicine or test names reach the console.
import { Box } from '@mui/material'
import { useCallback } from 'react'
import { DESK } from '../../../../styles/deskTokens'
import { percentText, reviewsText } from '../../shared/people/peopleFormat'
import { KpiRow, Lines, SectionCard } from '../../shared/people/RecordParts'
import { useRecord } from '../../shared/people/useRecord'
import { getDoctorPerformance } from '../doctorsService'

export default function DoctorPerformance({ doctorId }: { doctorId: string }) {
	const fetchPerformance = useCallback((id: string) => getDoctorPerformance(id), [])
	const { record: data, error } = useRecord(fetchPerformance, doctorId)

	if (!data) {
		return (
			<Box role={error ? 'alert' : undefined} sx={{ fontSize: 14, color: error ? DESK.danger : DESK.muted }}>
				{error ?? 'Loading…'}
			</Box>
		)
	}

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
			<Box>
				<Box component="h2" sx={{ m: 0, fontSize: 15, fontWeight: 800 }}>
					Performance
				</Box>
				<Box sx={{ fontSize: 12, color: DESK.muted }}>
					Last {data.days} days · consults, what was prescribed and referrals
				</Box>
			</Box>
			<KpiRow
				items={[
					{
						label: 'Consults completed',
						value: data.consults,
						note: `${data.clinic} clinic · ${data.video} video`,
					},
					{
						label: 'Cancelled by doctor',
						value: data.cancelled_by_doctor,
						note: `${percentText(data.cancelled_by_doctor_rate)} of bookings`,
					},
					{ label: 'Patient no-shows', value: data.no_shows },
					{
						label: 'Repeat patients',
						value: data.repeat_patients,
						note: 'came back after an earlier consult',
					},
					{
						label: 'Rating',
						value: data.rating === null ? '—' : `★ ${data.rating}`,
						note: reviewsText(data.reviews),
					},
				]}
			/>
			<Box sx={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
				<SectionCard title="Medicines">
					<Lines
						items={[
							{ label: 'Consults with medicines prescribed', value: data.medicines.consults },
							{ label: 'Share of consults', value: percentText(data.medicines.rate) },
						]}
					/>
				</SectionCard>
				<SectionCard title="Lab tests">
					<Lines
						items={[
							{ label: 'Consults with tests advised', value: data.lab_tests.consults },
							{ label: 'Share of consults', value: percentText(data.lab_tests.rate) },
						]}
					/>
				</SectionCard>
				<SectionCard title="Referrals">
					<Lines
						items={[
							{ label: 'Referrals made to other doctors', value: data.referrals.made },
							{ label: 'Patients who booked', value: data.referrals.booked },
							{ label: 'Conversion', value: percentText(data.referrals.rate) },
						]}
					/>
					<Box sx={{ height: 6, borderRadius: '999px', bgcolor: '#E3EAEB', overflow: 'hidden' }}>
						<Box sx={{ height: '100%', width: `${data.referrals.rate ?? 0}%`, bgcolor: DESK.info }} />
					</Box>
				</SectionCard>
			</Box>
		</Box>
	)
}

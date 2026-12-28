// src/features/admin/providers/components/ProviderPerformance.tsx
import { Box } from '@mui/material'
import { useCallback } from 'react'
import { DESK } from '../../../../styles/deskTokens'
import { percentText, reviewsText } from '../../shared/people/peopleFormat'
import { KpiRow, Lines, SectionCard } from '../../shared/people/RecordParts'
import { useRecord } from '../../shared/people/useRecord'
import { getProviderPerformance } from '../providersService'

export default function ProviderPerformance({ providerId }: { providerId: string }) {
	const fetchPerformance = useCallback((id: string) => getProviderPerformance(id), [])
	const { record: data, error } = useRecord(fetchPerformance, providerId)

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
				<Box sx={{ fontSize: 12, color: DESK.muted }}>Last {data.days} days · home visits and requests</Box>
			</Box>
			<KpiRow
				items={[
					{
						label: 'Visits completed',
						value: data.visits,
						note: data.top_service && `${data.top_service} most booked`,
					},
					{
						label: 'Requests accepted',
						value: percentText(data.offers.acceptance_rate),
						note: `${data.offers.accepted} of ${data.offers.received} nearby requests`,
					},
					{
						label: 'Cancelled by provider',
						value: data.cancelled_by_provider,
						note: `${percentText(data.cancelled_by_provider_rate)} of accepted visits`,
					},
					{ label: 'Repeat patients', value: data.repeat_patients, note: 'booked them again' },
					{
						label: 'Rating',
						value: data.rating === null ? '—' : `★ ${data.rating}`,
						note: reviewsText(data.reviews),
					},
				]}
			/>
			<Box sx={{ maxWidth: 560 }}>
				<SectionCard title="Visit requests">
					<Lines
						items={[
							{ label: 'Nearby requests received', value: data.offers.received },
							{ label: 'Accepted', value: data.offers.accepted },
							{ label: 'Declined or missed', value: data.offers.declined_or_missed },
							{ label: 'Patient no-shows', value: data.no_shows },
						]}
					/>
				</SectionCard>
			</Box>
		</Box>
	)
}

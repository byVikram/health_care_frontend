// src/features/admin/patients/components/PatientActivity.tsx
//
// What changed on the account: by the patient, providers, the system and admins, newest first.
import { Box } from '@mui/material'
import { useEffect, useState } from 'react'
import { DESK } from '../../../../styles/deskTokens'
import { whenText } from '../../shared/people/peopleFormat'
import { SectionCard } from '../../shared/people/RecordParts'
import { BUTTON } from '../../verification/consoleStyles'
import { getPatientActivity } from '../patientsService'
import type { PatientActivityItem } from '../types'

const PAGE_SIZE = 20

export default function PatientActivity({ patientId }: { patientId: string }) {
	const [page, setPage] = useState(1)
	const [data, setData] = useState<{ items: PatientActivityItem[]; total: number } | null>(null)

	useEffect(() => {
		let stale = false
		const load = async () => {
			try {
				const result = await getPatientActivity(patientId, page, PAGE_SIZE)
				if (!stale) setData(result)
			} catch {
				if (!stale) setData({ items: [], total: 0 }) // the request layer has already said why
			}
		}
		void load()
		return () => {
			stale = true
		}
	}, [patientId, page])

	const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE))

	return (
		<SectionCard
			title="Account activity"
			aside="What this user, providers, the system and admins did, newest first"
		>
			{!data && <Box sx={{ fontSize: 14, color: DESK.muted }}>Loading…</Box>}
			{data?.items.length === 0 && <Box sx={{ fontSize: 14, color: DESK.muted }}>Nothing recorded yet.</Box>}
			<Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
				{data?.items.map((item, index) => (
					<Box component="li" key={`${item.created_at}-${index}`} sx={{ display: 'flex', gap: '14px' }}>
						<Box
							aria-hidden="true"
							sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 12 }}
						>
							<Box
								sx={{
									width: 12,
									height: 12,
									mt: '4px',
									borderRadius: '50%',
									bgcolor: item.own ? DESK.ink : '#A3B0B2',
									boxShadow: '0 0 0 3px #EEF2F2',
									flexShrink: 0,
								}}
							/>
							{index < data.items.length - 1 && (
								<Box sx={{ flex: 1, width: 2, my: '4px', bgcolor: '#E3EAEB' }} />
							)}
						</Box>
						<Box sx={{ pb: '18px' }}>
							<Box sx={{ fontSize: 14 }}>
								<b>{item.by}</b> · {item.title}
							</Box>
							<Box sx={{ fontSize: 12, color: DESK.muted }}>{whenText(item.minutes_ago)}</Box>
						</Box>
					</Box>
				))}
			</Box>
			{pages > 1 && (
				<Box sx={{ display: 'flex', gap: '10px', alignItems: 'center', fontSize: 13, color: DESK.muted }}>
					<Box
						component="button"
						type="button"
						disabled={page === 1}
						onClick={() => setPage(page - 1)}
						sx={{ ...BUTTON, height: 34, px: '12px', '&:disabled': { opacity: 0.55 } }}
					>
						Newer
					</Box>
					Page {page} of {pages}
					<Box
						component="button"
						type="button"
						disabled={page === pages}
						onClick={() => setPage(page + 1)}
						sx={{ ...BUTTON, height: 34, px: '12px', '&:disabled': { opacity: 0.55 } }}
					>
						Older
					</Box>
				</Box>
			)}
		</SectionCard>
	)
}

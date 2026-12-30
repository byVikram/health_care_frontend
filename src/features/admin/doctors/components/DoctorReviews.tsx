// src/features/admin/doctors/components/DoctorReviews.tsx
import { Box } from '@mui/material'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { canOpen } from '../../../../constants/adminNav'
import { ROUTES } from '../../../../constants/routes'
import { useAuth } from '../../../../hooks/useAuth'
import { DESK } from '../../../../styles/deskTokens'
import { LinesSkeleton } from '../../shared/AdminSkeletons'
import { minutesAgoText } from '../../shared/people/peopleFormat'
import { SectionCard } from '../../shared/people/RecordParts'
import { BUTTON } from '../../verification/consoleStyles'
import { getDoctorReviews } from '../doctorsService'
import type { DoctorReview } from '../types'

const PAGE_SIZE = 10

export default function DoctorReviews({ doctorId }: { doctorId: string }) {
	const { role } = useAuth()
	const [page, setPage] = useState(1)
	const [data, setData] = useState<{ items: DoctorReview[]; total: number } | null>(null)
	const canModerate = canOpen({ label: '', path: '', icon: '', area: 'moderation' }, role)

	useEffect(() => {
		let stale = false
		const load = async () => {
			try {
				const result = await getDoctorReviews(doctorId, page, PAGE_SIZE)
				if (!stale) setData(result)
			} catch {
				if (!stale) setData({ items: [], total: 0 }) // the request layer has already said why
			}
		}
		void load()
		return () => {
			stale = true
		}
	}, [doctorId, page])

	const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE))

	return (
		<SectionCard
			title="Published reviews"
			aside={canModerate && <Link to={ROUTES.ADMIN.REVIEWS}>Moderate in Review management →</Link>}
		>
			{!data && <LinesSkeleton label="Loading reviews" />}
			{data?.items.length === 0 && <Box sx={{ fontSize: 14, color: DESK.muted }}>No published reviews yet.</Box>}
			{data?.items.map((review) => (
				<Box key={review.id} sx={{ borderTop: `1px solid ${DESK.lineSoft}`, pt: '10px' }}>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'baseline' }}>
						<Box component="b" sx={{ fontSize: 14 }}>
							{review.patient_name}
						</Box>
						<Box
							component="span"
							aria-label={`${review.rating} out of 5`}
							sx={{ color: '#E0A100', fontSize: 13 }}
						>
							{'★'.repeat(review.rating)}
							<Box component="span" sx={{ color: DESK.lineStrong }}>
								{'★'.repeat(Math.max(0, 5 - review.rating))}
							</Box>
						</Box>
						<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
							{minutesAgoText(review.minutes_ago)}
						</Box>
					</Box>
					{review.comment && <Box sx={{ fontSize: 14, color: DESK.inkSoft }}>{review.comment}</Box>}
				</Box>
			))}
			{pages > 1 && (
				<Box sx={{ display: 'flex', gap: '10px', alignItems: 'center', fontSize: 13, color: DESK.muted }}>
					<Box
						component="button"
						type="button"
						disabled={page === 1}
						onClick={() => setPage(page - 1)}
						sx={{ ...BUTTON, height: 34, px: '12px', '&:disabled': { opacity: 0.55 } }}
					>
						Previous
					</Box>
					Page {page} of {pages}
					<Box
						component="button"
						type="button"
						disabled={page === pages}
						onClick={() => setPage(page + 1)}
						sx={{ ...BUTTON, height: 34, px: '12px', '&:disabled': { opacity: 0.55 } }}
					>
						Next
					</Box>
				</Box>
			)}
		</SectionCard>
	)
}

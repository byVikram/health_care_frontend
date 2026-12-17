// src/features/doctor/home/PatientQuestionsCard.tsx
//
// "Patient questions": the newest public Q&A questions nobody has answered yet (the same ones the mobile Home counts). A row opens the
// question, where the doctor answers it under their verified profile. The "possible red flag" chip of the design is not drawn: the
// questions API carries no such flag.
import { Box } from '@mui/material'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import AppSkeleton from '../../../components/common/Skeleton/AppSkeleton'
import { DESK } from '../../../styles/deskTokens'
import type { PatientQuestion } from '../../../services/qaService'
import { CardNote, TextLink } from './homeCommon'
import { cardSx } from './homeStyles'

interface Props {
	items: PatientQuestion[] | null
	failed: boolean
	onOpen: (id: string) => void
	onViewAll: () => void
}

/** "2 hr ago", "3 days ago". */
function ago(iso: string): string {
	const minutes = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000))
	if (Number.isNaN(minutes)) return ''
	if (minutes < 1) return 'just now'
	if (minutes < 60) return `${minutes} min ago`
	const hours = Math.round(minutes / 60)
	if (hours < 24) return `${hours} hr ago`
	const days = Math.round(hours / 24)
	return `${days} ${days === 1 ? 'day' : 'days'} ago`
}

export default function PatientQuestionsCard({ items, failed, onOpen, onViewAll }: Props) {
	return (
		<Box component="section" sx={{ ...cardSx, overflow: 'hidden' }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: '14px', p: { xs: '16px', md: '20px 24px' } }}>
				<Box
					component="span"
					sx={{
						width: 52,
						height: 52,
						flexShrink: 0,
						borderRadius: '14px',
						bgcolor: DESK.primarySoft,
						color: DESK.primary,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
					}}
				>
					<DeskIcon d="M4 5h16v11H9l-5 4zM8 9h8M8 12h5" size={22} />
				</Box>
				<Box sx={{ flexGrow: 1, minWidth: 0 }}>
					<Box
						component="h2"
						sx={{ m: 0, fontSize: 22, lineHeight: '28px', fontWeight: 800, color: DESK.ink }}
					>
						Patient questions
					</Box>
					<Box sx={{ fontSize: 15, color: DESK.muted }}>
						Free public Q&amp;A in your specialities · your answer is shown with your verified profile
					</Box>
				</Box>
				<Box sx={{ display: { xs: 'none', sm: 'block' } }}>
					<TextLink label="View all" onClick={onViewAll} />
				</Box>
			</Box>
			<Box sx={{ borderTop: `1px solid ${DESK.lineSoft}` }}>
				{failed ? (
					<CardNote text="Couldn’t load the questions." />
				) : items === null ? (
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px', p: { xs: '14px 16px', md: '16px 24px' } }}>
						{[0, 1, 2].map((i) => (
							<AppSkeleton key={i} height={56} sx={{ borderRadius: '12px' }} />
						))}
					</Box>
				) : items.length === 0 ? (
					<CardNote text="No open questions right now." />
				) : (
					items.map((q, index) => (
						<Box
							key={q.id}
							component="button"
							type="button"
							onClick={() => onOpen(q.id)}
							sx={{
								display: 'block',
								width: '100%',
								p: { xs: '14px 16px', md: '16px 24px' },
								border: 0,
								borderTop: index === 0 ? 0 : `1px solid ${DESK.lineSoft}`,
								bgcolor: 'transparent',
								textAlign: 'left',
								fontFamily: 'inherit',
								cursor: 'pointer',
								'&:hover': { bgcolor: DESK.primaryTint },
							}}
						>
							<Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px 10px' }}>
								{q.tag ? (
									<Box
										component="span"
										sx={{
											px: '10px',
											height: 26,
											borderRadius: '8px',
											bgcolor: DESK.lilacSoft,
											color: DESK.lilac,
											fontSize: 13,
											fontWeight: 800,
											display: 'inline-flex',
											alignItems: 'center',
										}}
									>
										{q.tag}
									</Box>
								) : null}
								<Box component="span" sx={{ fontSize: 14, color: DESK.muted }}>
									{[
										q.gender || q.age
											? `Asked for ${[q.gender, q.age ? `${q.age} yrs` : null].filter(Boolean).join(', ')}`
											: null,
										ago(q.created_at),
									]
										.filter(Boolean)
										.join(' · ')}
								</Box>
							</Box>
							<Box sx={{ mt: '6px', fontSize: 18, fontWeight: 800, color: DESK.ink }}>
								{q.question || q.short_description}
							</Box>
						</Box>
					))
				)}
			</Box>
		</Box>
	)
}

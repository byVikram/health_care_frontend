// src/features/admin/dashboard/overview/AttentionCards.tsx
//
// "Needs attention": each card says how many are waiting and opens the page where they are dealt with.
import { Box } from '@mui/material'
import { Link } from 'react-router-dom'
import { ROUTES } from '../../../../constants/routes'
import { DESK } from '../../../../styles/deskTokens'
import { plural } from '../dashboardFormat'
import Panel from '../Panel'
import type { AttentionCard } from '../types'

type Tone = 'danger' | 'warning' | 'primary'

const TONES: Record<Tone, { fg: string; bg: string; line: string }> = {
	danger: { fg: DESK.danger, bg: '#FFFBFA', line: DESK.dangerLine },
	warning: { fg: DESK.warning, bg: '#FFFCF5', line: DESK.warningLine },
	primary: { fg: DESK.primary, bg: '#F5FAFA', line: DESK.mintText },
}

interface Words {
	title: string
	detail: string
	action: string
	to: string
	tone: Tone
}

/** "4 Ask a doctor questions · 5 reviews", the kinds with nothing left out. */
const listed = (parts: [number, string][]) =>
	parts
		.filter(([count]) => count > 0)
		.map(([, text]) => text)
		.join(' · ') || 'Nothing waiting'

const words = (card: AttentionCard): Words => {
	switch (card.key) {
		case 'applications_overdue':
			return {
				title: `Applications over ${card.hours} hrs`,
				detail: `${card.unassigned} not assigned to anyone yet`,
				action: 'Open verification queue',
				to: card.count ? `${ROUTES.ADMIN.VERIFICATIONS}?overdue=1` : ROUTES.ADMIN.VERIFICATIONS,
				tone: 'danger',
			}
		case 'moderation':
			return {
				title: 'Waiting for moderation',
				detail: listed([
					[card.questions, plural(card.questions, 'Ask a doctor question')],
					[card.reviews, plural(card.reviews, 'review')],
					[card.comments, plural(card.comments, 'comment')],
				]),
				action: 'Review',
				// the first kind that has something waiting
				to: card.questions
					? `${ROUTES.ADMIN.QA}?status=pending`
					: card.reviews
						? `${ROUTES.ADMIN.REVIEWS}?status=pending`
						: ROUTES.ADMIN.COMMENTS,
				tone: 'warning',
			}
		case 'new_applications':
			return {
				title: 'New applications today',
				detail: `${plural(card.doctors, 'doctor')} · ${plural(card.ancillary, 'ancillary provider')}`,
				action: 'Review applications',
				to: ROUTES.ADMIN.VERIFICATIONS,
				tone: 'primary',
			}
		case 'visit_escalations':
			return {
				title: 'Home visits needing attention',
				detail: 'Issues raised, late starts and visits nobody accepted',
				action: 'Open ancillary visits',
				to: ROUTES.ADMIN.ANCILLARY,
				tone: 'danger',
			}
		case 'orders_attention':
			return {
				title: 'Orders needing attention',
				detail: `${card.lab} lab · ${card.pharmacy} pharmacy`,
				action: 'Open orders',
				to: `${card.lab || !card.pharmacy ? ROUTES.ADMIN.LAB_ORDERS : ROUTES.ADMIN.PHARMACY_ORDERS}?show=attention`,
				tone: 'warning',
			}
	}
}

export default function AttentionCards({ cards }: { cards: AttentionCard[] }) {
	return (
		<Panel title="Needs attention" caption="Waiting on the admin team">
			<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
				{cards.map((card) => {
					const { title, detail, action, to, tone } = words(card)
					const colors = card.count ? TONES[tone] : { fg: DESK.muted, bg: DESK.raised, line: DESK.line }
					return (
						<Box
							key={card.key}
							component={Link}
							to={to}
							sx={{
								display: 'flex',
								gap: '12px',
								p: '10px 14px',
								borderRadius: '12px',
								border: `1px solid ${colors.line}`,
								bgcolor: colors.bg,
								color: DESK.ink,
								textDecoration: 'none',
							}}
						>
							<Box sx={{ fontSize: 24, lineHeight: '30px', fontWeight: 800, color: colors.fg }}>
								{card.count}
							</Box>
							<Box sx={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: 13 }}>
								<Box component="span" sx={{ fontSize: 14, fontWeight: 800 }}>
									{title}
								</Box>
								<Box component="span" sx={{ color: DESK.muted }}>
									{detail}
								</Box>
								<Box component="span" sx={{ fontWeight: 800, color: colors.fg }}>
									{action} →
								</Box>
							</Box>
						</Box>
					)
				})}
			</Box>
		</Panel>
	)
}

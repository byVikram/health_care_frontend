// src/features/doctor/home/NeedsActionCard.tsx
//
// "Needs your action": the waiting booking requests (with how many are marked urgent and when the soonest one has to be answered) and
// the open public questions. A row opens the page that handles it. "Prescriptions to sign" is not drawn: neither the mobile app nor
// the backend has anything to read it from.
import { Box } from '@mui/material'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import AppSkeleton from '../../../components/common/Skeleton/AppSkeleton'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import type { Appointment } from '../../../types/appointment'
import { formatMinutes, isUrgentRequest } from '../../schedule/scheduleUtils'
import { cardSx } from './homeStyles'

/** Requests have to be answered within 6 hours of being made (the rule the Booking requests column states); later ones are offered on. */
const ANSWER_WITHIN_MINUTES = 6 * 60

interface Props {
	requests: Appointment[]
	requestsLoaded: boolean
	requestsFailed: boolean
	questionsTotal: number | null
	onRequests: () => void
	onQuestions: () => void
}

/** Minutes left for the request that has to be answered first; null when none has a readable time or all are overdue. */
function soonestReplyMinutes(requests: Appointment[]): number | null {
	const left = requests
		.map((r) => Date.parse(r.created_at))
		.filter((t) => !Number.isNaN(t))
		.map((t) => Math.ceil((t + ANSWER_WITHIN_MINUTES * 60_000 - Date.now()) / 60_000))
		.filter((m) => m > 0)
	return left.length ? Math.min(...left) : null
}

interface RowProps {
	title: string
	sub: string
	subDanger?: boolean
	count: number | null
	countBg: string
	tileBg: string
	tileInk: string
	icon: string
	onClick: () => void
}

function ActionRow({ title, sub, subDanger, count, countBg, tileBg, tileInk, icon, onClick }: RowProps) {
	return (
		<Box
			component="button"
			type="button"
			onClick={onClick}
			sx={{
				width: '100%',
				display: 'flex',
				alignItems: 'center',
				gap: '14px',
				p: '12px 4px',
				border: 0,
				bgcolor: 'transparent',
				textAlign: 'left',
				fontFamily: 'inherit',
				cursor: 'pointer',
				borderRadius: '12px',
				'&:hover': { bgcolor: DESK.primaryTint },
			}}
		>
			<Box
				component="span"
				sx={{
					width: 52,
					height: 52,
					flexShrink: 0,
					borderRadius: '14px',
					bgcolor: tileBg,
					color: tileInk,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
				}}
			>
				<DeskIcon d={icon} size={22} />
			</Box>
			<Box sx={{ flexGrow: 1, minWidth: 0 }}>
				<Box sx={{ fontSize: 17, fontWeight: 800, color: DESK.ink }}>{title}</Box>
				<Box
					sx={{
						fontSize: 14,
						fontWeight: subDanger ? 800 : 400,
						color: subDanger ? DESK.danger : DESK.muted,
					}}
				>
					{sub}
				</Box>
			</Box>
			{count !== null ? (
				<Box
					component="span"
					sx={{
						minWidth: 40,
						height: 40,
						px: '10px',
						borderRadius: '9999px',
						bgcolor: countBg,
						color: '#FFFFFF',
						fontSize: 16,
						fontWeight: 800,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
					}}
				>
					{count}
				</Box>
			) : null}
			<Box component="span" sx={{ color: DESK.faint, display: 'flex' }}>
				<DeskIcon d={DESK_ICONS.chevronRight} size={18} strokeWidth={2.2} />
			</Box>
		</Box>
	)
}

export default function NeedsActionCard({
	requests,
	requestsLoaded,
	requestsFailed,
	questionsTotal,
	onRequests,
	onQuestions,
}: Props) {
	const urgent = requests.filter(isUrgentRequest).length
	const reply = soonestReplyMinutes(requests)

	let requestsSub = 'Review new booking requests'
	if (!requestsLoaded) requestsSub = 'Checking for new requests…'
	else if (requestsFailed) requestsSub = 'Could not check. Open to retry'
	else if (requests.length === 0) requestsSub = 'No requests waiting'
	else {
		const parts = [
			urgent > 0 ? `${urgent} marked urgent` : null,
			reply !== null ? `reply in ${formatMinutes(reply)}` : null,
		]
		requestsSub = parts.filter(Boolean).join(' · ') || 'Review new booking requests'
	}

	return (
		<Box component="section" sx={{ ...cardSx, p: { xs: '16px', md: '22px 24px' } }}>
			<Box
				component="h2"
				sx={{ m: '0 0 8px', fontSize: 22, lineHeight: '30px', fontWeight: 800, color: DESK.ink }}
			>
				Needs your action
			</Box>
			{!requestsLoaded ? (
				[0, 1].map((i) => <AppSkeleton key={i} height={64} sx={{ mt: '10px', borderRadius: '14px' }} />)
			) : (
				<>
					<ActionRow
						title="Appointment requests"
						sub={requestsSub}
						subDanger={urgent > 0 && requests.length > 0}
						count={requestsLoaded && !requestsFailed ? requests.length : null}
						countBg="#C2410C"
						tileBg={DESK.warningSoft}
						tileInk={DESK.warning}
						icon={DESK_ICONS.calendar}
						onClick={onRequests}
					/>
					<ActionRow
						title="Patient questions"
						sub={questionsTotal === 0 ? 'No open questions' : 'Free public Q&A'}
						count={questionsTotal}
						countBg={DESK.ink}
						tileBg={DESK.primarySoft}
						tileInk={DESK.primary}
						icon="M4 5h16v11H9l-5 4zM8 9h8M8 12h5"
						onClick={onQuestions}
					/>
				</>
			)}
		</Box>
	)
}

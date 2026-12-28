// src/features/admin/moderation/QuestionsPage.tsx
//
// "Ask a doctor": patients' questions wait here until the content team lists them in the app or hides them with a reason.
import { Box, Skeleton, Tooltip } from '@mui/material'
import { useEffect, useState, type MouseEvent } from 'react'
import { toast } from 'react-toastify'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import ReasonDialog from '../../../components/common/Modal/ReasonDialog'
import SearchField from '../../../components/common/SearchField/SearchField'
import StatTile from '../../../components/common/StatTile/StatTile'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import { PageFooter } from '../../../components/common/Table/DataTable'
import { DESK } from '../../../styles/deskTokens'
import { useAdminList, type AdminListQuery } from '../shared/useAdminList'
import { BUTTON, CARD } from '../verification/consoleStyles'
import { getQuestionStats, listQuestions, setQuestionStatus } from './moderationService'
import { askedLine, HIDE_REASONS, QUESTION_STATUS } from './questionFormat'
import QuestionDrawer from './QuestionDrawer'
import type { HideReason, Question, QuestionStats } from './types'

const TABS = [
	{ value: 'pending', label: 'Pending approval' },
	{ value: 'approved', label: 'Listed in app' },
	{ value: 'hidden', label: 'Hidden' },
]

const CHECK = 'M5 12l5 5L20 7'
const EYE_OFF =
	'M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 9 7 9 7a15 15 0 0 1-2.4 3.4M6.6 6.6A14 14 0 0 0 3 12s3 7 9 7a9 9 0 0 0 4-.9M9.9 9.9a3 3 0 0 0 4.2 4.2'

const fetchPage = ({ page, pageSize, q, filters }: AdminListQuery) =>
	listQuestions({ page, page_size: pageSize, search: q, status: filters.status ?? 'pending' })

export default function QuestionsPage() {
	const list = useAdminList<Question>(fetchPage)
	const [stats, setStats] = useState<QuestionStats | null>(null)
	const [openId, setOpenId] = useState<string | null>(null)
	const [hiding, setHiding] = useState<Question | null>(null)
	const [busy, setBusy] = useState(false)
	const [version, setVersion] = useState(0)
	const tab = list.filter('status') || 'pending'

	useEffect(() => {
		let stale = false
		const load = async () => {
			try {
				const result = await getQuestionStats()
				if (!stale) setStats(result)
			} catch {
				// the request layer has already said why; the list still works
			}
		}
		load()
		return () => {
			stale = true
		}
	}, [version])

	const decide = async (question: Question, status: 'approved' | 'hidden', reason?: HideReason) => {
		setBusy(true)
		try {
			await setQuestionStatus(question.id, status, reason)
			toast.success(status === 'approved' ? 'Listed in the app' : 'Question hidden; the patient has been told')
			setHiding(null)
			list.reload()
			setVersion((v) => v + 1)
		} catch {
			// the request layer has already said why
		} finally {
			setBusy(false)
		}
	}

	const round = (label: string, icon: string, colour: string, bg: string, onClick: () => void) => (
		<Tooltip title={label}>
			<Box
				component="button"
				type="button"
				aria-label={label}
				disabled={busy}
				onClick={(event: MouseEvent) => {
					event.stopPropagation()
					onClick()
				}}
				sx={{ ...BUTTON, width: 34, height: 34, color: colour, bgcolor: bg }}
			>
				<DeskIcon d={icon} size={16} />
			</Box>
		</Tooltip>
	)

	const tile = (label: string, status: string, value: number | undefined, note: string) => (
		<StatTile
			label={label}
			value={value ?? '—'}
			note={note}
			selected={tab === status}
			onClick={() => list.setFilter('status', status)}
		/>
	)

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', color: DESK.ink }}>
			<Box>
				<Box component="h1" sx={{ m: 0, fontSize: 26, fontWeight: 800 }}>
					Ask a doctor
				</Box>
				<Box sx={{ fontSize: 14, color: DESK.muted }}>
					Approve patients’ questions before they’re listed in the app, or hide them with a reason.
				</Box>
			</Box>

			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
				{tile('Pending approval', 'pending', stats?.pending, 'Waiting for a decision')}
				{tile('Listed in app', 'approved', stats?.approved, 'Approved and visible to patients')}
				{tile('Hidden', 'hidden', stats?.hidden, 'Not shown to anyone')}
			</Box>

			<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
				<Box role="group" aria-label="Show" sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
					{TABS.map((option) => {
						const on = tab === option.value
						return (
							<Box
								key={option.value}
								component="button"
								type="button"
								aria-pressed={on}
								onClick={() => list.setFilter('status', option.value)}
								sx={{
									...BUTTON,
									height: 36,
									px: '14px',
									borderRadius: '999px',
									fontSize: 13,
									fontWeight: 700,
									...(on
										? { bgcolor: DESK.primarySoft, borderColor: DESK.primary, color: DESK.primary }
										: {}),
								}}
							>
								{option.label}
							</Box>
						)
					})}
				</Box>
				<Box sx={{ flexGrow: 1 }} />
				<SearchField value={list.q} onChange={list.setSearch} placeholder="Question or topic" width={260} />
			</Box>

			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }} aria-busy={list.loading}>
				{list.loading && [0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={120} />)}
				{!list.loading && (list.error || list.rows.length === 0) && (
					<Box
						role={list.error ? 'alert' : undefined}
						sx={{ ...CARD, p: '40px 16px', textAlign: 'center', fontSize: 14, color: DESK.muted }}
					>
						{list.error ?? 'No questions here.'}
					</Box>
				)}
				{!list.loading &&
					list.rows.map((q) => (
						<Box
							key={q.id}
							component="article"
							onClick={() => setOpenId(q.id)}
							sx={{
								...CARD,
								p: '16px 18px',
								cursor: 'pointer',
								'&:hover': { borderColor: DESK.primary },
							}}
						>
							<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
								<StatusPill label={q.tag} bg={DESK.primarySoft} fg={DESK.primary} size="md" />
								<Box sx={{ fontSize: 12, color: DESK.muted }}>{askedLine(q)}</Box>
								<Box sx={{ flexGrow: 1 }} />
								<StatusPill {...QUESTION_STATUS[q.status]} size="md" />
								{q.status !== 'approved' &&
									round(
										'List in the app',
										CHECK,
										DESK.success,
										DESK.successSoft,
										() => void decide(q, 'approved')
									)}
								{q.status !== 'hidden' &&
									round('Hide', EYE_OFF, DESK.ink, DESK.raised, () => setHiding(q))}
							</Box>
							<Box
								component="button"
								type="button"
								onClick={() => setOpenId(q.id)}
								sx={{
									border: 0,
									p: 0,
									mt: '8px',
									bgcolor: 'transparent',
									font: 'inherit',
									fontSize: 15,
									fontWeight: 800,
									color: DESK.ink,
									textAlign: 'left',
									cursor: 'pointer',
								}}
							>
								{q.question}
							</Box>
							<Box sx={{ fontSize: 14, color: DESK.inkSoft }}>{q.short_description}</Box>
							{(q.hidden_reason || !!q.answers_count) && (
								<Box sx={{ mt: '8px', fontSize: 12, color: DESK.muted }}>
									{[
										q.hidden_reason && `Hidden: ${HIDE_REASONS[q.hidden_reason]}`,
										!!q.answers_count &&
											`${q.answers_count} ${q.answers_count === 1 ? 'answer' : 'answers'}`,
									]
										.filter(Boolean)
										.join(' · ')}
								</Box>
							)}
						</Box>
					))}
			</Box>

			{!list.error && list.total > 0 && (
				<Box sx={CARD}>
					<PageFooter
						page={list.page}
						pageSize={list.pageSize}
						total={list.total}
						onPageChange={list.setPage}
						onPageSizeChange={list.setPageSize}
					/>
				</Box>
			)}

			<QuestionDrawer id={openId} onClose={() => setOpenId(null)} />
			<ReasonDialog
				open={!!hiding}
				title="Hide this question?"
				sub={hiding?.question}
				reasons={Object.values(HIDE_REASONS)}
				reasonRequired
				help="The patient is told their question was not listed, and why."
				okLabel="Hide question"
				danger
				busy={busy}
				onClose={() => setHiding(null)}
				onConfirm={(label) => {
					const reason = (Object.keys(HIDE_REASONS) as HideReason[]).find(
						(key) => HIDE_REASONS[key] === label
					)
					if (hiding && reason) void decide(hiding, 'hidden', reason)
				}}
			/>
		</Box>
	)
}

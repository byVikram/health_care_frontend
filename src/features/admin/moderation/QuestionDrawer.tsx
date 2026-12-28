// src/features/admin/moderation/QuestionDrawer.tsx
//
// One health question in full, with the doctors' answers and the replies, each of which can be listed or hidden.
import { Box } from '@mui/material'
import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import { DESK } from '../../../styles/deskTokens'
import DetailDrawer from '../shared/DetailDrawer'
import { minutesAgoText } from '../shared/people/peopleFormat'
import { BUTTON, CAPS } from '../verification/consoleStyles'
import { getQuestion, setAnswerStatus, setReplyStatus } from './moderationService'
import { askedLine, QUESTION_STATUS } from './questionFormat'
import type { QuestionDetail, QuestionStatus } from './types'

interface EntryProps {
	who: string
	ago: number | null
	text: string
	status: QuestionStatus
	busy: boolean
	onSet: (status: QuestionStatus) => void
}

function Entry({ who, ago, text, status, busy, onSet }: EntryProps) {
	const shown = status === 'approved'
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
				<Box sx={{ fontSize: 14, fontWeight: 800 }}>{who}</Box>
				<Box sx={{ fontSize: 12, color: DESK.muted }}>{minutesAgoText(ago, '')}</Box>
				<Box sx={{ flexGrow: 1 }} />
				{!shown && <StatusPill {...QUESTION_STATUS[status]} />}
				<Box
					component="button"
					type="button"
					disabled={busy}
					onClick={() => onSet(shown ? 'hidden' : 'approved')}
					sx={{ ...BUTTON, height: 30, px: '10px', fontSize: 12, fontWeight: 700 }}
				>
					{shown ? 'Hide' : 'Show'}
				</Box>
			</Box>
			<Box sx={{ fontSize: 14, whiteSpace: 'pre-wrap', color: shown ? DESK.ink : DESK.faint }}>{text}</Box>
		</Box>
	)
}

export default function QuestionDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
	const [question, setQuestion] = useState<QuestionDetail | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [busy, setBusy] = useState(false)
	const [version, setVersion] = useState(0)

	useEffect(() => {
		if (!id) return
		let stale = false
		const load = async () => {
			setError(null)
			try {
				const result = await getQuestion(id)
				if (!stale) setQuestion(result)
			} catch (err: unknown) {
				if (!stale) setError(err instanceof Error ? err.message : 'Could not load the question')
			}
		}
		load()
		return () => {
			stale = true
		}
	}, [id, version])

	const shown = question?.id === id ? question : null

	const change = async (send: () => Promise<{ message?: string }>) => {
		setBusy(true)
		try {
			const res = await send()
			toast.success(res.message)
			setVersion((v) => v + 1)
		} catch {
			// the request layer has already said why
		} finally {
			setBusy(false)
		}
	}

	return (
		<DetailDrawer
			open={!!id}
			onClose={onClose}
			eyebrow={shown ? `HEALTH QUESTION · ${shown.tag.toUpperCase()}` : 'HEALTH QUESTION'}
			title={shown?.question ?? ''}
			meta={shown && <StatusPill {...QUESTION_STATUS[shown.status]} size="md" />}
			loading={!shown && !error}
			error={error}
		>
			{shown && (
				<>
					<Box>
						<Box sx={{ fontSize: 12, color: DESK.muted }}>{askedLine(shown)}</Box>
						<Box sx={{ fontSize: 14, mt: '6px', whiteSpace: 'pre-wrap' }}>{shown.full_description}</Box>
						{shown.history && (
							<Box sx={{ fontSize: 13, mt: '8px', color: DESK.muted }}>History: {shown.history}</Box>
						)}
					</Box>
					<Box sx={CAPS}>ANSWERS</Box>
					{shown.answers.length === 0 && (
						<Box sx={{ fontSize: 14, color: DESK.faint }}>No doctor has answered yet.</Box>
					)}
					{shown.answers.map((answer) => (
						<Box key={answer.id} sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
							<Entry
								who={answer.doctor_name}
								ago={answer.minutes_ago}
								text={answer.answer}
								status={answer.status}
								busy={busy}
								onSet={(status) => void change(() => setAnswerStatus(answer.id, status))}
							/>
							{answer.replies.length > 0 && (
								<Box
									sx={{
										display: 'flex',
										flexDirection: 'column',
										gap: '12px',
										pl: '14px',
										borderLeft: `2px solid ${DESK.line}`,
									}}
								>
									{answer.replies.map((reply) => (
										<Entry
											key={reply.id}
											who={reply.user_name}
											ago={reply.minutes_ago}
											text={reply.content}
											status={reply.status}
											busy={busy}
											onSet={(status) => void change(() => setReplyStatus(reply.id, status))}
										/>
									))}
								</Box>
							)}
						</Box>
					))}
				</>
			)}
		</DetailDrawer>
	)
}

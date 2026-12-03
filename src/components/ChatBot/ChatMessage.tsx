// src/components/ChatBot/ChatMessage.tsx
//
// One turn of the Care AI chat (mobile design). The user's message is a teal bubble (square bottom-right corner). Care AI's
// turn is the "Care AI" label, then the blocks the reply has: text bubble, urgent card, lists, doctors, caution, buttons,
// quick-reply chips and the answer footer ("Why this answer?", thumbs, share).
import React, { useState } from 'react'
import { Box, Button, ButtonBase, IconButton, Typography } from '@mui/material'
import { marked } from 'marked'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import type { ChatResponse, DoctorSuggestion, SourceReference } from '../../types/chatbot'
import { ROUTES } from '../../constants/routes'
import { sanitizeHtml } from '../../utils/sanitize'
import { DESK } from '../../styles/deskTokens'
import CareAiAvatar from './CareAiAvatar'
import { CARE_AI, CARE_AI_ICONS, INK, PRIMARY, type StarterId } from './chatTheme'
import PathIcon from './PathIcon'

export interface Message {
	id: string
	sender: 'user' | 'bot'
	text: string
	timestamp: Date
	sources?: SourceReference[]
	structured_payload?: ChatResponse
	is_helpful?: boolean
	feedback_comments?: string
	/** A scripted Care AI prompt (the welcome starters): quick-reply chips, answered by the backend like typed text. */
	chips?: string[]
	chipKind?: StarterId
	/** The chip already chosen on this turn; the others lock. */
	picked?: string
}

interface ChatMessageProps {
	message: Message
	onFeedbackSubmit?: (messageId: string, isHelpful: boolean, comments?: string) => void
	onChip?: (message: Message, chip: string) => void
}

const cardSx = {
	borderRadius: '14px',
	bgcolor: '#fff',
	border: `1px solid ${CARE_AI.cardBorder}`,
	overflow: 'hidden',
} as const

const bubbleSx = {
	alignSelf: 'flex-start',
	py: 1.25,
	px: 1.75,
	borderRadius: '6px 18px 18px 18px',
	border: `1px solid ${CARE_AI.cardBorder}`,
	bgcolor: '#fff',
	boxShadow: '0 2px 8px rgba(18, 55, 62, 0.06)',
	fontSize: 15,
	lineHeight: '23px',
	color: INK,
	wordBreak: 'break-word',
	'& p': { m: 0, mb: 1.25 },
	'& p:last-child': { mb: 0 },
	'& ul, & ol': { pl: 2.5, mt: 0.5, mb: 1.25 },
	'& li': { mb: 0.5 },
	'& h1, & h2, & h3, & h4': { fontSize: 15, fontWeight: 800, m: '12px 0 4px' },
	'& code': { fontFamily: 'monospace', bgcolor: CARE_AI.softSurface, px: 0.5, borderRadius: '4px', fontSize: '0.9em' },
} as const

function BulletsCard({ title, bullets }: { title: string; bullets: string[] }) {
	return (
		<Box sx={{ ...cardSx, py: 1.5, px: 1.75, display: 'flex', flexDirection: 'column', gap: 1 }}>
			<Typography sx={{ fontSize: 14, lineHeight: '20px', fontWeight: 800, color: INK }}>{title}</Typography>
			{bullets.map((bullet) => (
				<Box key={bullet} sx={{ display: 'flex', gap: 1.25 }}>
					<Box sx={{ flexShrink: 0, mt: '7px', width: 6, height: 6, borderRadius: '50%', bgcolor: PRIMARY }} />
					<Typography sx={{ flex: 1, fontSize: 14, lineHeight: '20px', color: CARE_AI.bullet }}>{bullet}</Typography>
				</Box>
			))}
		</Box>
	)
}

function UrgentCard() {
	return (
		<Box
			role="alert"
			sx={{ ...cardSx, border: `1px solid ${CARE_AI.urgentBorder}`, bgcolor: DESK.dangerSoft, p: 1.75, display: 'flex', gap: 1.25 }}
		>
			<Box sx={{ color: DESK.danger, mt: '1px' }}>
				<PathIcon d={CARE_AI_ICONS.warning} size={20} color={DESK.danger} />
			</Box>
			<Box>
				<Typography sx={{ fontSize: 15, lineHeight: '20px', fontWeight: 800, color: DESK.danger }}>
					This needs urgent care
				</Typography>
				<Typography sx={{ mt: 0.5, fontSize: 13, lineHeight: '19px', color: CARE_AI.urgentBody }}>
					Call an ambulance or go to the nearest emergency room now. Don’t drive yourself, and don’t wait for symptoms
					to settle.
				</Typography>
			</Box>
		</Box>
	)
}

function NoteCallout({ text }: { text: string }) {
	return (
		<Box
			role="alert"
			sx={{ py: 1.25, px: 1.5, borderRadius: '12px', display: 'flex', gap: 1, bgcolor: '#FBEFD5' }}
		>
			<Box sx={{ mt: '1px' }}>
				<PathIcon d={CARE_AI_ICONS.info} size={16} strokeWidth={2.2} color={DESK.warning} />
			</Box>
			<Typography sx={{ flex: 1, fontSize: 13, lineHeight: '19px', color: CARE_AI.noteText }}>{text}</Typography>
		</Box>
	)
}

const initials = (name: string) => name.replace(/^Dr\.?\s*/i, '').trim().slice(0, 2).toUpperCase()

function DoctorRows({ doctors, onOpen }: { doctors: DoctorSuggestion[]; onOpen: (id: string) => void }) {
	return (
		<Box sx={cardSx}>
			{doctors.map((doc, index) => {
				const speciality = doc.speciality?.[0]
				const years = doc.experience_years ? `${doc.experience_years} yrs` : ''
				const meta = [speciality, years].filter(Boolean).join(' · ')
				const place = doc.hospital_name || doc.location || ''
				const detail = [doc.fees ? `₹${doc.fees}` : '', place].filter(Boolean).join(' · ')
				const slot = doc.earliest_slot?.trim()
				return (
					<ButtonBase
						key={doc.id ?? `${doc.name}-${index}`}
						disabled={!doc.id}
						onClick={() => doc.id && onOpen(doc.id)}
						aria-label={`${doc.name}. ${meta}`}
						sx={{
							width: '100%',
							py: 1.5,
							px: 1.75,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'flex-start',
							gap: 1.5,
							textAlign: 'left',
							borderBottom: index < doctors.length - 1 ? `1px solid ${CARE_AI.rowDivider}` : 0,
							'&:hover': { bgcolor: CARE_AI.softSurface },
						}}
					>
						<Box
							sx={{
								width: 44,
								height: 44,
								borderRadius: '50%',
								flexShrink: 0,
								bgcolor: DESK.primarySoft,
								color: PRIMARY,
								fontSize: 14,
								fontWeight: 800,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
							}}
						>
							{initials(doc.name)}
						</Box>
						<Box sx={{ flex: 1, minWidth: 0 }}>
							<Typography noWrap sx={{ fontSize: 15, lineHeight: '20px', fontWeight: 800, color: INK }}>
								{doc.name}
							</Typography>
							{meta && (
								<Typography noWrap sx={{ fontSize: 12, lineHeight: '16px', color: CARE_AI.body }}>
									{meta}
								</Typography>
							)}
							{detail && (
								<Typography noWrap sx={{ fontSize: 12, lineHeight: '16px', color: CARE_AI.body }}>
									{detail}
								</Typography>
							)}
							{slot && (
								<Typography sx={{ fontSize: 12, lineHeight: '16px', fontWeight: 700, color: PRIMARY }}>
									{/no slots/i.test(slot) ? slot : `Next slot: ${slot}`}
								</Typography>
							)}
						</Box>
					</ButtonBase>
				)
			})}
		</Box>
	)
}

function sourceLine(sources: SourceReference[], confidence?: string) {
	if (confidence) return `${confidence} confidence`
	if (sources.length) return `Based on ${sources.length} ${sources.length === 1 ? 'source' : 'sources'}`
	return 'General guidance · not a diagnosis'
}

function AnswerFooter({
	message,
	onFeedbackSubmit,
}: {
	message: Message
	onFeedbackSubmit?: ChatMessageProps['onFeedbackSubmit']
}) {
	const [whyOpen, setWhyOpen] = useState(false)
	const [feedbackGiven, setFeedbackGiven] = useState<boolean | null>(message.is_helpful ?? null)
	const [showCommentInput, setShowCommentInput] = useState(false)
	const [comments, setComments] = useState('')
	const sources = message.sources ?? []
	const source = sourceLine(sources, message.structured_payload?.confidence_category)
	const reasons = sources.map((s) => s.title).filter(Boolean)

	const handleFeedback = (isHelpful: boolean) => {
		setFeedbackGiven(isHelpful)
		if (isHelpful) onFeedbackSubmit?.(message.id, true)
		else setShowCommentInput(true)
	}

	const handleCommentSubmit = () => {
		onFeedbackSubmit?.(message.id, false, comments)
		setShowCommentInput(false)
	}

	const handleShare = async () => {
		try {
			await navigator.clipboard.writeText(message.text)
			toast.success('Answer copied')
		} catch {
			toast.error('Could not copy the answer')
		}
	}

	const thumbSx = (active: boolean, activeBg: string) => ({
		width: 34,
		height: 34,
		bgcolor: active ? activeBg : 'transparent',
		color: CARE_AI.caption,
	})

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
				<ButtonBase
					onClick={() => setWhyOpen((open) => !open)}
					aria-expanded={whyOpen}
					sx={{ flex: 1, minWidth: 0, height: 34, justifyContent: 'flex-start', gap: 0.5, borderRadius: '8px' }}
				>
					<Typography noWrap sx={{ fontSize: 12, lineHeight: '16px', fontWeight: 700, color: DESK.muted }}>
						Why this answer?
					</Typography>
					<Box sx={{ display: 'flex', transform: whyOpen ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }}>
						<PathIcon d={CARE_AI_ICONS.chevronDown} size={14} strokeWidth={2.4} color={DESK.muted} />
					</Box>
				</ButtonBase>
				<IconButton
					aria-label="Helpful"
					disabled={feedbackGiven !== null}
					onClick={() => handleFeedback(true)}
					sx={{ ...thumbSx(feedbackGiven === true, DESK.primarySoft), '&.Mui-disabled': { color: feedbackGiven === true ? PRIMARY : CARE_AI.caption } }}
				>
					<PathIcon d={CARE_AI_ICONS.thumbUp} size={16} color={feedbackGiven === true ? PRIMARY : CARE_AI.caption} />
				</IconButton>
				<IconButton
					aria-label="Not helpful"
					disabled={feedbackGiven !== null}
					onClick={() => handleFeedback(false)}
					sx={{ ...thumbSx(feedbackGiven === false, DESK.dangerSoft), '&.Mui-disabled': { color: feedbackGiven === false ? DESK.danger : CARE_AI.caption } }}
				>
					<PathIcon d={CARE_AI_ICONS.thumbDown} size={16} color={feedbackGiven === false ? DESK.danger : CARE_AI.caption} />
				</IconButton>
				<IconButton aria-label="Copy answer" onClick={handleShare} sx={thumbSx(false, 'transparent')}>
					<PathIcon d={CARE_AI_ICONS.share} size={16} color={CARE_AI.caption} />
				</IconButton>
			</Box>

			{whyOpen && (
				<Box sx={{ py: 1.25, px: 1.5, borderRadius: '12px', bgcolor: CARE_AI.softSurface, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
					<Typography sx={{ fontSize: 12, lineHeight: '16px', fontWeight: 800, color: INK }}>{source}</Typography>
					{sources.map((src, i) => (
						<Box key={`${src.chunk_id ?? i}`} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
							<PathIcon d={CARE_AI_ICONS.file} size={14} color={PRIMARY} />
							{src.url ? (
								<Box
									component="a"
									href={src.url}
									target="_blank"
									rel="noopener noreferrer"
									sx={{ fontSize: 12, lineHeight: '17px', color: CARE_AI.body }}
								>
									{reasons[i]}
								</Box>
							) : (
								<Typography sx={{ fontSize: 12, lineHeight: '17px', color: CARE_AI.body }}>{reasons[i]}</Typography>
							)}
						</Box>
					))}
					<Typography sx={{ fontSize: 11, lineHeight: '15px', color: DESK.muted }}>
						Care AI doesn’t diagnose or change prescriptions.
					</Typography>
				</Box>
			)}

			{showCommentInput && (
				<Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
					<Box
						component="input"
						value={comments}
						onChange={(e: React.ChangeEvent<HTMLInputElement>) => setComments(e.target.value)}
						placeholder="What could be better?"
						aria-label="Feedback comments"
						sx={{
							flex: 1,
							height: 36,
							px: 1.5,
							fontSize: 13,
							fontFamily: 'inherit',
							color: INK,
							borderRadius: '12px',
							border: `1px solid ${CARE_AI.composerBorder}`,
							outline: 0,
							'&:focus': { borderColor: PRIMARY },
						}}
					/>
					<Button
						onClick={handleCommentSubmit}
						variant="contained"
						disableElevation
						sx={{ height: 36, borderRadius: '12px', textTransform: 'none', fontWeight: 800 }}
					>
						Send
					</Button>
				</Box>
			)}
		</Box>
	)
}

export default function ChatMessage({ message, onFeedbackSubmit, onChip }: ChatMessageProps) {
	const navigate = useNavigate()

	if (message.sender === 'user') {
		return (
			<Box
				sx={{
					alignSelf: 'flex-end',
					maxWidth: '78%',
					py: 1.25,
					px: 1.75,
					borderRadius: '18px 18px 6px 18px',
					bgcolor: PRIMARY,
					color: '#fff',
					fontSize: 15,
					lineHeight: '21px',
					whiteSpace: 'pre-line',
					wordBreak: 'break-word',
				}}
			>
				{message.text}
			</Box>
		)
	}

	const payload = message.structured_payload
	const severity = (payload?.severity ?? '').toLowerCase()
	const emergency = severity === 'emergency'
	const urgent = emergency || severity === 'urgent'
	const doctors = (payload?.nearby_doctors ?? []).slice(0, 3)
	const speciality = payload?.recommended_speciality?.trim() || undefined
	const conditions = payload?.possible_conditions?.filter(Boolean) ?? []
	const remedies = payload?.home_remedies?.filter(Boolean) ?? []
	const showChips = !!message.chips?.length

	const openDoctor = (id: string) => navigate(ROUTES.DOCTORS.DETAIL.replace(':id', id))
	const seeDoctors = () =>
		navigate(speciality ? `${ROUTES.DOCTORS.SEARCH}?search=${encodeURIComponent(speciality)}` : ROUTES.DOCTORS.SEARCH)

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
				<CareAiAvatar size={22} ring={2} iconSize={12} />
				<Typography sx={{ fontSize: 12, lineHeight: '16px', fontWeight: 800, color: PRIMARY }}>Care AI</Typography>
			</Box>
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, pl: '30px', minWidth: 0 }}>
				{message.text && (
					<Box
						sx={bubbleSx}
						dangerouslySetInnerHTML={{ __html: sanitizeHtml(marked.parse(message.text) as string) }}
					/>
				)}
				{emergency && <UrgentCard />}
				{conditions.length > 0 && <BulletsCard title="What it could be" bullets={conditions} />}
				{remedies.length > 0 && <BulletsCard title="What you can do at home" bullets={remedies} />}
				{doctors.length > 0 && <DoctorRows doctors={doctors} onOpen={openDoctor} />}
				{urgent && !emergency && <NoteCallout text="Please see a doctor today. If it gets worse, don’t wait." />}
				{(doctors.length > 0 && speciality) || payload?.doctor_needed || urgent ? (
					<Box>
						<Button
							onClick={seeDoctors}
							variant={doctors.length > 0 && speciality ? 'outlined' : 'contained'}
							disableElevation
							sx={{
								height: 40,
								px: 3,
								borderRadius: '10px',
								textTransform: 'none',
								fontSize: 14,
								lineHeight: '20px',
								fontWeight: 700,
								...(doctors.length > 0 && speciality
									? { border: `1px solid ${CARE_AI.chipBorder}`, color: PRIMARY, bgcolor: '#fff', '&:hover': { border: `1px solid ${CARE_AI.chipBorder}`, bgcolor: CARE_AI.softSurface } }
									: {}),
							}}
						>
							{speciality ? `See all ${speciality} doctors` : 'Talk to a doctor'}
						</Button>
					</Box>
				) : null}
				{showChips && (
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }} role="group" aria-label="Quick replies">
						{message.chips!.map((chip) => {
							const picked = message.picked === chip
							const locked = !!message.picked && !picked
							return (
								<ButtonBase
									key={chip}
									disabled={!!message.picked}
									onClick={() => onChip?.(message, chip)}
									sx={{
										minHeight: 38,
										py: 0.75,
										px: 1.75,
										borderRadius: '19px',
										fontSize: 14,
										lineHeight: '20px',
										fontWeight: 700,
										textAlign: 'left',
										border: `1.5px solid ${picked ? PRIMARY : CARE_AI.chipBorder}`,
										bgcolor: picked ? PRIMARY : '#fff',
										color: picked ? '#fff' : PRIMARY,
										opacity: locked ? 0.45 : 1,
										'&:hover': { bgcolor: picked ? PRIMARY : DESK.primarySoft },
										'&.Mui-disabled': { pointerEvents: 'none' },
									}}
								>
									{chip}
								</ButtonBase>
							)
						})}
					</Box>
				)}
				{payload && <AnswerFooter message={message} onFeedbackSubmit={onFeedbackSubmit} />}
			</Box>
		</Box>
	)
}

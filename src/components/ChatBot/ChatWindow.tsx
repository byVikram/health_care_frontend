// src/components/ChatBot/ChatWindow.tsx
//
// The Care AI panel (mobile design): header, the conversation (welcome starters -> turns), the composer, and the
// "Recent chats" sheet that slides over the conversation.
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Box, Button, ButtonBase, Typography } from '@mui/material'
import { useAuth } from '../../hooks/useAuth'
import type { ChatSessionResponse } from '../../types/chatbot'
import { DESK } from '../../styles/deskTokens'
import ChatHeader from './ChatHeader'
import ChatInput from './ChatInput'
import ChatMessage, { type Message } from './ChatMessage'
import TypingIndicator from './TypingIndicator'
import { GreetingStrip, WelcomePanel } from './WelcomePanel'
import { CARE_AI, CARE_AI_ICONS, INK, PRIMARY, type Starter } from './chatTheme'
import PathIcon from './PathIcon'
import VoiceMicButton from '../common/Voice/VoiceMicButton'

interface ChatWindowProps {
	onNewChat: () => void
	onClose: () => void
	messages: Message[]
	onSend: (text: string) => void
	onPickStarter: (starter: Starter) => void
	onChip: (message: Message, chip: string) => void
	open: boolean
	isLoading?: boolean
	onFeedbackSubmit?: (messageId: string, isHelpful: boolean, comments?: string) => void
	sessions?: ChatSessionResponse[]
	activeSessionId?: string | null
	onSelectSession?: (sessionId: string) => void
	onLoadSessions?: () => void
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

function whenLabel(dateStr: string) {
	const date = new Date(dateStr)
	if (Number.isNaN(date.getTime())) return ''
	return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function ChatWindow({
	onNewChat,
	onClose,
	messages,
	onSend,
	onPickStarter,
	onChip,
	open,
	isLoading,
	onFeedbackSubmit,
	sessions = [],
	activeSessionId,
	onSelectSession,
	onLoadSessions,
}: ChatWindowProps) {
	const { user } = useAuth()
	const firstName = user?.name?.trim().split(/\s+/)[0] || 'there'
	const messageEndRef = useRef<HTMLDivElement>(null)
	const [showHistory, setShowHistory] = useState(false)
	const [query, setQuery] = useState('')
	// "This week" is measured from when the sheet was opened (read in the handler, not during render).
	const [openedAt, setOpenedAt] = useState(0)

	useEffect(() => {
		if (open) messageEndRef.current?.scrollIntoView({ behavior: 'smooth' })
	}, [messages, isLoading, open])

	// Close when the user clicks/taps anywhere outside the panel. Clicks inside MUI portals opened from the
	// chat (dialogs, menus, popovers, toasts) render outside the panel's DOM node, so they are ignored.
	const windowRef = useRef<HTMLDivElement>(null)
	const onCloseRef = useRef(onClose)
	useEffect(() => {
		onCloseRef.current = onClose
	}, [onClose])

	useEffect(() => {
		if (!open) return
		const handlePointerDown = (event: PointerEvent) => {
			const target = event.target as Node | null
			if (!target || windowRef.current?.contains(target)) return
			if (target instanceof Element && target.closest('.MuiModal-root, .MuiPopover-root, .MuiPopper-root, .Toastify')) return
			onCloseRef.current()
		}
		document.addEventListener('pointerdown', handlePointerDown)
		return () => document.removeEventListener('pointerdown', handlePointerDown)
	}, [open])

	const groups = useMemo(() => {
		const q = query.trim().toLowerCase()
		const matches = q
			? sessions.filter((s) => `${s.title ?? ''} ${s.memory_summary ?? ''}`.toLowerCase().includes(q))
			: sessions
		const recent = (s: ChatSessionResponse) => openedAt - new Date(s.updated_at || s.created_at).getTime() < WEEK_MS
		return [
			{ group: 'THIS WEEK', items: matches.filter(recent) },
			{ group: 'EARLIER', items: matches.filter((s) => !recent(s)) },
		].filter((g) => g.items.length > 0)
	}, [sessions, query, openedAt])

	if (!open) return null

	const toggleHistory = () => {
		setShowHistory((prev) => {
			if (!prev) {
				setOpenedAt(Date.now())
				onLoadSessions?.()
			}
			return !prev
		})
	}

	const startNewChat = () => {
		setShowHistory(false)
		onNewChat()
	}

	return (
		<Box
			ref={windowRef}
			sx={{
				position: 'fixed',
				bottom: 24,
				right: 24,
				width: 430,
				height: 760,
				maxHeight: 'calc(100vh - 112px)', // 64px navbar + 24px top gap + 24px bottom gap
				bgcolor: '#fff',
				borderRadius: '24px',
				boxShadow: '0 16px 48px rgba(18, 55, 62, 0.22)',
				display: 'flex',
				flexDirection: 'column',
				zIndex: 9999,
				overflow: 'hidden',
				border: `1px solid ${CARE_AI.hairline}`,
				'@media (max-width: 480px)': {
					right: 16,
					bottom: 16,
					width: 'calc(100% - 32px)',
					height: 'calc(100vh - 104px)',
					maxHeight: 'calc(100vh - 104px)',
				},
				animation: 'chat-window-open 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)',
				'@keyframes chat-window-open': {
					from: { transform: 'translateY(24px) scale(0.95)', opacity: 0 },
					to: { transform: 'translateY(0) scale(1)', opacity: 1 },
				},
			}}
		>
			<ChatHeader onNewChat={startNewChat} onClose={onClose} onToggleHistory={toggleHistory} showHistoryButton />

			<Box sx={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', flexDirection: 'column', bgcolor: '#fff' }}>
				<Box
					aria-label="Conversation"
					sx={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2.5, pt: 2, px: 2, pb: 3 }}
				>
					{messages.length === 0 ? (
						<WelcomePanel firstName={firstName} onPickStarter={onPickStarter} />
					) : (
						<>
							<GreetingStrip firstName={firstName} />
							{messages.map((msg) => (
								<ChatMessage key={msg.id} message={msg} onFeedbackSubmit={onFeedbackSubmit} onChip={onChip} />
							))}
						</>
					)}
					{isLoading && <TypingIndicator />}
					<div ref={messageEndRef} />
				</Box>

				{showHistory && (
					<Box
						sx={{
							position: 'absolute',
							inset: 0,
							bgcolor: '#fff',
							zIndex: 10,
							display: 'flex',
							flexDirection: 'column',
							animation: 'history-slide-up 0.25s cubic-bezier(0.25, 0.8, 0.25, 1)',
							'@keyframes history-slide-up': {
								from: { transform: 'translateY(24px)', opacity: 0 },
								to: { transform: 'none', opacity: 1 },
							},
						}}
					>
						<Box sx={{ display: 'flex', justifyContent: 'center', pt: 1 }}>
							<Box sx={{ width: 36, height: 4, borderRadius: 2, bgcolor: CARE_AI.composerBorder }} />
						</Box>
						<Box
							sx={{
								display: 'flex',
								alignItems: 'center',
								gap: 1,
								py: 1.25,
								px: 2,
							}}
						>
							<Typography component="h3" sx={{ flex: 1, fontSize: 17, fontWeight: 800, color: INK }}>
								Recent chats
							</Typography>
							<ButtonBase
								onClick={() => setShowHistory(false)}
								aria-label="Close recent chats"
								sx={{ width: 36, height: 36, borderRadius: '50%', color: INK }}
							>
								<PathIcon d={CARE_AI_ICONS.close} size={20} />
							</ButtonBase>
						</Box>

						{sessions.length === 0 ? (
							<Box
								sx={{
									flex: 1,
									display: 'flex',
									flexDirection: 'column',
									alignItems: 'center',
									justifyContent: 'center',
									gap: 1,
									px: 3,
									textAlign: 'center',
								}}
							>
								<Box
									sx={{
										width: 72,
										height: 72,
										borderRadius: '50%',
										bgcolor: DESK.primarySoft,
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
									}}
								>
									<PathIcon d={CARE_AI_ICONS.chat} size={32} strokeWidth={1.8} color={PRIMARY} />
								</Box>
								<Typography sx={{ mt: 0.75, fontSize: 17, fontWeight: 800, color: INK }}>No chats yet</Typography>
								<Typography sx={{ maxWidth: 260, fontSize: 14, lineHeight: '20px', color: DESK.muted }}>
									Your conversations with Care AI will show up here, so you can pick up where you left off.
								</Typography>
								<Button
									onClick={() => setShowHistory(false)}
									variant="contained"
									disableElevation
									sx={{ mt: 1.25, height: 44, px: 3, borderRadius: '12px', textTransform: 'none', fontWeight: 800 }}
								>
									Start a chat
								</Button>
							</Box>
						) : (
							<Box sx={{ flex: 1, overflowY: 'auto', px: 2, pt: 1.5, pb: 2 }}>
								<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
									<Box
										sx={{
											flex: 1,
											minWidth: 0,
											height: 44,
											pl: 1.75,
											pr: 0.5,
											borderRadius: '22px',
											display: 'flex',
											alignItems: 'center',
											gap: 1,
											bgcolor: '#fff',
											border: `1px solid ${CARE_AI.composerBorder}`,
										}}
									>
										<PathIcon d={CARE_AI_ICONS.search} size={18} color={DESK.muted} />
										<Box
											component="input"
											value={query}
											onChange={(e: React.ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
											placeholder={'Search "medicine"'}
											aria-label="Search chats"
											sx={{
												flex: 1,
												minWidth: 0,
												border: 0,
												outline: 0,
												bgcolor: 'transparent',
												fontSize: 14,
												fontFamily: 'inherit',
												color: INK,
											}}
										/>
										<VoiceMicButton onResult={(heard) => setQuery(heard)} label="Search chats by voice" color={PRIMARY} />
									</Box>
									<ButtonBase
										onClick={startNewChat}
										sx={{
											height: 44,
											px: 1.75,
											borderRadius: '22px',
											gap: 0.75,
											bgcolor: DESK.primarySoft,
											color: PRIMARY,
											fontSize: 14,
											fontWeight: 800,
										}}
									>
										<PathIcon d={CARE_AI_ICONS.plus} size={16} strokeWidth={2.4} />
										New chat
									</ButtonBase>
								</Box>

								{groups.map(({ group, items }) => (
									<Box key={group}>
										<Typography
											sx={{
												mt: 1.5,
												mb: 0.5,
												fontSize: 12,
												lineHeight: '16px',
												fontWeight: 800,
												letterSpacing: '0.06em',
												color: DESK.muted,
											}}
										>
											{group}
										</Typography>
										{items.map((session, index) => {
											const active = session.id === activeSessionId
											return (
												<ButtonBase
													key={session.id}
													onClick={() => {
														onSelectSession?.(session.id)
														setShowHistory(false)
														setQuery('')
													}}
													sx={{
														width: '100%',
														py: 1.25,
														px: 1,
														borderRadius: '10px',
														display: 'block',
														textAlign: 'left',
														borderBottom: index < items.length - 1 ? `1px solid ${CARE_AI.rowDivider}` : 0,
														bgcolor: active ? CARE_AI.softSurface : 'transparent',
														'&:hover': { bgcolor: CARE_AI.softSurface },
													}}
												>
													<Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
														<Typography
															noWrap
															sx={{
																flex: 1,
																minWidth: 0,
																fontSize: 15,
																lineHeight: '20px',
																fontWeight: 700,
																color: active ? PRIMARY : INK,
															}}
														>
															{session.title || 'New Conversation'}
														</Typography>
														<Typography sx={{ fontSize: 12, color: DESK.muted }}>
															{whenLabel(session.updated_at || session.created_at)}
														</Typography>
													</Box>
													{session.memory_summary && (
														<Typography noWrap sx={{ fontSize: 13, lineHeight: '18px', color: DESK.muted }}>
															{session.memory_summary}
														</Typography>
													)}
												</ButtonBase>
											)
										})}
									</Box>
								))}

								<Box sx={{ mt: 1.5, display: 'flex', alignItems: 'center', gap: 0.75 }}>
									<PathIcon d={CARE_AI_ICONS.shield} size={14} color={DESK.muted} />
									<Typography sx={{ fontSize: 12, lineHeight: '17px', color: DESK.muted }}>
										Chats are private to you.
									</Typography>
								</Box>
							</Box>
						)}
					</Box>
				)}
			</Box>

			<ChatInput onSend={onSend} disabled={isLoading} />
		</Box>
	)
}

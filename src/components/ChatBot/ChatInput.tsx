// src/components/ChatBot/ChatInput.tsx
//
// The message box (mobile design): a rounded pill with the text field, a mic and a round send button. While listening
// it swaps for the mint "Listening… speak now" bar with an animated wave. The disclaimer sits underneath.
import React, { useState } from 'react'
import { Box, Button, IconButton, Typography } from '@mui/material'
import { useVoiceInput } from '../../hooks/useVoiceInput'
import { CARE_AI, CARE_AI_ICONS, INK, PRIMARY } from './chatTheme'
import PathIcon from './PathIcon'
import { DESK } from '../../styles/deskTokens'

interface ChatInputProps {
	onSend: (text: string) => void
	disabled?: boolean
}

export default function ChatInput({ onSend, disabled }: ChatInputProps) {
	const [text, setText] = useState('')
	// What is said is added to what is already typed; the user reads it and presses send.
	const voice = useVoiceInput((heard) => setText((prev) => (prev.trim() ? `${prev.trim()} ${heard}` : heard)))
	const canSend = text.trim().length > 0 && !disabled

	const handleSend = () => {
		if (!canSend) return
		onSend(text.trim())
		setText('')
	}

	return (
		<Box sx={{ px: 1.5, pt: 1, pb: 1.5, bgcolor: '#fff', display: 'flex', flexDirection: 'column', gap: 1 }}>
			{voice.listening ? (
				<Box
					sx={{
						height: 56,
						pl: 2.25,
						pr: 0.75,
						borderRadius: '28px',
						display: 'flex',
						alignItems: 'center',
						gap: 1.5,
						bgcolor: DESK.primarySoft,
					}}
				>
					<Box aria-hidden sx={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
						{[0, 1, 2, 3, 4].map((i) => (
							<Box
								key={i}
								sx={{
									width: 3,
									height: 22,
									borderRadius: '2px',
									bgcolor: PRIMARY,
									animation: 'care-ai-wave 0.9s infinite ease-in-out',
									animationDelay: `${i * 0.15}s`,
									'@keyframes care-ai-wave': {
										'0%, 100%': { transform: 'scaleY(0.35)' },
										'50%': { transform: 'scaleY(1)' },
									},
								}}
							/>
						))}
					</Box>
					<Typography aria-live="polite" sx={{ flex: 1, fontSize: 14, fontWeight: 700, color: PRIMARY }}>
						Listening… speak now
					</Typography>
					<Button
						onClick={voice.toggle}
						variant="contained"
						disableElevation
						sx={{ borderRadius: '22px', textTransform: 'none', fontWeight: 800, px: 2.5 }}
					>
						Done
					</Button>
				</Box>
			) : (
				<Box
					sx={{
						minHeight: 56,
						p: 0.75,
						borderRadius: '28px',
						display: 'flex',
						alignItems: 'center',
						gap: 0.5,
						bgcolor: '#fff',
						border: `1.5px solid ${CARE_AI.composerBorder}`,
						boxShadow: '0 4px 14px rgba(18, 55, 62, 0.06)',
						'&:focus-within': { borderColor: PRIMARY },
					}}
				>
					<Box
						component="input"
						value={text}
						disabled={disabled}
						onChange={(e: React.ChangeEvent<HTMLInputElement>) => setText(e.target.value)}
						onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
							if (e.key === 'Enter') {
								e.preventDefault()
								handleSend()
							}
						}}
						placeholder="Ask Care AI anything…"
						aria-label="Message Care AI"
						sx={{
							flex: 1,
							minWidth: 0,
							height: 44,
							px: 1.5,
							border: 0,
							outline: 0,
							bgcolor: 'transparent',
							fontSize: 15,
							fontFamily: 'inherit',
							color: INK,
							'&::placeholder': { color: DESK.muted, opacity: 1 },
						}}
					/>
					<IconButton
						onClick={voice.toggle}
						aria-label="Speak your question"
						sx={{ width: 44, height: 44, color: PRIMARY }}
					>
						<PathIcon d={CARE_AI_ICONS.mic} size={20} />
					</IconButton>
					<IconButton
						onClick={handleSend}
						disabled={!canSend}
						aria-label="Send"
						sx={{
							width: 44,
							height: 44,
							bgcolor: canSend ? PRIMARY : CARE_AI.composerBorder,
							color: '#fff',
							'&:hover': { bgcolor: canSend ? DESK.primaryDark : CARE_AI.composerBorder },
							'&.Mui-disabled': { bgcolor: CARE_AI.composerBorder, color: '#fff' },
						}}
					>
						<PathIcon d={CARE_AI_ICONS.send} size={20} strokeWidth={2.4} />
					</IconButton>
				</Box>
			)}
			<Typography sx={{ textAlign: 'center', fontSize: 11, lineHeight: '15px', color: CARE_AI.caption }}>
				General health information, not a diagnosis. In an emergency, call 108.
			</Typography>
		</Box>
	)
}

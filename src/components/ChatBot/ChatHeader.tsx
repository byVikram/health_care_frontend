// src/components/ChatBot/ChatHeader.tsx
//
// Care AI header (mobile design): the sparkle badge, "Care AI / Your health assistant" with its online dot, then Recent
// chats, New chat and Close.
import { Box, IconButton, Typography } from '@mui/material'
import CareAiAvatar from './CareAiAvatar'
import { CARE_AI, CARE_AI_ICONS, INK } from './chatTheme'
import PathIcon from './PathIcon'
import { DESK } from '../../styles/deskTokens'

interface ChatHeaderProps {
	onNewChat: () => void
	onClose: () => void
	onToggleHistory: () => void
	showHistoryButton: boolean
}

const iconButtonSx = { width: 40, height: 40, color: INK, '&:hover': { bgcolor: CARE_AI.softSurface } }

export default function ChatHeader({ onNewChat, onClose, onToggleHistory, showHistoryButton }: ChatHeaderProps) {
	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'center',
				gap: 1.25,
				py: 1.25,
				pl: 2,
				pr: 1,
				bgcolor: '#fff',
				borderBottom: `1px solid ${CARE_AI.hairline}`,
			}}
		>
			<CareAiAvatar size={36} ring={3} iconSize={18} />
			<Box sx={{ flex: 1, minWidth: 0 }}>
				<Typography component="h2" sx={{ fontSize: 17, lineHeight: '22px', fontWeight: 800, color: INK }}>
					Care AI
				</Typography>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
					<Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: CARE_AI.online }} />
					<Typography sx={{ fontSize: 12, lineHeight: '16px', color: DESK.muted }}>
						Your health assistant
					</Typography>
				</Box>
			</Box>
			{showHistoryButton && (
				<IconButton onClick={onToggleHistory} aria-label="Recent chats" title="Recent chats" sx={iconButtonSx}>
					<PathIcon d={CARE_AI_ICONS.history} size={22} />
				</IconButton>
			)}
			<IconButton onClick={onNewChat} aria-label="New chat" title="New chat" sx={iconButtonSx}>
				<PathIcon d={CARE_AI_ICONS.compose} size={21} />
			</IconButton>
			<IconButton onClick={onClose} aria-label="Close" title="Close" sx={iconButtonSx}>
				<PathIcon d={CARE_AI_ICONS.close} size={21} />
			</IconButton>
		</Box>
	)
}

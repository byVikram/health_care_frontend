// src/components/ChatBot/WelcomePanel.tsx
//
// The first thing in a new chat (mobile design): the hero ("Hi Vikram, how can I help?") and the "OR ASK ABOUT"
// starter list. Once a question has been asked it folds into the one-line GreetingStrip.
import { Box, ButtonBase, Typography } from '@mui/material'
import CareAiAvatar from './CareAiAvatar'
import { CARE_AI, CARE_AI_ICONS, INK, STARTERS, type Starter } from './chatTheme'
import PathIcon from './PathIcon'
import { DESK } from '../../styles/deskTokens'

interface WelcomeProps {
	firstName: string
	onPickStarter: (starter: Starter) => void
}

export function WelcomePanel({ firstName, onPickStarter }: WelcomeProps) {
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, px: 0.5, pt: 0.5 }}>
			<Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1.5, pt: 1 }}>
				<CareAiAvatar size={52} ring={4} iconSize={26} />
				<Box>
					<Typography component="h3" sx={{ fontSize: 22, lineHeight: '28px', fontWeight: 800, letterSpacing: '-0.01em', color: INK }}>
						Hi {firstName}, how can I help?
					</Typography>
					<Typography sx={{ mt: 0.5, fontSize: 15, lineHeight: '22px', color: DESK.muted }}>
						Ask about symptoms, medicines or everyday health. I can also find you the right doctor.
					</Typography>
				</Box>
			</Box>

			<Typography sx={{ fontSize: 12, lineHeight: '16px', fontWeight: 800, letterSpacing: '0.06em', color: DESK.muted }}>
				OR ASK ABOUT
			</Typography>
			<Box sx={{ borderRadius: '14px', overflow: 'hidden', bgcolor: '#fff', border: `1px solid ${CARE_AI.cardBorder}` }}>
				{STARTERS.map((starter, index) => (
					<ButtonBase
						key={starter.id}
						onClick={() => onPickStarter(starter)}
						sx={{
							width: '100%',
							minHeight: 64,
							px: 1.75,
							py: 1.25,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'flex-start',
							gap: 1.5,
							textAlign: 'left',
							borderBottom: index < STARTERS.length - 1 ? `1px solid ${CARE_AI.rowDivider}` : 0,
							'&:hover': { bgcolor: CARE_AI.softSurface },
						}}
					>
						<Box
							sx={{
								width: 40,
								height: 40,
								borderRadius: '12px',
								bgcolor: starter.bg,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								flexShrink: 0,
							}}
						>
							<PathIcon d={starter.icon} size={20} color={starter.ink} />
						</Box>
						<Box sx={{ flex: 1, minWidth: 0 }}>
							<Typography sx={{ fontSize: 15, lineHeight: '20px', fontWeight: 700, color: INK }}>{starter.title}</Typography>
							<Typography sx={{ fontSize: 12, lineHeight: '16px', color: DESK.muted }}>{starter.sub}</Typography>
						</Box>
						<PathIcon d={CARE_AI_ICONS.chevronRight} size={18} color={DESK.fainter} />
					</ButtonBase>
				))}
			</Box>
		</Box>
	)
}

/** After the first question: "Hi Vikram! Ask me anything about your health." */
export function GreetingStrip({ firstName }: { firstName: string }) {
	return (
		<Box sx={{ py: 1.25, px: 1.5, borderRadius: '14px', display: 'flex', alignItems: 'center', gap: 1.25, bgcolor: CARE_AI.softSurface }}>
			<CareAiAvatar size={28} ring={2} iconSize={14} />
			<Typography sx={{ flex: 1, fontSize: 14, lineHeight: '20px', color: CARE_AI.body }}>
				<Box component="span" sx={{ fontWeight: 700, color: INK }}>
					Hi {firstName}!
				</Box>{' '}
				Ask me anything about your health.
			</Typography>
		</Box>
	)
}

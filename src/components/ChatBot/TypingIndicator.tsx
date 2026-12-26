// "Care AI is typing": the small badge and three bouncing teal dots.
import { Box } from '@mui/material'
import CareAiAvatar from './CareAiAvatar'
import { PRIMARY } from './chatTheme'

export default function TypingIndicator() {
	return (
		<Box role="status" aria-label="Care AI is typing" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
			<CareAiAvatar size={22} ring={2} iconSize={12} />
			<Box sx={{ display: 'flex', gap: 0.5, py: 0.75, px: 0.5 }}>
				{[0, 1, 2].map((i) => (
					<Box
						key={i}
						sx={{
							width: 7,
							height: 7,
							borderRadius: '50%',
							bgcolor: PRIMARY,
							animation: 'care-ai-dot 1.1s infinite ease-in-out both',
							animationDelay: `${i * 0.15}s`,
							'@keyframes care-ai-dot': {
								'0%, 60%, 100%': { transform: 'translateY(0)', opacity: 0.25 },
								'30%': { transform: 'translateY(-3px)', opacity: 1 },
							},
						}}
					/>
				))}
			</Box>
		</Box>
	)
}

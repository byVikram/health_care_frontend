// src/components/ChatBot/CareAiAvatar.tsx
//
// The dark round sparkle badge that marks everything Care AI says. `ring` is the width of the soft mint glow around it.
import { Box } from '@mui/material'
import { CARE_AI, CARE_AI_ICONS, INK, MINT } from './chatTheme'
import PathIcon from './PathIcon'

interface Props {
	size: number
	ring: number
	iconSize?: number
}

export default function CareAiAvatar({ size, ring, iconSize = Math.round(size / 2) }: Props) {
	const outer = size + ring * 2
	return (
		<Box
			aria-hidden
			sx={{
				width: outer,
				height: outer,
				borderRadius: '50%',
				bgcolor: CARE_AI.avatarGlow,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				flexShrink: 0,
			}}
		>
			<Box
				sx={{
					width: size,
					height: size,
					borderRadius: '50%',
					bgcolor: INK,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
				}}
			>
				<PathIcon d={CARE_AI_ICONS.sparkle} size={iconSize} strokeWidth={1.9} color={MINT} />
			</Box>
		</Box>
	)
}

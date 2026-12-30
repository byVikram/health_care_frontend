// src/components/common/JoinLink/JoinLink.tsx
//
// The "Join" of a community: a community is a link (a WhatsApp or Telegram group and the like) that opens outside the app.
import { Box } from '@mui/material'
import { DESK } from '../../../styles/deskTokens'

interface JoinLinkProps {
	href: string
	/** The community's name, so that a screen reader hears which one. */
	name: string
	fullWidth?: boolean
	/** Draw only the pill (no link of its own), for use inside a card that is already the link. */
	inert?: boolean
}

export default function JoinLink({ href, name, fullWidth = false, inert = false }: JoinLinkProps) {
	return (
		<Box
			component={inert ? 'span' : 'a'}
			{...(inert
				? { 'aria-hidden': true }
				: {
						href,
						target: '_blank',
						rel: 'noopener noreferrer',
						'aria-label': `Join ${name} (opens in a new tab)`,
					})}
			sx={{
				flexShrink: 0,
				height: 36,
				px: '18px',
				width: fullWidth ? '100%' : undefined,
				boxSizing: 'border-box',
				display: 'inline-flex',
				alignItems: 'center',
				justifyContent: 'center',
				gap: '6px',
				borderRadius: '9999px',
				bgcolor: DESK.primary,
				color: DESK.raised,
				fontSize: 13,
				fontWeight: 800,
				textDecoration: 'none',
				'&:hover': { bgcolor: DESK.primaryDark },
				'&:focus-visible': { outline: `2px solid ${DESK.primary}`, outlineOffset: 2 },
			}}
		>
			Join ↗
		</Box>
	)
}

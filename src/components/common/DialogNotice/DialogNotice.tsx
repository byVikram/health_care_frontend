// src/components/common/DialogNotice/DialogNotice.tsx
//
// The one-line notice strip inside a dialog ("Nothing has been charged.", "The patient is notified right away."): a soft tinted box with a
// small icon. `info` teal, `warning` amber, `danger` red.
import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import DeskIcon from '../Icon/DeskIcon'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'

type NoticeTone = 'info' | 'warning' | 'danger'

const TONES: Record<NoticeTone, { bg: string; ink: string; icon: string }> = {
	info: { bg: DESK.primaryTint, ink: DESK.inkSoft, icon: DESK.primary },
	warning: { bg: DESK.warningSoft, ink: DESK.warning, icon: DESK.warning },
	danger: { bg: DESK.dangerSoft, ink: DESK.danger, icon: DESK.danger },
}

interface DialogNoticeProps {
	tone?: NoticeTone
	children: ReactNode
}

export default function DialogNotice({ tone = 'info', children }: DialogNoticeProps) {
	const t = TONES[tone]
	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'flex-start',
				gap: '10px',
				p: '10px 14px',
				borderRadius: '12px',
				bgcolor: t.bg,
				color: t.ink,
				fontSize: 14,
				lineHeight: '20px',
			}}
		>
			<Box component="span" sx={{ color: t.icon, display: 'inline-flex', mt: '1px' }}>
				<DeskIcon d={tone === 'info' ? DESK_ICONS.info : DESK_ICONS.alert} size={18} strokeWidth={2.2} />
			</Box>
			<Box component="span">{children}</Box>
		</Box>
	)
}

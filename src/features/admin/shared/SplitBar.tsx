// src/features/admin/shared/SplitBar.tsx
//
// One bar split into parts, with its legend: how a day's (or a period's) bookings or orders stand.
import { Box } from '@mui/material'
import { DESK } from '../../../styles/deskTokens'
import { CARD } from '../verification/consoleStyles'
import { RAISED } from './people/RecordParts'

export interface SplitPart {
	label: string
	color: string
	/** Nothing while it loads. */
	value: number | undefined
}

interface SplitBarProps {
	title: string
	caption: string
	parts: SplitPart[]
	/** A smaller block inside another card (the dashboard's "Today"). */
	compact?: boolean
}

export default function SplitBar({ title, caption, parts, compact = false }: SplitBarProps) {
	return (
		<Box
			sx={{
				...CARD,
				...(compact
					? { borderRadius: '12px', height: '100%', boxSizing: 'border-box', p: '12px' }
					: { boxShadow: RAISED, p: '16px 18px' }),
				display: 'flex',
				flexDirection: 'column',
				gap: compact ? '8px' : '12px',
			}}
		>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '8px' }}>
				<Box component={compact ? 'h3' : 'h2'} sx={{ m: 0, fontSize: compact ? 14 : 16, fontWeight: 800 }}>
					{title}
				</Box>
				<Box sx={{ fontSize: 13, color: DESK.muted }}>{caption}</Box>
			</Box>
			<Box
				aria-hidden="true"
				sx={{
					display: 'flex',
					gap: '2px',
					height: compact ? 9 : 14,
					borderRadius: '999px',
					overflow: 'hidden',
					bgcolor: DESK.chip,
				}}
			>
				{parts.map((part) =>
					part.value ? <Box key={part.label} sx={{ flexGrow: part.value, bgcolor: part.color }} /> : null
				)}
			</Box>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: compact ? '6px 12px' : '18px', fontSize: 13 }}>
				{parts.map((part) => (
					<Box
						key={part.label}
						sx={{ display: 'inline-flex', alignItems: 'center', gap: compact ? '4px' : '8px' }}
					>
						{!compact && <Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: part.color }} />}
						<b>{part.value ?? '—'}</b>
						<Box component="span" sx={{ color: DESK.muted }}>
							{part.label}
						</Box>
					</Box>
				))}
			</Box>
		</Box>
	)
}

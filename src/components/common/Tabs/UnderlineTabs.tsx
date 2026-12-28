// src/components/common/Tabs/UnderlineTabs.tsx
//
// The text tabs with a teal underline under the chosen one ("Upcoming" / "Past" on My bookings). Counts show only when asked for.
import { Box } from '@mui/material'
import { DESK } from '../../../styles/deskTokens'

export interface TabOption<T extends string = string> {
	value: T
	label: string
	/** A small number after the label (how many items are under it); SegmentTabs shows it, UnderlineTabs does not. */
	count?: number
}

interface UnderlineTabsProps<T extends string> {
	value: T
	options: TabOption<T>[]
	onChange: (value: T) => void
	ariaLabel?: string
	/** The admin console's look: a little smaller, the chosen tab in teal. */
	accent?: boolean
	/** Puts each option's `count` in a chip after its label. */
	showCounts?: boolean
}

export default function UnderlineTabs<T extends string>({
	value,
	options,
	onChange,
	ariaLabel,
	accent = false,
	showCounts = false,
}: UnderlineTabsProps<T>) {
	return (
		<Box
			role="tablist"
			aria-label={ariaLabel}
			sx={{ display: 'flex', gap: '24px', borderBottom: `1px solid ${DESK.line}` }}
		>
			{options.map((option) => {
				const on = option.value === value
				return (
					<Box
						key={option.value}
						component="button"
						type="button"
						role="tab"
						aria-selected={on}
						onClick={() => onChange(option.value)}
						sx={{
							height: 42,
							px: '2px',
							border: 0,
							bgcolor: 'transparent',
							color: on ? (accent ? DESK.primary : DESK.ink) : DESK.muted,
							fontFamily: 'inherit',
							fontSize: accent ? 14 : 15,
							fontWeight: on ? 800 : 600,
							boxShadow: on ? `inset 0 -2px 0 ${DESK.primary}` : 'none',
							cursor: 'pointer',
						}}
					>
						{option.label}
						{showCounts && option.count !== undefined && (
							<Box
								component="span"
								sx={{
									ml: '6px',
									px: '7px',
									borderRadius: '999px',
									fontSize: 12,
									bgcolor: on ? DESK.primarySoft : DESK.chip,
								}}
							>
								{option.count}
							</Box>
						)}
					</Box>
				)
			})}
		</Box>
	)
}

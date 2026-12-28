// src/components/common/FilterBar/FilterSelect.tsx
//
// One filter of a list: a button showing the choice, and the menu of choices. The first option is the "all" one (value '').
import { Box, Menu, MenuItem } from '@mui/material'
import { useState, type MouseEvent } from 'react'
import DeskIcon from '../Icon/DeskIcon'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'

export interface FilterOption {
	value: string
	label: string
}

interface FilterSelectProps {
	/** What is being filtered ("Status"), for screen readers. */
	label: string
	value: string
	options: FilterOption[]
	onChange: (value: string) => void
	/** What the button says while nothing is chosen (the first option's label otherwise). */
	emptyText?: string
}

export default function FilterSelect({ label, value, options, onChange, emptyText }: FilterSelectProps) {
	const [anchor, setAnchor] = useState<HTMLElement | null>(null)
	const chosen = options.find((option) => option.value === value) ?? options[0]
	const active = !!value

	return (
		<>
			<Box
				component="button"
				type="button"
				aria-haspopup="menu"
				aria-expanded={!!anchor}
				aria-label={`${label}: ${chosen?.label ?? ''}`}
				onClick={(e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}
				sx={{
					height: 40,
					px: '12px',
					borderRadius: '10px',
					border: `1px solid ${active ? DESK.primary : DESK.lineStrong}`,
					bgcolor: active ? DESK.primarySoft : DESK.raised,
					color: DESK.ink,
					fontFamily: 'inherit',
					fontSize: 14,
					fontWeight: 600,
					display: 'inline-flex',
					alignItems: 'center',
					gap: '8px',
					cursor: 'pointer',
					whiteSpace: 'nowrap',
				}}
			>
				{!active && emptyText ? emptyText : chosen?.label}
				<DeskIcon d={DESK_ICONS.chevronDown} size={14} />
			</Box>
			<Menu
				anchorEl={anchor}
				open={!!anchor}
				onClose={() => setAnchor(null)}
				slotProps={{
					paper: {
						sx: {
							mt: '6px',
							borderRadius: '12px',
							border: '1px solid #E3EAEB',
							boxShadow: DESK.shadowMenu,
						},
					},
				}}
			>
				{options.map((option) => (
					<MenuItem
						key={option.value}
						selected={option.value === value}
						onClick={() => {
							setAnchor(null)
							onChange(option.value)
						}}
						sx={{ fontSize: 14, justifyContent: 'space-between', gap: '16px', color: DESK.ink }}
					>
						{option.label}
						<Box
							component="span"
							sx={{ display: 'flex', color: DESK.primary, opacity: option.value === value ? 1 : 0 }}
						>
							<DeskIcon d={DESK_ICONS.check} size={14} />
						</Box>
					</MenuItem>
				))}
			</Menu>
		</>
	)
}

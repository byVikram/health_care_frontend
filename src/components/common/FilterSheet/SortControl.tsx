// src/components/common/FilterSheet/SortControl.tsx
//
// "Sort by" label with a compact select. Never wraps or overlaps: the label stays on one line and the select shrinks.
import { Box } from '@mui/material'
import AppSelect from '../Select/AppSelect'
import { DESK } from '../../../styles/deskTokens'

interface SortControlProps<T extends string> {
	value: T
	onChange: (value: T) => void
	options: { value: T; label: string }[]
}

export default function SortControl<T extends string>({ value, onChange, options }: SortControlProps<T>) {
	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'center',
				gap: '8px',
				minWidth: 0,
				fontSize: 14,
				color: DESK.muted,
				whiteSpace: 'nowrap',
			}}
		>
			Sort by
			<AppSelect
				value={value}
				onChange={(e) => onChange(e.target.value as T)}
				options={options}
				fullWidth={false}
				inputProps={{ 'aria-label': 'Sort by' }}
				sx={{
					width: { xs: 148, sm: 190 },
					minWidth: 0,
					'& .MuiSelect-select': {
						fontWeight: 700,
						fontSize: 14,
						flexWrap: 'nowrap',
						overflow: 'hidden',
						textOverflow: 'ellipsis',
						whiteSpace: 'nowrap',
					},
				}}
			/>
		</Box>
	)
}

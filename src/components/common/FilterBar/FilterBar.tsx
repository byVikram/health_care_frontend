// src/components/common/FilterBar/FilterBar.tsx
//
// The row above a list: search, the filters, and the list's actions (export) on the right. It goes in DataTable's `toolbar`.
import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import SearchField from '../SearchField/SearchField'

interface FilterBarProps {
	search?: { value: string; onChange: (value: string) => void; placeholder: string }
	/** The FilterSelects. */
	children?: ReactNode
	actions?: ReactNode
}

export default function FilterBar({ search, children, actions }: FilterBarProps) {
	return (
		<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
			{search && (
				<SearchField
					value={search.value}
					onChange={search.onChange}
					placeholder={search.placeholder}
					onClear={() => search.onChange('')}
					width="min(320px, 100%)"
				/>
			)}
			{children}
			<Box sx={{ flexGrow: 1 }} />
			{actions}
		</Box>
	)
}

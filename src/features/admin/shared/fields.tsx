// The labelled inputs of the admin console's windows and drawers.
import { Box } from '@mui/material'
import type { ChangeEvent, ReactNode } from 'react'
import { DESK } from '../../../styles/deskTokens'
import { CAPS } from '../verification/consoleStyles'

const FIELD = {
	width: '100%',
	boxSizing: 'border-box',
	minHeight: 44,
	px: '14px',
	border: `1px solid ${DESK.field}`,
	borderRadius: '10px',
	font: 'inherit',
	fontSize: 14,
	color: DESK.ink,
	bgcolor: DESK.raised,
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
	return (
		<Box component="label" sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
			<Box component="span" sx={CAPS}>
				{label}
			</Box>
			{children}
			{hint && (
				<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
					{hint}
				</Box>
			)}
		</Box>
	)
}

interface TextProps {
	value: string
	onChange: (value: string) => void
	maxLength?: number
	placeholder?: string
	/** A multi-line box of this many rows. */
	rows?: number
	type?: 'text' | 'number' | 'email' | 'tel'
	autoFocus?: boolean
}

export function TextInput({ value, onChange, rows, type = 'text', ...rest }: TextProps) {
	return (
		<Box
			component={rows ? 'textarea' : 'input'}
			{...(rows ? { rows } : { type })}
			{...rest}
			value={value}
			onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
			sx={rows ? { ...FIELD, py: '10px', resize: 'vertical' } : FIELD}
		/>
	)
}

export function SelectInput({
	value,
	onChange,
	options,
}: {
	value: string
	onChange: (value: string) => void
	options: { value: string; label: string }[]
}) {
	return (
		<Box
			component="select"
			value={value}
			onChange={(event: ChangeEvent<HTMLSelectElement>) => onChange(event.target.value)}
			sx={FIELD}
		>
			<option value="" disabled>
				Choose…
			</option>
			{options.map((option) => (
				<option key={option.value} value={option.value}>
					{option.label}
				</option>
			))}
		</Box>
	)
}

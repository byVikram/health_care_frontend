// src/components/common/SearchField/SearchField.tsx
//
// The rounded search box of the desktop pages (magnifier + text input, optional clear button and mic). A page that shows suggestions
// under it (My bookings) passes the key / focus handlers and the combobox attributes.
import { Box } from '@mui/material'
import type { ChangeEvent, InputHTMLAttributes, KeyboardEvent } from 'react'
import DeskIcon from '../Icon/DeskIcon'
import VoiceMicButton from '../Voice/VoiceMicButton'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'

interface SearchFieldProps {
	value: string
	onChange: (value: string) => void
	placeholder?: string
	ariaLabel?: string
	width?: number | string
	/** Shows a mic: the spoken text becomes the search text. */
	voice?: boolean
	/** What to do with the spoken text instead of `onChange(text)` (for example search at once). */
	onVoiceResult?: (text: string) => void
	/** Shows an x while there is text; it calls this (the page empties the text and what depends on it). */
	onClear?: () => void
	onFocus?: () => void
	onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void
	/** Extra attributes of the input (role="combobox", aria-expanded ...). */
	inputProps?: InputHTMLAttributes<HTMLInputElement>
}

export default function SearchField({
	value,
	onChange,
	placeholder,
	ariaLabel,
	width = 320,
	voice = false,
	onVoiceResult,
	onClear,
	onFocus,
	onKeyDown,
	inputProps,
}: SearchFieldProps) {
	return (
		<Box
			component="label"
			sx={{
				width,
				height: 42,
				boxSizing: 'border-box',
				px: '12px',
				borderRadius: '10px',
				border: `1px solid ${DESK.field}`,
				bgcolor: DESK.raised,
				display: 'flex',
				alignItems: 'center',
				gap: '8px',
				color: DESK.muted,
				'&:focus-within': { borderColor: DESK.primary, boxShadow: '0 0 0 3px #2B6F711F' },
			}}
		>
			<DeskIcon d={DESK_ICONS.search} />
			<Box
				component="input"
				type="search"
				value={value}
				onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
				onFocus={onFocus}
				onKeyDown={onKeyDown}
				placeholder={placeholder}
				aria-label={ariaLabel ?? placeholder}
				{...inputProps}
				sx={{
					flexGrow: 1,
					minWidth: 0,
					height: 38,
					border: 0,
					outline: 'none',
					bgcolor: 'transparent',
					fontFamily: 'inherit',
					fontSize: 14,
					color: DESK.ink,
					'&::placeholder': { color: DESK.faint },
					// our own x replaces the browser's
					...(onClear ? { '&::-webkit-search-cancel-button': { display: 'none' } } : {}),
				}}
			/>
			{onClear && value ? (
				<Box
					component="button"
					type="button"
					aria-label="Clear search"
					onClick={onClear}
					sx={{
						width: 24,
						height: 24,
						p: 0,
						border: 0,
						borderRadius: '9999px',
						bgcolor: 'transparent',
						color: DESK.muted,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						cursor: 'pointer',
						'&:hover': { bgcolor: DESK.page },
					}}
				>
					<DeskIcon d={DESK_ICONS.close} size={14} />
				</Box>
			) : null}
			{voice ? <VoiceMicButton onResult={onVoiceResult ?? onChange} iconSize={18} sx={{ mr: '-6px' }} /> : null}
		</Box>
	)
}

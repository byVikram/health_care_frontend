// src/components/common/SearchSelect/SearchSelect.tsx
//
// A dropdown for lists too long to load whole (doctors, for example): nothing is fetched until something is typed, and
// the server answers with the first few matches.
import { Autocomplete, Box, InputAdornment, TextField } from '@mui/material'
import { useEffect, useState } from 'react'
import { DESK } from '../../../styles/deskTokens'
import AvatarTile from '../Avatar/AvatarTile'

/** "Dr. Meera Iyer" -> "MI". */
const initialsOf = (name: string) =>
	name
		.replace(/^dr\.?\s+/i, '')
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((word) => word[0].toUpperCase())
		.join('')

interface SearchSelectProps<T> {
	label: string
	placeholder?: string
	value: T | null
	onChange: (value: T | null) => void
	/** The matches for what was typed. Keep it outside the component, so it does not change. */
	search: (query: string) => Promise<T[]>
	getKey: (option: T) => string
	getLabel: (option: T) => string
	/** A second, smaller line under an option. */
	getNote?: (option: T) => string | null | undefined
	/** Give it to show a photo beside each name (initials when an option has none). */
	getImage?: (option: T) => string | null | undefined
	emptyText?: string
	disabled?: boolean
}

export default function SearchSelect<T>({
	label,
	placeholder,
	value,
	onChange,
	search,
	getKey,
	getLabel,
	getNote,
	getImage,
	emptyText = 'Nothing found',
	disabled = false,
}: SearchSelectProps<T>) {
	const [open, setOpen] = useState(false)
	const [query, setQuery] = useState('')
	const [options, setOptions] = useState<T[]>([])
	const [loading, setLoading] = useState(false)

	const typed = query.trim()

	const picture = (option: T, size: number) => (
		<AvatarTile src={getImage?.(option)} initials={initialsOf(getLabel(option))} size={size} radius="round" />
	)

	useEffect(() => {
		if (!open || !typed) return
		let stale = false
		const load = async () => {
			setLoading(true)
			try {
				const found = await search(typed)
				if (!stale) setOptions(found)
			} catch {
				// the request layer has already said why
				if (!stale) setOptions([])
			} finally {
				if (!stale) setLoading(false)
			}
		}
		const timer = setTimeout(load, 300)
		return () => {
			stale = true
			clearTimeout(timer)
			setLoading(false)
		}
	}, [open, typed, search])

	return (
		<Autocomplete
			size="small"
			open={open}
			onOpen={() => setOpen(true)}
			onClose={() => {
				setOpen(false)
				setQuery('')
				setOptions([])
			}}
			value={value}
			onChange={(_, next) => onChange(next)}
			onInputChange={(_, text, reason) => setQuery(reason === 'input' ? text : '')}
			options={typed ? options : []}
			filterOptions={(all) => all}
			getOptionLabel={getLabel}
			getOptionKey={getKey}
			isOptionEqualToValue={(option, chosen) => getKey(option) === getKey(chosen)}
			loading={loading}
			noOptionsText={typed ? emptyText : 'Type a name to search'}
			disabled={disabled}
			renderOption={({ key, ...props }, option) => (
				<Box component="li" key={key} {...props} sx={{ gap: '10px' }}>
					{getImage && picture(option, 36)}
					<Box sx={{ minWidth: 0 }}>
						<Box sx={{ fontSize: 14, fontWeight: 700, color: DESK.ink }}>{getLabel(option)}</Box>
						{getNote?.(option) && <Box sx={{ fontSize: 12, color: DESK.muted }}>{getNote(option)}</Box>}
					</Box>
				</Box>
			)}
			renderInput={(params) => (
				<TextField
					{...params}
					label={label}
					placeholder={placeholder}
					slotProps={{
						inputLabel: params.InputLabelProps,
						htmlInput: params.inputProps,
						input: {
							...params.InputProps,
							startAdornment:
								getImage && value ? (
									<InputAdornment position="start">{picture(value, 26)}</InputAdornment>
								) : undefined,
						},
					}}
				/>
			)}
		/>
	)
}

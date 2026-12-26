// src/features/bookings/BookingSearchBox.tsx
//
// The search of My bookings (the shared SearchField with a dropdown under it), working like the search on the dashboard: as you type, a dropdown lists the bookings that match (the server
// searches ALL of the patient's bookings, not only the page on screen); a click opens that booking, Enter (or "Show all results") filters
// the whole list, the x clears it. Arrow keys move through the rows, Escape closes the list.
import { Box } from '@mui/material'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import AvatarTile from '../../components/common/Avatar/AvatarTile'
import StatusPill from '../../components/common/StatusPill/StatusPill'
import SearchField from '../../components/common/SearchField/SearchField'
import { buildS3Url } from '../../utils/s3'
import { DESK } from '../../styles/deskTokens'
import { getMyBookings } from './bookingsService'
import type { BookingItem, BookingsCategoryFilter } from './bookingsTypes'
import { categoryLook, statusTone, whenLabel } from './bookingListUtils'

const DEBOUNCE_MS = 250
const MAX_ROWS = 6

interface BookingSearchBoxProps {
	/** What is typed. */
	value: string
	onChange: (value: string) => void
	/** Enter / "Show all results" / the mic: filter the whole list by this text ('' = show everything again). */
	onApply: (text: string) => void
	/** A suggestion was chosen: open that booking. */
	onPick: (item: BookingItem) => void
	category: BookingsCategoryFilter
	patientId?: string
	placeholder?: string
	width?: number | string
}

export default function BookingSearchBox({
	value,
	onChange,
	onApply,
	onPick,
	category,
	patientId,
	placeholder,
	width = 320,
}: BookingSearchBoxProps) {
	const rootRef = useRef<HTMLDivElement>(null)
	const requestRef = useRef(0)
	const [open, setOpen] = useState(false)
	const [rows, setRows] = useState<BookingItem[]>([])
	const [total, setTotal] = useState(0)
	const [busy, setBusy] = useState(false)
	const [active, setActive] = useState(-1)
	const q = value.trim()

	// The matches for what is typed (the newest answer wins; a short pause after each key).
	useEffect(() => {
		const request = ++requestRef.current
		if (!q) return
		const id = setTimeout(() => {
			void (async () => {
				setBusy(true)
				try {
					const res = await getMyBookings({ category, limit: MAX_ROWS, patientId, q })
					if (request !== requestRef.current) return
					setRows(res.items)
					setTotal(res.total ?? res.items.length)
					setActive(-1)
				} catch {
					if (request === requestRef.current) {
						setRows([])
						setTotal(0)
					}
				} finally {
					if (request === requestRef.current) setBusy(false)
				}
			})()
		}, DEBOUNCE_MS)
		return () => clearTimeout(id)
	}, [q, category, patientId])

	// A click outside closes the list.
	useEffect(() => {
		const away = (e: MouseEvent) => {
			if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
		}
		document.addEventListener('mousedown', away)
		return () => document.removeEventListener('mousedown', away)
	}, [])

	const showList = open && !!q
	const pick = (item: BookingItem) => {
		setOpen(false)
		onPick(item)
	}
	const apply = (text: string) => {
		setOpen(false)
		onApply(text.trim())
	}
	const clear = () => {
		onChange('')
		onApply('')
		setRows([])
		setOpen(false)
	}

	const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'ArrowDown' && rows.length > 0) {
			e.preventDefault()
			setOpen(true)
			setActive((i) => Math.min(rows.length - 1, i + 1))
		} else if (e.key === 'ArrowUp' && rows.length > 0) {
			e.preventDefault()
			setActive((i) => Math.max(-1, i - 1))
		} else if (e.key === 'Enter') {
			e.preventDefault()
			if (active >= 0 && rows[active]) pick(rows[active])
			else apply(value)
		} else if (e.key === 'Escape') {
			setOpen(false)
		}
	}

	return (
		<Box ref={rootRef} sx={{ position: 'relative', width }}>
			<SearchField
				value={value}
				onChange={(text) => {
					onChange(text)
					setOpen(true)
					// emptied by hand: the whole list comes back
					if (!text.trim()) onApply('')
				}}
				placeholder={placeholder}
				ariaLabel="Search bookings"
				width="100%"
				voice
				onVoiceResult={(text) => {
					onChange(text)
					apply(text)
				}}
				onClear={clear}
				onFocus={() => setOpen(true)}
				onKeyDown={onKeyDown}
				inputProps={{
					role: 'combobox',
					'aria-expanded': showList,
					'aria-controls': 'booking-search-list',
					autoComplete: 'off',
				}}
			/>

			{showList ? (
				<Box
					id="booking-search-list"
					role="listbox"
					sx={{
						position: 'absolute',
						zIndex: 20,
						top: 48,
						left: 0,
						right: 0,
						minWidth: 360,
						maxWidth: '90vw',
						bgcolor: DESK.raised,
						border: `1px solid ${DESK.lineStrong}`,
						borderRadius: '12px',
						boxShadow: '0 12px 32px rgba(18, 55, 62, 0.14)',
						overflow: 'hidden',
					}}
				>
					{rows.length === 0 ? (
						<Box sx={{ p: '14px 16px', fontSize: 14, color: DESK.muted }}>
							{busy ? 'Searching…' : `No bookings match “${q}”`}
						</Box>
					) : (
						<>
							{rows.map((item, i) => {
								const look = categoryLook(item.category)
								const sub = [item.kind_label, whenLabel(item)].filter(Boolean).join(' · ')
								return (
									<Box
										key={`${item.category}:${item.id}`}
										role="option"
										aria-selected={i === active}
										onMouseDown={(e) => e.preventDefault()}
										onClick={() => pick(item)}
										onMouseEnter={() => setActive(i)}
										sx={{
											p: '10px 14px',
											display: 'flex',
											alignItems: 'center',
											gap: '12px',
											cursor: 'pointer',
											bgcolor: i === active ? DESK.page : 'transparent',
										}}
									>
										<AvatarTile
											src={buildS3Url(item.avatar_url) || undefined}
											icon={look.icon}
											size={36}
											radius={10}
											bg={look.tile.bg}
											ink={look.tile.ink}
										/>
										<Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
											<Box
												component="b"
												sx={{
													fontSize: 14,
													overflow: 'hidden',
													textOverflow: 'ellipsis',
													whiteSpace: 'nowrap',
												}}
											>
												{item.title}
											</Box>
											<Box
												component="span"
												sx={{
													fontSize: 12,
													color: DESK.muted,
													overflow: 'hidden',
													textOverflow: 'ellipsis',
													whiteSpace: 'nowrap',
												}}
											>
												{sub}
											</Box>
										</Box>
										<StatusPill label={item.status.label} tone={statusTone(item.status)} />
									</Box>
								)
							})}
							<Box
								component="button"
								type="button"
								onMouseDown={(e) => e.preventDefault()}
								onClick={() => apply(value)}
								sx={{
									width: '100%',
									p: '12px 16px',
									border: 0,
									borderTop: `1px solid ${DESK.lineSoft}`,
									bgcolor: 'transparent',
									color: DESK.primary,
									fontFamily: 'inherit',
									fontSize: 13,
									fontWeight: 800,
									textAlign: 'left',
									cursor: 'pointer',
									'&:hover': { bgcolor: DESK.page },
								}}
							>
								{total > rows.length ? `Show all ${total} results` : 'Show these in the list'}
							</Box>
						</>
					)}
				</Box>
			) : null}
		</Box>
	)
}

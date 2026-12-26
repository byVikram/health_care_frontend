// src/features/dashboard/HeroSearchBox.tsx
//
// The landing page's search with live suggestions, for the three tabs of the search card.
//  - Doctors: the doctors whose name matches (doctor search endpoint), then the specialities and symptoms that match. A doctor opens
//    that doctor's page; a speciality, or a symptom (through the speciality the backend linked it to), opens the doctor list for it.
//  - Lab tests: the matching tests and packages of the lab catalogue; a pick opens the lab page searched for it.
//  - Care at home: the matching nursing procedures and packages; a pick opens the care page searched for it.
// Enter without choosing a row runs the plain text search, as before.
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Box, ButtonBase, InputBase, Typography } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import CloseIcon from '@mui/icons-material/Close'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import LocationPickerModal from '../../components/common/Navbar/LocationPickerModal'
import ApiService from '../../services/apiService'
import { buildS3Url } from '../../utils/s3'
import { API_ENDPOINTS } from '../../constants/apiUrls'
import { ROUTES } from '../../constants/routes'
import { getSpecialities, getSymptoms } from '../doctor/doctorService'
import { fetchCatalogue as fetchLabCatalogue } from '../lab/labService'
import { fetchCatalogue as fetchCareCatalogue, NURSING_SERVICE_KEY } from '../nursing/nursingService'
import type { DoctorSearchItem, DoctorSearchResponse } from '../../types/doctor-search'
import type { SpecialityItem, SymptomItem } from '../../types/speciality'

const C = { teal: '#2B6F71', dark: '#12373E', muted: '#6B7F84', line: '#E3EBEC', mint: '#EAF3F2' }

const NO_DOCTORS: DoctorSearchItem[] = []
const DEBOUNCE_MS = 250
const MAX_DOCTORS = 6
const MAX_OTHERS = 4

type Row =
	| { kind: 'doctor'; key: string; doctor: DoctorSearchItem }
	| { kind: 'speciality'; key: string; item: SpecialityItem }
	| { kind: 'symptom'; key: string; item: SymptomItem }
	| ItemRow

/** A lab test / package or a care service. */
type ItemRow = { kind: 'item'; key: string; title: string; meta: string; price: number | null; to: string; image?: string | null }

/** 'plain' = no suggestions (the page filters its own list as you type). */
type Mode = 'doctors' | 'lab' | 'care' | 'plain'

const NO_ITEMS: ItemRow[] = []

const toNumber = (v: string | number | null | undefined) => {
	const n = typeof v === 'string' ? parseFloat(v) : v
	return n == null || Number.isNaN(n) ? null : n
}

const initialsOf = (name: string) =>
	name
		.replace(/^dr\.?\s+/i, '')
		.split(/\s+/)
		.slice(0, 2)
		.map((p) => p.charAt(0).toUpperCase())
		.join('')

const TINTS = ['#E3EFEF', '#DDEBFA', '#ECE6FA', '#FDE8DC', '#EEF2D9']

/** The picture of a suggestion when it has one (and it loads); otherwise the given fallback. */
function Thumb({ src, fallback, bg }: { src?: string | null; fallback: ReactNode; bg: string }) {
	const [broken, setBroken] = useState(false)
	return (
		<Box
			sx={{
				width: 44,
				height: 44,
				borderRadius: '10px',
				bgcolor: bg,
				color: C.teal,
				fontSize: 12,
				fontWeight: 800,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				flexShrink: 0,
				overflow: 'hidden',
			}}
		>
			{src && !broken ? (
				<Box
					component="img"
					src={src}
					alt=""
					onError={() => setBroken(true)}
					sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
				/>
			) : (
				fallback
			)}
		</Box>
	)
}

const SectionLabel = ({ children }: { children: string }) => (
	<Typography sx={{ px: 2, pt: 1.5, pb: 0.5, fontSize: 10, fontWeight: 800, letterSpacing: 0.8, color: C.muted }}>
		{children}
	</Typography>
)

interface HeroSearchBoxProps {
	query: string
	onQueryChange: (value: string) => void
	/** Enter / the Search button with no suggestion chosen. */
	onSubmit: () => void
	placeholder?: string
	/** What is searched: the tab of the search card. */
	mode?: Mode
	/** Show the Location block (city) on the right of the box. */
	showLocation?: boolean
	/** Show a Search button at the right end of the box (Enter works either way). */
	showButton?: boolean
	/** A lab test / care service was picked: when given, the page handles it (with the title) instead of navigating. */
	onPickItem?: (title: string) => void
	/** 'hero' = the taller, shadowed search of the browse-page headers. */
	variant?: 'default' | 'hero'
	/** mode 'care': which home-care service's catalogue to search (the backend specialty id). Default: nursing. */
	serviceKey?: string
}

export default function HeroSearchBox({
	query,
	onQueryChange,
	onSubmit,
	placeholder = 'Search doctors, specialities',
	mode = 'doctors',
	showLocation = true,
	showButton = false,
	onPickItem,
	variant = 'default',
	serviceKey = NURSING_SERVICE_KEY,
}: HeroSearchBoxProps) {
	const isHero = variant === 'hero'
	const navigate = useNavigate()
	const rootRef = useRef<HTMLDivElement>(null)
	const [open, setOpen] = useState(false)
	// same city picker as the header
	const [locationOpen, setLocationOpen] = useState(false)
	const [pickedLocation, setPickedLocation] = useState('Bengaluru')
	const [active, setActive] = useState(-1)
	// the doctors found for one typed text (an older answer is never shown for newer text)
	const [found, setFound] = useState<{ q: string; list: DoctorSearchItem[] }>({ q: '', list: [] })
	// the lab tests / care services found for one mode and typed text
	const [foundItems, setFoundItems] = useState<{ key: string; list: ItemRow[] }>({ key: '', list: NO_ITEMS })
	const [specialities, setSpecialities] = useState<SpecialityItem[]>([])
	const [symptoms, setSymptoms] = useState<SymptomItem[]>([])

	const q = query.trim()
	const lower = q.toLowerCase()

	// Specialities and symptoms are short lists: loaded once, on the first keystroke, and matched here.
	const listsLoaded = useRef(false)
	useEffect(() => {
		if (mode !== 'doctors' || !q || listsLoaded.current) return
		listsLoaded.current = true
		const load = async () => {
			try {
				const [s, y] = await Promise.all([getSpecialities(), getSymptoms()])
				setSpecialities(s.data ?? [])
				setSymptoms(y.data ?? [])
			} catch {
				listsLoaded.current = false
			}
		}
		void load()
	}, [mode, q])

	// Doctors whose name (or speciality, clinic) matches: asked of the server 250 ms after the last keystroke.
	useEffect(() => {
		if (mode !== 'doctors' || !q) return
		const controller = new AbortController()
		const timer = setTimeout(() => {
			const load = async () => {
				try {
					const res = await ApiService.getWithParams<DoctorSearchResponse>(
						API_ENDPOINTS.DOCTORS.SEARCH,
						{ search: q, limit: MAX_DOCTORS },
						{ signal: controller.signal, suppressErrorToast: true }
					)
					setFound({ q, list: res.data?.data ?? [] })
				} catch {
					// aborted by the next keystroke, or the lookup failed: show what we have
				}
			}
			void load()
		}, DEBOUNCE_MS)
		return () => {
			clearTimeout(timer)
			controller.abort()
		}
	}, [mode, q])

	// Lab tests and care services: the catalogue search of the server, after the same pause.
	useEffect(() => {
		if (mode === 'doctors' || mode === 'plain' || !q) return
		const key = `${mode}:${serviceKey}:${q}`
		let alive = true
		const timer = setTimeout(() => {
			const load = async () => {
				try {
					let list: ItemRow[]
					if (mode === 'lab') {
						const res = await fetchLabCatalogue({ query: q, limit: MAX_DOCTORS })
						list = (res.items ?? []).map((it) => {
							const title = it.display_name || it.name
							return {
								kind: 'item',
								key: `l-${it.kind}-${it.id}`,
								title,
								meta:
									it.kind === 'package'
										? `Package${it.tests_count ? ` · ${it.tests_count} tests` : ''}`
										: it.category || 'Test',
								price: toNumber(it.min_price ?? it.min_mrp),
								to: `${ROUTES.LAB.HOME}?${new URLSearchParams({ search: title })}`,
							}
						})
					} else {
						const res = await fetchCareCatalogue(serviceKey, q)
						list = [...res.packages, ...res.procedures].slice(0, MAX_DOCTORS).map((it) => ({
							kind: 'item',
							key: `c-${it.kind}-${it.id}`,
							title: it.name,
							meta: [
								it.kind === 'package' ? 'Package' : it.categoryName,
								it.durationMinutes ? `${it.durationMinutes} min` : '',
							]
								.filter(Boolean)
								.join(' · '),
							price: it.price || null,
							image: it.imageUrl,
							to: `${ROUTES.NURSING.HOME}?${new URLSearchParams({ search: it.name })}`,
						}))
					}
					if (alive) setFoundItems({ key, list })
				} catch {
					// the lookup failed: the list just stays empty
				}
			}
			void load()
		}, DEBOUNCE_MS)
		return () => {
			alive = false
			clearTimeout(timer)
		}
	}, [mode, q, serviceKey])

	const doctors = found.q === q ? found.list : NO_DOCTORS
	const items = foundItems.key === `${mode}:${serviceKey}:${q}` ? foundItems.list : NO_ITEMS

	const rows = useMemo<Row[]>(() => {
		if (!lower) return []
		if (mode !== 'doctors') return items
		const out: Row[] = []
		specialities
			.filter((s) => s.label.toLowerCase().includes(lower))
			.slice(0, MAX_OTHERS)
			.forEach((s) => out.push({ kind: 'speciality', key: `s-${s.id}`, item: s }))
		doctors.slice(0, MAX_DOCTORS).forEach((d) => out.push({ kind: 'doctor', key: `d-${d.id}`, doctor: d }))
		symptoms
			.filter((s) => s.label.toLowerCase().includes(lower))
			.slice(0, MAX_OTHERS)
			.forEach((s) => out.push({ kind: 'symptom', key: `y-${s.id}`, item: s }))
		return out
	}, [mode, lower, items, doctors, specialities, symptoms])

	// A click outside the box closes the list.
	useEffect(() => {
		const onDown = (e: PointerEvent) => {
			if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
		}
		document.addEventListener('pointerdown', onDown)
		return () => document.removeEventListener('pointerdown', onDown)
	}, [])

	const toSpeciality = (id: string | null | undefined, label: string | null | undefined, fallback: string) => {
		if (!id) {
			navigate(`${ROUTES.DOCTORS.SEARCH}?${new URLSearchParams({ search: fallback })}`)
			return
		}
		navigate(
			`${ROUTES.DOCTORS.SEARCH}?${new URLSearchParams({ speciality_id: id, speciality_label: label ?? '' })}`
		)
	}

	const choose = (row: Row) => {
		setOpen(false)
		if (row.kind === 'item') {
			if (onPickItem) onPickItem(row.title)
			else navigate(row.to)
		} else if (row.kind === 'doctor') navigate(ROUTES.DOCTORS.DETAIL.replace(':id', row.doctor.id))
		else if (row.kind === 'speciality') toSpeciality(row.item.id, row.item.label, row.item.label)
		else toSpeciality(row.item.speciality_id, row.item.speciality_label, row.item.label)
	}

	const onKeyDown = (e: KeyboardEvent) => {
		if (e.key === 'ArrowDown' && rows.length) {
			e.preventDefault()
			setOpen(true)
			setActive((i) => (i + 1) % rows.length)
		} else if (e.key === 'ArrowUp' && rows.length) {
			e.preventDefault()
			setActive((i) => (i <= 0 ? rows.length - 1 : i - 1))
		} else if (e.key === 'Escape') {
			setOpen(false)
		} else if (e.key === 'Enter') {
			e.preventDefault()
			if (open && active >= 0 && rows[active]) choose(rows[active])
			else {
				setOpen(false)
				onSubmit()
			}
		}
	}

	const showList = open && !!q && mode !== 'plain'
	const doctorRows = rows.filter((r) => r.kind === 'doctor')
	const specialityRows = rows.filter((r) => r.kind === 'speciality')
	const symptomRows = rows.filter((r) => r.kind === 'symptom')

	const renderRow = (row: Row) => {
		const index = rows.indexOf(row)
		const on = index === active
		const common = {
			onClick: () => choose(row),
			onMouseEnter: () => setActive(index),
			sx: {
				width: '100%',
				display: 'flex',
				alignItems: 'center',
				gap: 1.5,
				px: 2,
				py: 1,
				textAlign: 'left' as const,
				justifyContent: 'flex-start',
				bgcolor: on ? C.mint : 'transparent',
			},
		}
		if (row.kind === 'doctor') {
			const d = row.doctor
			const fee = Number(d.hospital?.offline_consultation_fee) || 0
			const meta = [
				d.specialities?.[0],
				d.experience_years ? `${d.experience_years} yrs` : '',
				d.hospital?.name || d.location,
			]
				.filter(Boolean)
				.join(' · ')
			return (
				<ButtonBase key={row.key} {...common}>
					<Thumb
						src={buildS3Url(d.avatar_s3_key) || null}
						bg={TINTS[d.name.length % TINTS.length]}
						fallback={initialsOf(d.name)}
					/>
					<Box sx={{ flex: 1, minWidth: 0 }}>
						<Typography noWrap sx={{ fontSize: 16, fontWeight: 800, color: C.dark, lineHeight: 1.3 }}>
							{d.name}
						</Typography>
						<Typography noWrap sx={{ fontSize: 13, color: C.muted, lineHeight: 1.3 }}>
							{meta}
						</Typography>
					</Box>
					{fee > 0 ? (
						<Typography sx={{ fontSize: 12.5, fontWeight: 800, color: C.dark }}>
							₹{fee.toLocaleString('en-IN')}
						</Typography>
					) : null}
					<ChevronRightIcon sx={{ fontSize: 18, color: C.muted }} />
				</ButtonBase>
			)
		}
		if (row.kind === 'item') {
			return (
				<ButtonBase key={row.key} {...common}>
					<Thumb src={row.image} bg={C.mint} fallback={<SearchIcon sx={{ fontSize: 17 }} />} />
					<Box sx={{ flex: 1, minWidth: 0 }}>
						<Typography noWrap sx={{ fontSize: 16, fontWeight: 800, color: C.dark }}>
							{row.title}
						</Typography>
						{row.meta ? (
							<Typography noWrap sx={{ fontSize: 11.5, color: C.muted }}>
								{row.meta}
							</Typography>
						) : null}
					</Box>
					{row.price ? (
						<Typography sx={{ fontSize: 12.5, fontWeight: 800, color: C.dark }}>
							₹{row.price.toLocaleString('en-IN')}
						</Typography>
					) : null}
					<ChevronRightIcon sx={{ fontSize: 18, color: C.muted }} />
				</ButtonBase>
			)
		}
		const label = row.item.label
		const sub = row.kind === 'symptom' ? row.item.speciality_label : null
		return (
			<ButtonBase key={row.key} {...common}>
				<Box
					sx={{
						width: 44,
						height: 44,
						borderRadius: '10px',
						bgcolor: C.mint,
						color: C.teal,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						flexShrink: 0,
					}}
				>
					<SearchIcon sx={{ fontSize: 17 }} />
				</Box>
				<Box sx={{ flex: 1, minWidth: 0 }}>
					<Typography noWrap sx={{ fontSize: 16, fontWeight: 800, color: C.dark }}>
						{label}
					</Typography>
					<Typography noWrap sx={{ fontSize: 13, color: C.muted }}>
						{sub ? `Symptom · see a ${sub} doctor` : 'Speciality'}
					</Typography>
				</Box>
				<ChevronRightIcon sx={{ fontSize: 18, color: C.muted }} />
			</ButtonBase>
		)
	}

	return (
		<Box ref={rootRef} sx={{ position: 'relative' }}>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					gap: 1.25,
					bgcolor: '#fff',
					border: `1.5px solid ${open ? C.teal : C.line}`,
					boxShadow: open
						? '0 0 0 4px rgba(43,111,113,0.12)'
						: isHero
							? '0 6px 20px rgba(18,55,62,0.10)'
							: 'none',
					borderRadius: isHero ? '16px' : '12px',
					height: isHero ? 56 : 48,
					px: isHero ? 2.25 : 1.75,
					transition: 'border-color .15s, box-shadow .15s',
				}}
			>
				<SearchIcon sx={{ fontSize: 20, color: C.muted, flexShrink: 0 }} />
				<InputBase
					value={query}
					onChange={(e) => {
						onQueryChange(e.target.value)
						setActive(-1)
						setOpen(true)
					}}
					onFocus={() => setOpen(true)}
					onKeyDown={onKeyDown}
					placeholder={placeholder}
					inputProps={{
						'aria-label': 'Search',
						role: 'combobox',
						'aria-expanded': showList,
						'aria-autocomplete': 'list',
					}}
					sx={{
						flex: 1,
						minWidth: 0,
						fontSize: 15,
						fontWeight: 600,
						color: C.dark,
						'& input::placeholder': { fontWeight: 500, color: '#8DA0A4', opacity: 1 },
					}}
				/>
				{query ? (
					<ButtonBase
						aria-label="Clear search"
						onClick={() => {
							onQueryChange('')
							setOpen(false)
						}}
						sx={{
							width: 22,
							height: 22,
							borderRadius: '50%',
							bgcolor: '#DCE6E7',
							color: C.dark,
							flexShrink: 0,
						}}
					>
						<CloseIcon sx={{ fontSize: 14 }} />
					</ButtonBase>
				) : null}
				{showLocation ? (
					<Box
						onClick={() => setLocationOpen(true)}
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: 0.5,
							pl: 1.75,
							ml: 0.5,
							borderLeft: `1px solid ${C.line}`,
							height: 28,
							cursor: 'pointer',
							flexShrink: 0,
							userSelect: 'none',
						}}
					>
						<LocationOnIcon sx={{ fontSize: 16, color: C.teal, flexShrink: 0 }} />
						<Typography noWrap sx={{ fontSize: 13, fontWeight: 600, color: C.dark, maxWidth: 160 }}>
							{pickedLocation}
						</Typography>
						<KeyboardArrowDownIcon sx={{ fontSize: 16, color: C.dark }} />
					</Box>
				) : null}
				{showButton ? (
					<ButtonBase
						aria-label="Search"
						onClick={() => {
							setOpen(false)
							onSubmit()
						}}
						sx={{
							bgcolor: C.teal,
							color: '#fff',
							height: 36,
							px: 2.75,
							ml: 0.5,
							mr: -0.75,
							borderRadius: '9px',
							flexShrink: 0,
							fontSize: 14,
							fontWeight: 800,
							'&:hover': { bgcolor: '#245E60' },
						}}
					>
						Search
					</ButtonBase>
				) : null}
			</Box>
			{showLocation ? (
				<LocationPickerModal
					open={locationOpen}
					selected={pickedLocation}
					onClose={() => setLocationOpen(false)}
					onSelect={setPickedLocation}
				/>
			) : null}

			{showList ? (
				<Box
					role="listbox"
					sx={{
						position: 'absolute',
						top: 'calc(100% + 6px)',
						left: 0,
						right: 0,
						zIndex: 30,
						maxHeight: 380,
						overflowY: 'auto',
						bgcolor: '#fff',
						border: `1px solid ${C.line}`,
						borderRadius: '12px',
						boxShadow: '0 14px 40px rgba(18,55,62,0.16)',
						pb: 1,
						textAlign: 'left',
					}}
				>
					{rows.length === 0 ? (
						<Typography sx={{ px: 2, py: 2, fontSize: 13, color: C.muted }}>
							No match for “{q}”. Press Search to look through everything.
						</Typography>
					) : null}
					{rows.some((r) => r.kind === 'item') ? (
						<SectionLabel>{mode === 'lab' ? 'LAB TESTS' : 'CARE AT HOME'}</SectionLabel>
					) : null}
					{rows.filter((r) => r.kind === 'item').map(renderRow)}
					{specialityRows.length ? <SectionLabel>SPECIALITIES</SectionLabel> : null}
					{specialityRows.map(renderRow)}
					{doctorRows.length ? <SectionLabel>DOCTORS</SectionLabel> : null}
					{doctorRows.map(renderRow)}
					{symptomRows.length ? <SectionLabel>SYMPTOMS</SectionLabel> : null}
					{symptomRows.map(renderRow)}
				</Box>
			) : null}
		</Box>
	)
}

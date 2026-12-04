// src/features/doctor/search/DoctorSearchPage.tsx
//
// Find doctors: hero with the search box, the filter card and the doctor rows. Every filter is a parameter of the search endpoint (see
// doctorSearchFilters.ts), so the server returns the filtered list; it is loaded lazily, the next batch when the end of the list scrolls
// into view.
import { useState, useEffect, useMemo, useRef, type ChangeEvent, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Box } from '@mui/material'
import DoctorResultCard from './components/DoctorResultCard'
import SearchFilters from './components/SearchFilters'
import {
	DEFAULT_FILTERS,
	DEFAULT_SORT,
	filtersFromUrl,
	filtersToParams,
	filtersToUrl,
	hasActiveFilters,
	isSortKey,
	sortDoctors,
	SORT_OPTIONS,
	type FilterState,
	type SortKey,
} from './doctorSearchFilters'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import DeskButton from '../../../components/common/Button/DeskButton'
import VoiceMicButton from '../../../components/common/Voice/VoiceMicButton'
import AppSkeleton from '../../../components/common/Skeleton/AppSkeleton'
import AppSelect from '../../../components/common/Select/AppSelect'
import { ROUTES } from '../../../constants/routes'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { BOOKING_CARD } from '../../booking/bookingStyles'
import type { DoctorSearchItem } from '../../../types/doctor-search'
import { getDoctors } from '../doctorService'
import { getBrowserPosition } from '../../../hooks/useCurrentLocation'

const LIMIT = 10

// Bangalore: used when the browser cannot, or may not, tell where the user is.
const DEFAULT_LOCATION = { latitude: 12.9716, longitude: 77.5946 }

type Coordinates = { latitude: number; longitude: number }

type Located = {
	coords: Coordinates
	/** false: not found for now (timed out, unavailable), so ask again next time */ final: boolean
}

/**
 * The user's position, or the default one. The page asks ONCE per visit (see `locationRef`): asking again for every page would make
 * each page wait for a fresh GPS fix, up to the 10 s timeout. A fix younger than 5 minutes is reused by the browser itself.
 * An answer that is only a fallback because the lookup TIMED OUT (the permission prompt still open) or was unavailable is not
 * `final`: the page asks again on the next request, so allowing location later is picked up. A refusal (or no support) is final.
 */
function resolveLocation(): Promise<Located> {
	return getBrowserPosition({ enableHighAccuracy: true, timeout: 10000, maximumAge: 5 * 60 * 1000 }).then(
		(here): Located => {
			if (here.coords) return { coords: here.coords, final: true }
			console.warn('Geolocation is unavailable or was refused, using default coordinates.')
			return { coords: DEFAULT_LOCATION, final: here.unsupported || here.denied }
		}
	)
}

const linkSx = { color: DESK.primary, fontWeight: 700, textDecoration: 'none' } as const

export default function DoctorSearchPage() {
	const [searchParams, setSearchParams] = useSearchParams()
	const isNearby = searchParams.get('nearby') === 'true'

	// ── URL-persisted state ────────────────────────────────────────────────
	const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '')
	// What is typed in the box. It becomes `searchQuery` (and so a request) 300 ms after the last keystroke, or at once on Search / Enter.
	const [searchInput, setSearchInput] = useState(searchQuery)
	const [sortBy, setSortBy] = useState<SortKey>(() => {
		const saved = searchParams.get('sort')
		return isSortKey(saved) ? saved : DEFAULT_SORT
	})
	const [filters, setFilters] = useState<FilterState>(() => filtersFromUrl(searchParams))
	// the batch asked for: 1 first, then one more each time the end of the list comes into view
	const [page, setPage] = useState(1)

	// "Nearest first" is ordered by the server, before paging, so it holds across every page
	const nearestFirst = sortBy === 'near'

	// Label for the active-speciality chip: comes from the URL, no separate API call
	const specialityLabel = searchParams.get('speciality_label') || ''

	// ── Data state ─────────────────────────────────────────────────────────
	const [doctors, setDoctors] = useState<DoctorSearchItem[]>([])
	const [hasMore, setHasMore] = useState(false)
	const [loading, setLoading] = useState(true)
	const [loadingMore, setLoadingMore] = useState(false)
	// a batch after the first failed: the doctors already shown stay, with a "Try again" under them
	const [loadMoreError, setLoadMoreError] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const [retryKey, setRetryKey] = useState(0)
	const locationRef = useRef<Promise<Located> | null>(null)

	// A change of search, filter or sort starts again from the first batch.
	const restart = (change: () => void) => {
		change()
		setError(null)
		setPage(1)
	}

	// ── Search box: ask the server after the typing stops, not on every key ─
	useEffect(() => {
		if (searchInput.trim() === searchQuery.trim()) return
		const timer = window.setTimeout(() => {
			setError(null)
			setSearchQuery(searchInput)
			setPage(1)
		}, 300)
		return () => window.clearTimeout(timer)
	}, [searchInput, searchQuery])

	// ── Sync URL params ────────────────────────────────────────────────────
	useEffect(() => {
		const next = new URLSearchParams()
		if (searchQuery.trim()) next.set('search', searchQuery.trim())
		filtersToUrl(filters, next)
		if (specialityLabel) next.set('speciality_label', specialityLabel)
		if (sortBy !== DEFAULT_SORT) next.set('sort', sortBy)
		if (isNearby) next.set('nearby', 'true')
		setSearchParams(next, { replace: true })
	}, [filters, searchQuery, sortBy, specialityLabel, setSearchParams, isNearby])

	// ── Fetch a batch ──────────────────────────────────────────────────────
	useEffect(() => {
		let active = true
		const controller = new AbortController()
		const fetchDoctors = async () => {
			const first = page === 1
			if (first) {
				setLoading(true)
				setDoctors([])
				setError(null)
				setLoadMoreError(false)
			} else {
				setLoadingMore(true)
				setLoadMoreError(false)
			}
			try {
				if (!locationRef.current) locationRef.current = resolveLocation()
				const located = await locationRef.current
				if (!located.final) locationRef.current = null // a fallback for now: the next request asks again
				const { latitude, longitude } = located.coords
				sessionStorage.setItem('user_lat', latitude.toString())
				sessionStorage.setItem('user_lon', longitude.toString())
				if (!active) return

				const res = await getDoctors(
					{
						...filtersToParams(filters),
						page,
						limit: LIMIT,
						include_slots: true,
						search: searchQuery.trim() || undefined,
						// only "Nearest first" is ordered by the server, before paging; the other orders sort the page below
						sort: nearestFirst ? 'nearest' : undefined,
						latitude,
						longitude,
						...(isNearby ? { nearby: true } : {}),
					},
					controller.signal
				)
				if (!active) return
				const meta = res.meta ?? {
					total: res.total ?? res.data.length,
					page: res.page ?? page,
					limit: res.limit ?? LIMIT,
					pages: res.pages ?? Math.max(1, Math.ceil((res.total ?? res.data.length) / (res.limit ?? LIMIT))),
				}
				// a doctor is shown once, even when the list changed between two requests
				setDoctors((prev) => {
					if (first) return res.data
					const seen = new Set(prev.map((d) => d.id))
					return [...prev, ...res.data.filter((d) => !seen.has(d.id))]
				})
				setHasMore(meta.page < meta.pages)
			} catch (err) {
				console.error(err)
				if (!active) return
				if (first) {
					setHasMore(false)
					setError('Failed to load doctors')
				} else {
					setLoadMoreError(true) // keep what is on screen: a failed batch must not wipe the list
				}
			} finally {
				if (active) {
					setLoading(false)
					setLoadingMore(false)
				}
			}
		}
		void fetchDoctors()
		return () => {
			active = false
			controller.abort()
		}
	}, [filters, page, searchQuery, nearestFirst, isNearby, retryKey])

	const sortedDoctors = useMemo(
		() => sortDoctors(doctors, sortBy, filters.consultationType),
		[doctors, sortBy, filters.consultationType]
	)

	// The next batch is asked for when the marker under the list comes within 400 px of the screen. The observer is made again after
	// every batch, because an observer only reports changes: on a tall screen the marker can still be in view once a batch was added.
	const sentinelRef = useRef<HTMLDivElement | null>(null)
	useEffect(() => {
		const node = sentinelRef.current
		if (!node || !hasMore || loading || loadingMore || loadMoreError) return
		const observer = new IntersectionObserver(
			(entries) => {
				if (!entries[0].isIntersecting) return
				observer.disconnect() // one request per observer: the batch that arrives makes the next one
				setPage((prev) => prev + 1)
			},
			{ rootMargin: '0px 0px 400px 0px' }
		)
		observer.observe(node)
		return () => observer.disconnect()
	}, [hasMore, loading, loadingMore, loadMoreError, doctors.length])

	const dropSpeciality = () => {
		const next = new URLSearchParams(searchParams)
		next.delete('speciality_id')
		next.delete('speciality_label')
		setSearchParams(next, { replace: true })
	}

	const hasFilters = hasActiveFilters(filters)
	const clearFilters = () =>
		restart(() => {
			setFilters(DEFAULT_FILTERS)
			if (filters.speciality) dropSpeciality()
		})

	const commitSearch = (event?: FormEvent) => {
		event?.preventDefault()
		restart(() => setSearchQuery(searchInput))
	}

	const title = specialityLabel ? `${specialityLabel} doctors` : isNearby ? 'Doctors near you' : 'Find doctors'
	const subtitle = 'Clinic visits and video consults'

	return (
		<Box sx={{ bgcolor: DESK.page, color: DESK.ink, minHeight: 'calc(100vh - 64px)' }}>
			{/* Hero: breadcrumb, title and the search box */}
			<Box
				component="section"
				sx={{ background: `linear-gradient(180deg, ${DESK.primarySoft} 0%, ${DESK.page} 100%)` }}
			>
				<Box
					sx={{
						maxWidth: 1240,
						mx: 'auto',
						px: '24px',
						boxSizing: 'border-box',
						pt: '26px',
						pb: '34px',
						display: 'flex',
						flexDirection: { xs: 'column', md: 'row' },
						alignItems: { md: 'flex-end' },
						justifyContent: 'space-between',
						gap: '20px 40px',
					}}
				>
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
						<Box component="nav" aria-label="Breadcrumb" sx={{ fontSize: 13, color: DESK.muted }}>
							<Box component={Link} to={ROUTES.PORTAL.HOME} sx={linkSx}>
								Home
							</Box>{' '}
							/{' '}
							{specialityLabel ? (
								<>
									<Box component={Link} to={ROUTES.DOCTORS.SEARCH} sx={linkSx}>
										Find doctors
									</Box>{' '}
									/ <span>{specialityLabel}</span>
								</>
							) : (
								<span>Find doctors</span>
							)}
						</Box>
						<Box
							component="h1"
							sx={{ m: 0, fontSize: 38, lineHeight: '46px', fontWeight: 800, letterSpacing: '-0.02em' }}
						>
							{title}
						</Box>
						<Box component="span" sx={{ fontSize: 16, color: DESK.muted }}>
							{subtitle}
						</Box>
					</Box>
					<Box
						component="form"
						role="search"
						onSubmit={commitSearch}
						sx={{
							width: { xs: '100%', md: 612 },
							maxWidth: '100%',
							flexShrink: 0,
							height: 62,
							boxSizing: 'border-box',
							pl: '18px',
							pr: '8px',
							borderRadius: '16px',
							bgcolor: DESK.raised,
							boxShadow: '0 6px 20px #12373E1A',
							display: 'flex',
							alignItems: 'center',
							gap: '10px',
						}}
					>
						<Box component="span" sx={{ display: 'flex', color: DESK.muted }}>
							<DeskIcon d={DESK_ICONS.search} size={20} />
						</Box>
						<Box
							component="input"
							type="search"
							value={searchInput}
							onChange={(e: ChangeEvent<HTMLInputElement>) => setSearchInput(e.target.value)}
							placeholder="Search by doctor name, speciality, clinic..."
							aria-label="Search doctors"
							sx={{
								flexGrow: 1,
								minWidth: 0,
								height: 48,
								border: 0,
								outline: 0,
								bgcolor: 'transparent',
								fontFamily: 'inherit',
								fontSize: 17,
								fontWeight: 600,
								color: DESK.ink,
								'&::placeholder': { color: DESK.faint, fontWeight: 400 },
								'&::-webkit-search-cancel-button': { display: 'none' },
							}}
						/>
						<VoiceMicButton
							onResult={(text) =>
								restart(() => {
									setSearchInput(text)
									setSearchQuery(text)
								})
							}
						/>
						<Box
							component="button"
							type="submit"
							sx={{
								height: 46,
								px: '24px',
								border: 0,
								borderRadius: '12px',
								bgcolor: DESK.primary,
								color: '#FFFFFF',
								fontFamily: 'inherit',
								fontSize: 16,
								fontWeight: 800,
								cursor: 'pointer',
							}}
						>
							Search
						</Box>
					</Box>
				</Box>
			</Box>

			<Box sx={{ px: '24px' }}>
				<Box
					sx={{
						maxWidth: 1240,
						mx: 'auto',
						pt: '6px',
						pb: '56px',
						display: 'flex',
						flexDirection: { xs: 'column', lg: 'row' },
						gap: '26px',
						alignItems: { xs: 'stretch', lg: 'flex-start' },
					}}
				>
					{/* LEFT: Filters */}
					{/* top: 64px navbar + 20px gap */}
					<Box sx={{ position: { lg: 'sticky' }, top: { lg: 84 }, flexShrink: 0 }}>
						<SearchFilters
							filters={filters}
							hasFilters={hasFilters}
							onClear={clearFilters}
							onChange={(next) => restart(() => setFilters(next))}
						/>
					</Box>

					{/* RIGHT: Results */}
					<Box
						component="section"
						sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}
					>
						<Box
							sx={{
								display: 'flex',
								alignItems: 'center',
								gap: '12px',
								justifyContent: 'flex-end',
								flexWrap: 'wrap',
							}}
						>
							{filters.speciality && specialityLabel ? (
								<Box
									component="button"
									type="button"
									onClick={() =>
										restart(() => {
											setFilters((prev) => ({ ...prev, speciality: '' }))
											dropSpeciality()
										})
									}
									sx={{
										mr: 'auto',
										height: 32,
										pl: '12px',
										pr: '10px',
										borderRadius: '9999px',
										border: `1.5px solid ${DESK.primary}`,
										bgcolor: DESK.primaryTint,
										color: DESK.primary,
										fontFamily: 'inherit',
										fontSize: 13,
										fontWeight: 700,
										display: 'flex',
										alignItems: 'center',
										gap: '6px',
										cursor: 'pointer',
									}}
								>
									{specialityLabel}
									<DeskIcon d={DESK_ICONS.close} size={13} strokeWidth={2.6} />
								</Box>
							) : null}
							<Box
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: '10px',
									fontSize: 15,
									color: DESK.muted,
								}}
							>
								Sort by
								<Box sx={{ width: 190 }}>
									<AppSelect
										value={sortBy}
										onChange={(e) => restart(() => setSortBy(e.target.value as SortKey))}
										options={SORT_OPTIONS}
									/>
								</Box>
							</Box>
						</Box>

						{loading ? (
							<Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
								{[0, 1, 2, 3].map((i) => (
									<AppSkeleton
										key={i}
										height={190}
										sx={{ borderRadius: '18px', transform: 'none' }}
									/>
								))}
							</Box>
						) : error ? (
							<Box
								sx={{
									...BOOKING_CARD,
									p: '32px 24px',
									textAlign: 'center',
									display: 'flex',
									flexDirection: 'column',
									alignItems: 'center',
									gap: '10px',
								}}
							>
								<Box component="b" sx={{ fontSize: 18 }}>
									We could not load the doctors
								</Box>
								<Box component="span" sx={{ fontSize: 14, color: DESK.muted }}>
									{error}
								</Box>
								<Box sx={{ width: 160 }}>
									<DeskButton
										label="Try again"
										kind="primary"
										onClick={() => setRetryKey((k) => k + 1)}
									/>
								</Box>
							</Box>
						) : doctors.length > 0 ? (
							<>
								<Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
									{sortedDoctors.map((doctor, i) => (
										<DoctorResultCard
											key={doctor.id}
											doctor={doctor}
											mode={filters.consultationType}
											index={i}
										/>
									))}
								</Box>

								<Box ref={sentinelRef} sx={{ height: 24 }} />

								{loadingMore ? (
									<Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
										{[0, 1].map((i) => (
											<AppSkeleton
												key={i}
												height={190}
												sx={{ borderRadius: '18px', transform: 'none' }}
											/>
										))}
									</Box>
								) : null}

								{loadMoreError ? (
									<Box
										sx={{
											textAlign: 'center',
											py: 2,
											display: 'flex',
											flexDirection: 'column',
											alignItems: 'center',
											gap: '8px',
										}}
									>
										<Box component="span" sx={{ fontSize: 14, color: DESK.danger }}>
											Couldn't load more doctors.
										</Box>
										<Box sx={{ width: 160 }}>
											<DeskButton
												label="Try again"
												kind="secondary"
												onClick={() => setRetryKey((k) => k + 1)}
											/>
										</Box>
									</Box>
								) : null}
							</>
						) : (
							<Box
								sx={{
									...BOOKING_CARD,
									borderStyle: 'dashed',
									p: '48px 24px',
									textAlign: 'center',
									display: 'flex',
									flexDirection: 'column',
									alignItems: 'center',
									gap: '8px',
								}}
							>
								<Box component="b" sx={{ fontSize: 18 }}>
									No doctors found
								</Box>
								<Box component="span" sx={{ fontSize: 14, color: DESK.muted }}>
									Try adjusting your search or filters
								</Box>
								{hasFilters ? (
									<Box sx={{ mt: '6px', width: 220 }}>
										<DeskButton label="Clear filters" kind="secondary" onClick={clearFilters} />
									</Box>
								) : null}
							</Box>
						)}
					</Box>
				</Box>
			</Box>
		</Box>
	)
}

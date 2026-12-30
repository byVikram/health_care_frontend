// "Find ICU beds": the verified hospitals near the patient with their free beds, by bed type and distance.
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import { Box } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import Breadcrumbs from '../../../components/common/Breadcrumbs/Breadcrumbs'
import FilterSheet from '../../../components/common/FilterSheet/FilterSheet'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import AppSelect from '../../../components/common/Select/AppSelect'
import VoiceMicButton from '../../../components/common/Voice/VoiceMicButton'
import { USER_ROLES } from '../../../constants/constants'
import { ROUTES } from '../../../constants/routes'
import { useAuth } from '../../../hooks/useAuth'
import { fetchIcuHospitals } from '../../../services/icuService'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { Card, CardTitle } from '../IcuParts'
import BedMap from './BedMap'
import HospitalCard from './HospitalCard'
import { HospitalCardSkeleton, MapCardSkeleton } from '../IcuSkeletons'
import { BED_FILTERS, isOpen, SORT_OPTIONS, sortHospitals, type BedFilter, type SortKey } from './listing'
import { AmbulanceBanner, ErrorBox, TealHero } from './PatientParts'
import { PAGE_WIDTH } from './patientShared'
import { useLiveData } from './useLiveData'
import { usePosition } from './usePosition'

const DISTANCES = [5, 10, 25]
// no distance limit until the person picks one
const DEFAULT_RADIUS: number | null = null

const TRUST = [
	{ icon: DESK_ICONS.shield, label: 'Verified hospitals' },
	{ icon: DESK_ICONS.clock, label: 'Beds updated by each hospital' },
	{ icon: DESK_ICONS.phone, label: 'Call the hospital directly' },
]

const headingSx = { fontSize: 12, fontWeight: 800, color: DESK.muted, letterSpacing: '0.05em', mb: '8px' } as const

export default function IcuSearchPage() {
	const { role } = useAuth()
	const position = usePosition()
	const [text, setText] = useState('')
	const [search, setSearch] = useState('')
	const [filter, setFilter] = useState<BedFilter>('all')
	const [radius, setRadius] = useState<number | null>(DEFAULT_RADIUS)
	const [onlyAccepting, setOnlyAccepting] = useState(true)
	const [sort, setSort] = useState<SortKey>('nearest')

	useEffect(() => {
		const timer = window.setTimeout(() => setSearch(text), 350)
		return () => window.clearTimeout(timer)
	}, [text])

	const load = useCallback(
		() => fetchIcuHospitals({ search, lat: position?.latitude, lng: position?.longitude, radiusKm: radius }),
		[search, position, radius]
	)
	const { data, error, retry } = useLiveData(load, position !== undefined, 'We could not load the hospitals.')

	// open to visitors who are not logged in; only a logged-in non-patient (doctor, admin...) is sent away
	if (role && role !== USER_ROLES.PATIENT) return <Navigate to={ROUTES.ROOT} replace />

	// how many filters differ from how the page opens; distance counts only when it is in use
	const activeCount =
		(filter !== 'all' ? 1 : 0) + (position && radius !== DEFAULT_RADIUS ? 1 : 0) + (onlyAccepting ? 0 : 1)
	const clearFilters = () => {
		setFilter('all')
		setRadius(DEFAULT_RADIUS)
		setOnlyAccepting(true)
	}

	const all = data ?? []
	const listed = onlyAccepting ? all.filter((h) => h.accepting_admissions) : all
	const open = sortHospitals(
		listed.filter((h) => isOpen(h, filter)),
		sort,
		filter
	)
	const closed = listed.filter((h) => !isOpen(h, filter))
	const countFor = (value: BedFilter) => listed.filter((h) => isOpen(h, value)).length

	return (
		<Box sx={{ bgcolor: DESK.page, color: DESK.ink, pb: '40px' }}>
			<TealHero>
				<Box sx={{ '& nav, & nav a, & nav b': { color: DESK.raised } }}>
					<Breadcrumbs items={[{ label: 'Find ICU beds' }]} />
				</Box>
				<Box component="h1" sx={{ m: '10px 0 6px', fontSize: { xs: 26, md: 34 }, fontWeight: 800 }}>
					Find ICU beds near you
				</Box>
				<Box sx={{ color: '#D7ECEA' }}>
					See which hospitals have ICU beds free right now, then call their ICU helpdesk to confirm.
				</Box>
				<Box
					sx={{
						mt: '18px',
						maxWidth: 810,
						display: 'flex',
						alignItems: 'center',
						gap: '12px',
						px: '18px',
						height: 58,
						bgcolor: DESK.raised,
						borderRadius: '14px',
						color: DESK.muted,
					}}
				>
					<DeskIcon d={DESK_ICONS.search} size={20} />
					<Box
						component="input"
						type="search"
						aria-label="Search a hospital or bed type"
						placeholder="Search a hospital or bed type, like 'NICU' or 'Cardiac ICU'"
						value={text}
						maxLength={100}
						onChange={(e: React.ChangeEvent<HTMLInputElement>) => setText(e.target.value)}
						sx={{
							flex: 1,
							minWidth: 0,
							border: 0,
							outline: 0,
							font: 'inherit',
							fontSize: 15,
							color: DESK.ink,
						}}
					/>
					<VoiceMicButton onResult={setText} size="medium" color={DESK.primary} />
				</Box>
				<Box sx={{ mt: '16px', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
					{TRUST.map((t) => (
						<Box
							key={t.label}
							sx={{
								display: 'flex',
								alignItems: 'center',
								gap: '8px',
								px: '14px',
								py: '9px',
								borderRadius: '999px',
								bgcolor: '#FFFFFF1A',
								border: '1px solid #FFFFFF26',
								fontSize: 13,
								fontWeight: 800,
							}}
						>
							<DeskIcon d={t.icon} size={15} /> {t.label}
						</Box>
					))}
				</Box>
			</TealHero>

			<Box sx={{ ...PAGE_WIDTH, pt: '20px' }}>
				<AmbulanceBanner />
				<Box
					sx={{
						mt: '20px',
						display: 'grid',
						gridTemplateColumns: { xs: '1fr', lg: '244px minmax(0, 1fr) 280px' },
						gap: '24px',
						alignItems: 'start',
					}}
				>
					<Box sx={{ minWidth: 0 }}>
						<FilterSheet activeCount={activeCount} desktopSx={{ p: '18px 20px' }}>
							<Box sx={{ display: 'flex', alignItems: 'center', mb: '14px', py: { xs: '10px', lg: 0 } }}>
								<Box
									component="b"
									sx={{
										flexGrow: 1,
										fontSize: 18,
										display: 'flex',
										alignItems: 'center',
										gap: '8px',
									}}
								>
									<TuneRoundedIcon sx={{ fontSize: 22 }} />
									Filters
								</Box>
								{activeCount > 0 && (
									<Box
										component="button"
										type="button"
										onClick={clearFilters}
										sx={{
											border: 0,
											p: 0,
											bgcolor: 'transparent',
											color: DESK.primary,
											fontFamily: 'inherit',
											fontSize: 14,
											fontWeight: 800,
											cursor: 'pointer',
										}}
									>
										Clear all
									</Box>
								)}
							</Box>
							<Box sx={headingSx}>BED TYPE</Box>
							<Box sx={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
								{BED_FILTERS.map((option) => {
									const on = filter === option.value
									return (
										<Box
											key={option.value}
											component="button"
											type="button"
											aria-pressed={on}
											onClick={() => setFilter(option.value)}
											sx={{
												display: 'flex',
												justifyContent: 'space-between',
												alignItems: 'center',
												minHeight: 44,
												px: '14px',
												borderRadius: '10px',
												border: `1px solid ${on ? DESK.primary : 'transparent'}`,
												bgcolor: on ? DESK.primarySoft : 'transparent',
												color: on ? DESK.primary : DESK.ink,
												font: 'inherit',
												fontSize: 14,
												fontWeight: on ? 800 : 500,
												textAlign: 'left',
												cursor: 'pointer',
											}}
										>
											{option.label}
											<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
												{countFor(option.value)}
											</Box>
										</Box>
									)
								})}
							</Box>

							<Box sx={{ mt: '16px', pt: '16px', borderTop: `1px solid ${DESK.lineSoft}` }}>
								<Box sx={headingSx}>DISTANCE</Box>
								{position === null ? (
									<Box sx={{ fontSize: 13, color: DESK.muted }}>
										Allow location access in your browser to see distances.
									</Box>
								) : (
									<Box sx={{ display: 'flex', gap: '8px' }}>
										{DISTANCES.map((km) => (
											<Box
												key={km}
												component="button"
												type="button"
												aria-pressed={radius === km}
												onClick={() => setRadius(radius === km ? null : km)}
												sx={{
													flex: 1,
													height: 40,
													borderRadius: '999px',
													border: `1px solid ${radius === km ? DESK.primary : DESK.lineStrong}`,
													bgcolor: radius === km ? DESK.primarySoft : DESK.raised,
													color: radius === km ? DESK.primary : DESK.ink,
													font: 'inherit',
													fontSize: 13,
													fontWeight: 800,
													cursor: 'pointer',
												}}
											>
												{km} km
											</Box>
										))}
									</Box>
								)}
							</Box>

							<Box
								component="label"
								sx={{ mt: '16px', display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: 14 }}
							>
								<input
									type="checkbox"
									checked={onlyAccepting}
									onChange={(e) => setOnlyAccepting(e.target.checked)}
									style={{ accentColor: DESK.primary, width: 16, height: 16, marginTop: 2 }}
								/>
								Only hospitals accepting admissions
							</Box>
						</FilterSheet>
					</Box>

					<Box sx={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
						<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
							<Box component="h2" sx={{ m: 0, flexGrow: 1, fontSize: 21, fontWeight: 800 }}>
								{data
									? `${open.length} hospital${open.length === 1 ? '' : 's'} with ICU beds free`
									: 'Hospitals'}
							</Box>
							<Box sx={{ width: 210 }}>
								<AppSelect
									fullWidth
									size="small"
									value={sort}
									options={SORT_OPTIONS.map((o) => ({ value: o.value, label: `Sort: ${o.label}` }))}
									onChange={(e) => setSort(e.target.value as SortKey)}
								/>
							</Box>
						</Box>

						{error && <ErrorBox message={error} onRetry={retry} />}
						{!data && !error && (
							<>
								<HospitalCardSkeleton />
								<HospitalCardSkeleton />
								<HospitalCardSkeleton />
							</>
						)}
						{data && listed.length === 0 && (
							<Card sx={{ textAlign: 'center' }}>
								<CardTitle>No hospitals found</CardTitle>
								<Box sx={{ mt: '6px', color: DESK.muted }}>
									{position ? 'Try a longer distance or another search.' : 'Try another search.'}
								</Box>
							</Card>
						)}
						{open.map((h) => (
							<HospitalCard key={h.id} hospital={h} filter={filter} />
						))}
						{closed.length > 0 && (
							<>
								<Box sx={{ mt: '8px', fontWeight: 800, color: DESK.muted }}>
									Full or not taking admissions
								</Box>
								{closed.map((h) => (
									<HospitalCard key={h.id} hospital={h} filter={filter} />
								))}
							</>
						)}
					</Box>

					<Box
						sx={{
							display: 'flex',
							flexDirection: 'column',
							gap: '18px',
							minWidth: 0,
						}}
					>
						{!data && !error ? (
							<MapCardSkeleton />
						) : (
							<BedMap hospitals={listed} filter={filter} position={position ?? null} />
						)}
						<Card sx={{ bgcolor: DESK.primaryTint, boxShadow: 'none' }}>
							<Box sx={{ fontWeight: 800 }}>Before you travel</Box>
							<Box sx={{ mt: '6px', fontSize: 13, color: DESK.inkSoft }}>
								Bed counts are shared by each hospital and can change quickly. Always call to confirm a
								bed is free before you set out.
							</Box>
						</Card>
					</Box>
				</Box>
			</Box>
		</Box>
	)
}

// src/features/doctor/DoctorDetailPage.tsx
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Box, Typography } from '@mui/material'
// import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined'
// import PersonIcon from '@mui/icons-material/Person'
import DoctorProfileCard from './components/DoctorProfileCard'
import ClinicSelect from '../../../components/common/ClinicSelect/ClinicSelect'
import PersonSelect from '../../../components/common/PersonSelect/PersonSelect'
import ReferredByBanner from '../../referrals/ReferredByBanner'
import { getPendingReferrals } from '../../../services/referralService'
import type { PendingReferral } from '../../../types/referral'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import Breadcrumbs from '../../../components/common/Breadcrumbs/Breadcrumbs'
import { ROUTES } from '../../../constants/routes'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { BOOKING_CARD, BOOKING_H2 as BASE_H2 } from '../../booking/bookingStyles'
import { formatINR } from '../../../utils/Utils'
// import AppointmentTypeSelector from './components/AppointmentTypeSelector'
import DateSlotPicker, { type SlotGroup, type TimeSlot } from '../../../components/common/DateSlotPicker/DateSlotPicker'
import PillToggle from '../../../components/common/PillToggle/PillToggle'
import DeskButton from '../../../components/common/Button/DeskButton'
import { useLoginPrompt } from '../../../components/common/AuthModal/useLoginPrompt'

import type { AppointmentType } from '../../../types/doctor'
import type { DoctorDetailData, DoctorDetailHospital } from '../../../types/doctor-detail'
import { getDoctorAvailability } from '../doctorService'
import { loadDoctorDetail } from './loadDoctorDetail'
import {
	getBookingRestriction,
	getFreeFollowup,
	type BookingRestriction,
	type FreeFollowup,
} from '../../../services/appointmentService'
import AppSkeleton from '../../../components/common/Skeleton/AppSkeleton'
import ConsentForm from '../../appointments/components/ConsentForm'
import { useAuth } from '../../../hooks/useAuth'
import { BOOKING_WINDOW_DAYS } from '../../../constants/constants'
import { useFamilyMembers } from '../../../hooks/useFamilyMembers'
import type { AchievementCardData } from '../../../components/common/Card/AchievementCard'
import { EducationCard } from './components/ProfessionalDetailsSection'
import { daysLabel, normalizeAvailabilityByMode } from './doctorDetailHelpers'
import AchievementDetailsModal from '../../../components/common/Modal/AchievementDetailsModal'
import { buildS3Url } from '../../../utils/s3'

// An award medal (stroke path, 24x24)
const AWARD_ICON = 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 14l-1.5 7 5-3 5 3-1.5-7'

type DetailTab = 'about' | 'services' | 'clinics' | 'awards'
const TAB_ORDER: DetailTab[] = ['about', 'services', 'clinics', 'awards']

// The navbar is fixed (64px) and the tab bar sticks right under it, so a section scrolled to must clear both.
const NAVBAR_H = 64
const TAB_BAR_H = 56
// Section titles on this page are smaller than the shared 22px title
const BOOKING_H2 = { ...BASE_H2, fontSize: 17, lineHeight: '22px' } as const
const SECTION_TOP = NAVBAR_H + TAB_BAR_H + 8

/** 'HH:MM' (24 hour) as '6:30 PM'. */
const timeLabel = (hhmm: string) => {
	const [h, m] = hhmm.split(':').map(Number)
	if (Number.isNaN(h)) return hhmm
	return `${h % 12 === 0 ? 12 : h % 12}:${String(m || 0).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}

/** The line under a person's name: "You", or "Father · 68" (the relation and, when it is known, the age). */
const personNote = (p: { relationship: string; age: string | number }) =>
	p.relationship === 'Self'
		? 'You'
		: [p.relationship, p.age !== '' ? p.age : ''].filter((x) => x !== '').join(' \u00B7 ')

export default function DoctorDetailPage() {
	const [selectedHospital, setSelectedHospital] = useState('')
	// Video consults are switched off for now (the Video option of the toggle is disabled), so every link opens on a clinic visit,
	// also one with ?mode=video
	const [selectedType, setSelectedType] = useState<'clinic' | 'video'>('clinic')
	// A search card opens this page with the clinic, day and time that was pressed (?hospital=&date=&time=): they stay changeable here
	const [selectedDate, setSelectedDate] = useState(() => {
		const picked = new URLSearchParams(window.location.search).get('date')
		const match = picked && /^(\d{4})-(\d{2})-(\d{2})$/.exec(picked)
		if (!match) return new Date()
		const day = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
		const today = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())
		return day < today ? new Date() : day
	})
	const [selectedTime, setSelectedTime] = useState(
		() => new URLSearchParams(window.location.search).get('time') ?? ''
	)
	const [showFullAbout, setShowFullAbout] = useState(false)
	const [tab, setTab] = useState<DetailTab>('about')
	// Like the mobile profile: all sections sit on one page; the tabs jump to a section and follow the scroll.
	const sectionRefs = useRef<Record<DetailTab, HTMLElement | null>>({
		about: null,
		services: null,
		clinics: null,
		awards: null,
	})
	const jumpingRef = useRef(false)
	const jumpTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

	const handleTabClick = (next: DetailTab) => {
		setTab(next)
		// Ignore scroll events while the smooth scroll runs, so the highlight doesn't flicker through the tabs in between
		jumpingRef.current = true
		if (jumpTimeoutRef.current) clearTimeout(jumpTimeoutRef.current)
		jumpTimeoutRef.current = setTimeout(() => {
			jumpingRef.current = false
		}, 800)
		sectionRefs.current[next]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
	}
	const [selectedAchievement, setSelectedAchievement] = useState<AchievementCardData | null>(null)
	const [detailsModalOpen, setDetailsModalOpen] = useState(false)

	// Patient selection / Booking For state
	// The signed-in patient and their family members, from the backend (the account holder first). Choosing one only sets
	// who this appointment is for; it never changes who is signed in.
	const { members: patientProfiles } = useFamilyMembers()
	const [selectedPatientId, setSelectedPatientId] = useState<string>('')

	// Modals State

	const [consentOpen, setConsentOpen] = useState(false)

	const [doctorDetail, setDoctorDetail] = useState<DoctorDetailData | null>(null)
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)

	const [availableSlotGroups, setAvailableSlotGroups] = useState<SlotGroup[]>([])
	const [slotsLoading, setSlotsLoading] = useState(false)

	const { id } = useParams<{ id: string }>()
	const [searchParams] = useSearchParams()
	const referralId = searchParams.get('referral_id') ?? undefined

	const navigate = useNavigate()

	const { prompt: promptLogin, modal: loginModal } = useLoginPrompt('Login to book an appointment')
	const { accessToken, role } = useAuth()

	// Online booking can be paused for a patient (repeated missed appointments). Ask early, so they are told on this page and not after
	// picking a slot, accepting the consent and paying. A failed lookup is ignored: the server enforces the pause when booking.
	const [restriction, setRestriction] = useState<BookingRestriction | null>(null)
	useEffect(() => {
		if (!accessToken || role !== 'patient') {
			setRestriction(null)
			return
		}
		let active = true
		const load = async () => {
			try {
				const result = await getBookingRestriction()
				if (active) setRestriction(result)
			} catch {
				if (active) setRestriction(null)
			}
		}
		void load()
		return () => {
			active = false
		}
	}, [accessToken, role])

	// The open referrals made to THIS doctor (for the patient or a family member), so the page can say "Referred by Dr. X", pre-pick the
	// person it was made for and send the right referral with the booking. A failure shows no banner: the server still links the
	// person's open referral on its own.
	const [referrals, setReferrals] = useState<PendingReferral[]>([])
	useEffect(() => {
		if (!id || !accessToken || role !== 'patient') {
			setReferrals([])
			return
		}
		let active = true
		const load = async () => {
			try {
				const all = await getPendingReferrals()
				if (active) setReferrals(all.filter((r) => r.referred_doctor.id === id))
			} catch {
				if (active) setReferrals([])
			}
		}
		void load()
		return () => {
			active = false
		}
	}, [id, accessToken, role])

	// Coming from a referral (the notification or "Needs your action"): the person it was made for is already picked, once.
	const preselected = useRef(false)
	useEffect(() => {
		if (preselected.current || !referralId) return
		const referred = referrals.find((r) => r.id === referralId)
		if (!referred || !patientProfiles.some((p) => p.id === referred.patient.id)) return
		preselected.current = true
		setSelectedPatientId(referred.patient.id)
	}, [referralId, referrals, patientProfiles])

	// Scroll-spy: the active tab is the last section whose top has passed under the sticky tab bar (the last tab at the page bottom).
	const detailLoaded = !!doctorDetail
	useEffect(() => {
		if (!detailLoaded) return
		const onScroll = () => {
			if (jumpingRef.current) return
			let next: DetailTab = 'about'
			TAB_ORDER.forEach((key) => {
				const el = sectionRefs.current[key]
				if (el && el.getBoundingClientRect().top <= SECTION_TOP + 40) next = key
			})
			if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) next = 'awards'
			setTab((prev) => (prev === next ? prev : next))
		}
		window.addEventListener('scroll', onScroll, { passive: true })
		return () => {
			window.removeEventListener('scroll', onScroll)
			if (jumpTimeoutRef.current) clearTimeout(jumpTimeoutRef.current)
		}
	}, [detailLoaded])

	const selectedPatient = patientProfiles.find((p) => p.id === selectedPatientId) || patientProfiles[0]
	// The open referral to this doctor for the person being booked (never a family member's for the account holder, or the other way).
	const selectedReferral = referrals.find((r) => r.patient.id === selectedPatient?.id)

	const primaryHospital =
		doctorDetail?.hospitals.find((h) => h.is_primary) ||
		(doctorDetail?.hospitals.length ? doctorDetail.hospitals[0] : null)

	const selectedHospitalEntry =
		doctorDetail?.hospitals.find((h) => h.hospital.id === selectedHospital) || primaryHospital

	const appointmentTypes: AppointmentType[] = [
		{
			id: 'clinic',
			label: 'Clinic Visit',
			description: 'In-person consultation',
			price: Number(selectedHospitalEntry?.offline_consultation_fee) || 0,
			duration: 30,
		},
		{
			id: 'video',
			label: 'Video Call',
			description: 'Online consultation',
			price: Number(selectedHospitalEntry?.video_consultation_fee) || 0,
			duration: 30,
		},
	]

	useEffect(() => {
		if (!id) return
		let active = true
		const controller = new AbortController()

		const fetchDoctor = async () => {
			try {
				setLoading(true)
				setError(null)

				const res = await loadDoctorDetail(id, controller.signal)
				if (!active) return
				setDoctorDetail(res.data)
				if (res.data.hospitals && res.data.hospitals.length > 0) {
					const primaryHospitalData =
						res.data.hospitals.find((h: { is_primary: boolean }) => h.is_primary) || res.data.hospitals[0]
					const wanted = new URLSearchParams(window.location.search).get('hospital')
					const chosen =
						res.data.hospitals.find((h: { hospital: { id: string } }) => h.hospital.id === wanted) ??
						primaryHospitalData
					setSelectedHospital(chosen.hospital.id)
				}
			} catch (err) {
				console.error(err)
				if (!active) return
				setError('Failed to fetch doctor details')
			} finally {
				if (active) setLoading(false)
			}
		}

		fetchDoctor()
		return () => {
			active = false
			controller.abort()
		}
	}, [id])

	const formatDateForApi = (date: Date) => {
		const year = date.getFullYear()
		const month = String(date.getMonth() + 1).padStart(2, '0')
		const day = String(date.getDate()).padStart(2, '0')
		return `${year}-${month}-${day}`
	}

	// FREE FOLLOW-UP: a completed visit with this doctor at this clinic, inside the days the doctor chose, makes this visit free. Asked of
	// the server for this clinic, day and person (never a family member's visit for the account holder); the booking decides again.
	const [freeFollowup, setFreeFollowup] = useState<FreeFollowup | null>(null)
	const selectedDay = formatDateForApi(selectedDate)
	const patientApiId = selectedPatient && !selectedPatient.isSelf ? selectedPatient.id : undefined
	useEffect(() => {
		if (!id || !selectedHospital || !accessToken || role !== 'patient') {
			setFreeFollowup(null)
			return
		}
		setFreeFollowup(null) // the answer for the earlier date, clinic or person must not stay on screen while this one loads
		let active = true
		const load = async () => {
			try {
				const res = await getFreeFollowup({
					doctorId: id,
					hospitalId: selectedHospital,
					date: selectedDay,
					patientId: patientApiId,
				})
				if (active) setFreeFollowup(res.eligible ? res : null)
			} catch {
				if (active) setFreeFollowup(null)
			}
		}
		void load()
		return () => {
			active = false
		}
	}, [id, selectedHospital, selectedDay, patientApiId, accessToken, role])

	const formatTimeForApi = (timeLabel: string) => {
		const trimmed = timeLabel.trim().toUpperCase()
		const match = trimmed.match(/^(\d{1,2}):(\d{2})(AM|PM)$/)
		if (!match) return timeLabel
		const [, hText, mText, suffix] = match
		let hour = Number.parseInt(hText, 10)
		if (suffix === 'PM' && hour !== 12) hour += 12
		if (suffix === 'AM' && hour === 12) hour = 0
		return `${String(hour).padStart(2, '0')}:${mText}`
	}

	useEffect(() => {
		if (!id || !selectedHospital || !selectedDate) return
		let active = true

		const fetchAvailability = async () => {
			try {
				setSlotsLoading(true)
				const res = await getDoctorAvailability({
					doctor_id: id,
					hospital_id: selectedHospital,
					date: formatDateForApi(selectedDate),
				})
				if (!active) return
				const byMode = normalizeAvailabilityByMode(res)
				let filteredSlots = byMode[selectedType] ?? []

				// Hide expired, unbooked, available slots for the current day.
				// Booked slots continue to show for visibility/reference.
				const now = new Date()
				const isToday =
					selectedDate.getFullYear() === now.getFullYear() &&
					selectedDate.getMonth() === now.getMonth() &&
					selectedDate.getDate() === now.getDate()

				if (isToday) {
					const currentHour = now.getHours()
					const currentMinute = now.getMinutes()

					filteredSlots = filteredSlots
						.map((group) => ({
							...group,
							slots: group.slots.filter((slot) => {
								// Always keep booked slots visible
								if (slot.is_booked) return true
								// Only hide available (non-booked) slots that have passed
								const [hStr, mStr] = slot.start_time.split(':')
								const slotHour = parseInt(hStr, 10)
								const slotMinute = parseInt(mStr ?? '0', 10)
								// Keep the slot if its time has NOT yet passed
								return (
									slotHour > currentHour || (slotHour === currentHour && slotMinute > currentMinute)
								)
							}),
						}))
						// Remove groups that have no visible slots remaining
						.filter((group) => group.slots.length > 0)
				}

				setAvailableSlotGroups(filteredSlots)
				// A time chosen for another date, hospital or mode may not exist here: never book a slot the patient cannot see.
				const offered = new Set(
					filteredSlots.flatMap((group) =>
						group.slots.filter((s) => s.status === 'AVAILABLE').map((s) => s.start_time)
					)
				)
				setSelectedTime((current) => (current && offered.has(current) ? current : ''))
			} catch (err) {
				console.log(err)
				if (!active) return
				setAvailableSlotGroups([])
				setSelectedTime('')
			} finally {
				if (active) {
					setSlotsLoading(false)
				}
			}
		}

		fetchAvailability()
		return () => {
			active = false
		}
	}, [id, selectedHospital, selectedDate, selectedType])

	const availableSlotStrings: string[] = []
	if (Array.isArray(availableSlotGroups)) {
		availableSlotGroups.forEach((group) => {
			if (group.slots && Array.isArray(group.slots)) {
				group.slots.forEach((s: TimeSlot) => {
					if (s.status === 'AVAILABLE') {
						availableSlotStrings.push(s.start_time)
					}
				})
			}
		})
	}

	const resolvedSelectedTime = selectedTime

	// Booking needs a slot: the date, the time and, for a clinic visit, the hospital. Nothing is booked while the slots load or while
	// the patient's online booking is paused.
	const bookingPaused = restriction?.restricted === true
	const canBook = !!resolvedSelectedTime && !!selectedDate && !!selectedHospital && !slotsLoading && !bookingPaused

	if (error) {
		return (
			<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
				<Typography variant="h5" sx={{ color: 'error.main' }}>
					{error}
				</Typography>
			</Box>
		)
	}

	const cardSx = { ...BOOKING_CARD, borderRadius: '12px', p: '16px', display: 'flex', flexDirection: 'column', gap: '10px' } as const
	// The pill of the Treats card: Areas of expertise and Treatments & services use it too
	const chipSx = { height: 30, px: '12px', borderRadius: '9999px', border: `1px solid ${DESK.lineStrong}`, bgcolor: DESK.chip, fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center' } as const

	// One wrapper per tab: the scroll target, with room above it for the navbar and the sticky tab bar.
	const sectionProps = (key: DetailTab) => ({
		ref: (el: HTMLElement | null) => {
			sectionRefs.current[key] = el
		},
		sx: { scrollMarginTop: `${SECTION_TOP}px`, display: 'flex', flexDirection: 'column', gap: '12px' } as const,
	})

	const areasOfExpertise = doctorDetail?.additionalDetail?.areas_of_expertise ?? []
	const treatments = doctorDetail?.additionalDetail?.treatments ?? []
	const tabs: { id: DetailTab; label: string }[] = [
		{ id: 'about', label: 'About' },
		{ id: 'services', label: 'Services' },
		{ id: 'clinics', label: 'Clinics' },
		{ id: 'awards', label: 'Awards' },
	]

	const about = doctorDetail?.details?.about ?? ''
	const aboutText = showFullAbout || about.length <= 120 ? about : `${about.slice(0, 120).trimEnd()}…`

	const listedFee = appointmentTypes.find((t) => t.id === selectedType)?.price ?? 0
	const fee = freeFollowup ? 0 : listedFee
	const firstName = selectedPatient?.relationship === 'Self' ? 'you' : (selectedPatient?.name?.split(' ')[0] ?? 'you')
	const slotLine = resolvedSelectedTime
		? `${selectedDate.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · ${timeLabel(resolvedSelectedTime)}`
		: 'Pick a time slot'
	const clinicShort = (selectedHospitalEntry?.hospital?.name ?? '').split(',').pop()?.trim()
	const summaryWhere = selectedType === 'clinic' ? `Clinic visit · ${clinicShort ?? ''}` : 'Video consult'

	const mapsLink = (h: DoctorDetailHospital['hospital']) =>
		h.latitude && h.longitude
			? `https://www.google.com/maps/dir/?api=1&destination=${h.latitude},${h.longitude}`
			: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h.address || h.name)}`

	return (
		<Box sx={{ bgcolor: DESK.page, color: DESK.ink, minHeight: 'calc(100vh - 64px)', px: '24px' }}>
			<Box
				sx={{
					maxWidth: 1240,
					mx: 'auto',
					pt: '24px',
					pb: '56px',
					display: 'flex',
					flexDirection: 'column',
					gap: '16px',
				}}
			>
				<Breadcrumbs
					items={[
						{ label: 'Find doctors', to: ROUTES.DOCTORS.SEARCH },
						...(doctorDetail ? [{ label: doctorDetail.name }] : []),
					]}
				/>

				<Box
					sx={{
						display: 'flex',
						flexDirection: { xs: 'column', lg: 'row' },
						gap: '24px',
						alignItems: { xs: 'stretch', lg: 'flex-start' },
					}}
				>
					{/* -- LEFT COLUMN -- */}
					<Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>
						{loading ? (
							<>
								<AppSkeleton height={250} sx={{ borderRadius: '18px', transform: 'none' }} />
								<AppSkeleton height={48} sx={{ borderRadius: '14px', transform: 'none' }} />
								<AppSkeleton height={160} sx={{ borderRadius: '18px', transform: 'none' }} />
								<AppSkeleton height={160} sx={{ borderRadius: '18px', transform: 'none' }} />
							</>
						) : doctorDetail ? (
							<>
								<DoctorProfileCard doctor={doctorDetail} />

								{/* Sticky under the navbar, like the mobile profile's tab bar */}
								<Box
									role="tablist"
									aria-label="Doctor details"
									sx={{
										position: 'sticky',
										top: NAVBAR_H,
										zIndex: 10,
										height: TAB_BAR_H,
										boxSizing: 'border-box',
										display: 'flex',
										alignItems: 'center',
										flexWrap: 'nowrap',
										overflowX: 'auto',
										gap: '8px',
										bgcolor: DESK.page,
									}}
								>
									{tabs.map((t) => {
										const on = tab === t.id
										return (
											<Box
												key={t.id}
												component="button"
												type="button"
												role="tab"
												aria-selected={on}
												onClick={() => handleTabClick(t.id)}
												sx={{
													height: 38,
													minWidth: 90,
													flexShrink: 0,
													px: '16px',
													borderRadius: '12px',
													border: `1px solid ${on ? DESK.primary : DESK.cardLine}`,
													bgcolor: on ? DESK.primary : DESK.raised,
													color: on ? '#FFFFFF' : DESK.ink,
													fontFamily: 'inherit',
													fontSize: 13,
													fontWeight: 800,
													cursor: 'pointer',
												}}
											>
												{t.label}
											</Box>
										)
									})}
								</Box>

								<Box {...sectionProps('about')}>
									<>
										<Box component="section" sx={cardSx}>
											<Box component="h2" sx={BOOKING_H2}>
												About
											</Box>
											<Box sx={{ fontSize: 14, lineHeight: '22px', color: DESK.inkSoft }}>
												{aboutText}
												{(doctorDetail.details?.about?.length ?? 0) > 120 ? (
													<Box
														component="button"
														type="button"
														onClick={() => setShowFullAbout(!showFullAbout)}
														sx={{
															ml: '8px',
															p: 0,
															border: 0,
															bgcolor: 'transparent',
															color: DESK.primary,
															fontFamily: 'inherit',
															fontSize: 14,
															fontWeight: 800,
															cursor: 'pointer',
														}}
													>
														{showFullAbout ? 'Show less' : 'Read more'}
													</Box>
												) : null}
											</Box>
										</Box>
									</>
								</Box>

								<Box {...sectionProps('services')}>
									{areasOfExpertise.length === 0 && treatments.length === 0 ? (
										<Box component="section" sx={cardSx}>
											<Box component="h2" sx={BOOKING_H2}>
												Services
											</Box>
											<Box component="span" sx={{ fontSize: 12.5, color: DESK.muted }}>
												This doctor has not listed services yet.
											</Box>
										</Box>
									) : null}

									{areasOfExpertise.length > 0 ? (
										<Box component="section" sx={cardSx}>
											<Box component="h2" sx={BOOKING_H2}>
												Areas of expertise
											</Box>
											<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
												{areasOfExpertise.map((item) => (
													<Box key={item.id} component="span" sx={chipSx}>
														{item.label}
													</Box>
												))}
											</Box>
										</Box>
									) : null}

									{treatments.length > 0 ? (
										<Box component="section" sx={cardSx}>
											<Box component="h2" sx={BOOKING_H2}>
												Treatments &amp; services
											</Box>
											<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
												{treatments.map((item) => (
													<Box key={item.id} component="span" sx={chipSx}>
														{item.label}
													</Box>
												))}
											</Box>
										</Box>
									) : null}
								</Box>

								<Box {...sectionProps('clinics')}>
									<Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
										<Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '16px' }}>
											<Box component="h2" sx={BOOKING_H2}>
												Practises at
											</Box>
											{doctorDetail.hospitals.length > 0 ? (
												<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
													{doctorDetail.hospitals.length}{' '}
													{doctorDetail.hospitals.length === 1 ? 'clinic' : 'clinics'}
												</Box>
											) : null}
										</Box>
										{doctorDetail.hospitals.length === 0 ? (
											<Box component="section" sx={cardSx}>
												<Box component="span" sx={{ fontSize: 12.5, color: DESK.muted }}>
													No clinic details available.
												</Box>
											</Box>
										) : null}
										{doctorDetail.hospitals.map((h) => {
											const on = h.hospital.id === selectedHospital
											const days = daysLabel(h.available_days)
											const hours = [days, h.working_hours].filter(Boolean).join(' · ')
											const where = [
												h.hospital.address,
												h.hospital.distance && h.hospital.distance !== 'N/A'
													? h.hospital.distance.replace(' away', '')
													: '',
											]
												.filter(Boolean)
												.join(' · ')
											return (
												<Box
													key={h.id}
													component="article"
													onClick={() => setSelectedHospital(h.hospital.id)}
													sx={{
														...BOOKING_CARD, borderRadius: '12px',
														border: `1.5px solid ${on ? DESK.primary : DESK.cardLine}`,
														p: '12px 14px',
														display: 'flex',
														alignItems: 'center',
														gap: '12px',
														cursor: 'pointer',
													}}
												>
													<Box
														component="span"
														sx={{
															width: 38,
															height: 38,
															borderRadius: '12px',
															bgcolor: DESK.primarySoft,
															color: DESK.primary,
															display: 'flex',
															alignItems: 'center',
															justifyContent: 'center',
															flexShrink: 0,
														}}
													>
														<DeskIcon d={DESK_ICONS.clinic} size={22} />
													</Box>
													<Box
														sx={{
															flexGrow: 1,
															minWidth: 0,
															display: 'flex',
															flexDirection: 'column',
															gap: '4px',
														}}
													>
														<Box component="b" sx={{ fontSize: 14.5 }}>
															{h.hospital.name}
														</Box>
														{where ? (
															<Box
																component="span"
																sx={{ fontSize: 12.5, color: DESK.muted }}
															>
																{where}
															</Box>
														) : null}
														{hours ? (
															<Box component="b" sx={{ fontSize: 12.5 }}>
																{hours}
															</Box>
														) : null}
													</Box>
													<Box
														sx={{
															flexShrink: 0,
															display: 'flex',
															flexDirection: 'column',
															alignItems: 'flex-end',
															gap: '4px',
														}}
													>
														{Number(h.offline_consultation_fee) > 0 ? (
															<Box component="b" sx={{ fontSize: 16 }}>
																{formatINR(Number(h.offline_consultation_fee)).replace(
																	/\.00$/,
																	''
																)}
															</Box>
														) : null}
														<Box
															component="a"
															href={mapsLink(h.hospital)}
															target="_blank"
															rel="noopener noreferrer"
															onClick={(e: MouseEvent) => e.stopPropagation()}
															sx={{
																fontSize: 12.5,
																fontWeight: 800,
																color: DESK.ink,
																textDecoration: 'none',
																'&:hover': { color: DESK.primary },
															}}
														>
															Get directions
														</Box>
													</Box>
												</Box>
											)
										})}
									</Box>
								</Box>

								<Box {...sectionProps('awards')}>
									<Box component="section" sx={cardSx}>
										<Box component="h2" sx={BOOKING_H2}>
											Achievements &amp; recognition
										</Box>
										{doctorDetail.achievements?.length ? (
											<Box sx={{ display: 'flex', flexDirection: 'column' }}>
												{doctorDetail.achievements.map((achievement, i) => {
													const year = achievement.achievement_date
														? new Date(achievement.achievement_date).getFullYear()
														: null
													return (
														<Box
															key={achievement.id}
															component="button"
															type="button"
															onClick={() => {
																setSelectedAchievement(achievement)
																setDetailsModalOpen(true)
															}}
															sx={{
																p: '10px 0',
																border: 0,
																borderTop: i === 0 ? 0 : `1px solid ${DESK.lineSoft}`,
																bgcolor: 'transparent',
																color: DESK.ink,
																fontFamily: 'inherit',
																textAlign: 'left',
																cursor: 'pointer',
																display: 'flex',
																alignItems: 'center',
																gap: '16px',
															}}
														>
															<Box
																component="span"
																sx={{
																	width: 36,
																	height: 36,
																	borderRadius: '12px',
																	bgcolor: DESK.warningSoft,
																	color: DESK.warning,
																	display: 'flex',
																	alignItems: 'center',
																	justifyContent: 'center',
																	flexShrink: 0,
																}}
															>
																<DeskIcon d={AWARD_ICON} size={22} />
															</Box>
															<Box
																component="span"
																sx={{
																	flexGrow: 1,
																	minWidth: 0,
																	display: 'flex',
																	flexDirection: 'column',
																	gap: '4px',
																}}
															>
																<Box component="b" sx={{ fontSize: 14 }}>
																	{achievement.title}
																</Box>
																{achievement.organization ? (
																	<Box
																		component="span"
																		sx={{ fontSize: 12, color: DESK.muted }}
																	>
																		{achievement.organization}
																	</Box>
																) : null}
															</Box>
															{year && !Number.isNaN(year) ? (
																<Box component="b" sx={{ fontSize: 13 }}>
																	{year}
																</Box>
															) : null}
														</Box>
													)
												})}
											</Box>
										) : (
											<Box component="span" sx={{ fontSize: 12.5, color: DESK.muted }}>
												No awards listed yet.
											</Box>
										)}
									</Box>
									<EducationCard doctor={doctorDetail} />
								</Box>
							</>
						) : null}
					</Box>

					{/* -- RIGHT COLUMN (sticky): the booking card -- */}
					<Box
						component="aside"
						aria-label="Book an appointment"
						sx={{
							...BOOKING_CARD, borderRadius: '12px',
							width: { xs: '100%', lg: 468 },
							flexShrink: 0,
							boxSizing: 'border-box',
							position: { lg: 'sticky' },
							top: { lg: 20 },
							p: '16px',
							display: 'flex',
							flexDirection: 'column',
							gap: '12px',
							boxShadow: '0 10px 32px #12373E14',
						}}
					>
						<Box component="h2" sx={{ ...BOOKING_H2, fontSize: 18 }}>
							Book an appointment
						</Box>

						{/* Visit type */}
						<PillToggle
							value={selectedType}
							onChange={setSelectedType}
							ariaLabel="Visit type"
							options={[
								{
									value: 'clinic',
									label: 'Clinic Visit',
									sub: formatINR(appointmentTypes[0]?.price ?? 0),
								},
								{
									value: 'video',
									label: 'Video Call',
									sub: formatINR(appointmentTypes[1]?.price ?? 0),
									disabled: true,
								},
							]}
						/>

						{/* Booking For (patient selection) */}
						{selectedPatient && (
							<PersonSelect
								label="Booking for"
								value={selectedPatient.id}
								onChange={setSelectedPatientId}
								onAdd={() => navigate('/profile?tab=family&new=1')}
								people={patientProfiles.map((profile) => ({
									id: profile.id,
									name: profile.name,
									note: personNote(profile),
									avatar: profile.avatar,
								}))}
							/>
						)}

						{freeFollowup && (
							<Alert severity="success" sx={{ mb: 2 }}>
								Free follow-up: no consultation fee for this visit
								{freeFollowup.valid_until ? `. Free until ${freeFollowup.valid_until}` : ''}.
							</Alert>
						)}

						{selectedReferral && (
							<ReferredByBanner
								doctorName={selectedReferral.referring_doctor.name}
								subtitle={
									selectedReferral.patient.is_family_member
										? `This visit is for ${selectedReferral.patient.name}'s referral.`
										: 'This visit is linked to your referral.'
								}
							/>
						)}

						{/* Clinic */}
						<ClinicSelect
							label="Clinic"
							value={selectedHospital}
							onChange={setSelectedHospital}
							clinics={(doctorDetail?.hospitals ?? []).map((h) => ({
								id: h.hospital.id,
								name: h.hospital.name,
								address: h.hospital.address,
								distance:
									h.hospital.distance && h.hospital.distance !== 'N/A'
										? h.hospital.distance.replace(' away', '')
										: undefined,
							}))}
						/>

						<DateSlotPicker
							selectedDate={selectedDate}
							onDateChange={setSelectedDate}
							selectedTime={resolvedSelectedTime}
							onTimeChange={setSelectedTime}
							dateLabel=""
							timeLabel="Select Time"
							rollingDays={BOOKING_WINDOW_DAYS}
							timeSlotColumns={4}
							hideLegend
							disableBookedSlots
							availableSlots={availableSlotGroups.length > 0 ? availableSlotGroups : undefined}
							loading={slotsLoading || loading}
						/>

						{bookingPaused && (
							<Alert severity="warning" sx={{ borderRadius: '12px' }}>
								{restriction?.message || 'Online booking is paused because of missed appointments.'}
							</Alert>
						)}

						{/* What will be booked, and the fee */}
						<Box
							sx={{
								p: '10px 12px',
								borderRadius: '12px',
								bgcolor: DESK.page,
								display: 'flex',
								alignItems: 'center',
								gap: '12px',
							}}
						>
							<Box
								component="span"
								sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}
							>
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
									{summaryWhere} · for {firstName}
								</Box>
								<Box component="b" sx={{ fontSize: 14 }}>
									{slotLine}
								</Box>
							</Box>
							<Box component="b" sx={{ fontSize: 20 }}>
								{freeFollowup ? 'Free' : formatINR(fee).replace(/\.00$/, '')}
							</Box>
						</Box>

						{!loading && (
							<DeskButton
								label={
									bookingPaused ? 'Booking paused' : canBook ? 'Book appointment' : 'Select a slot'
								}
								kind="primary"
								disabled={!canBook}
								onClick={() => {
									if (!accessToken) {
										// After login, open the consent form automatically
										promptLogin(() => setConsentOpen(true))
									} else {
										setConsentOpen(true)
									}
								}}
							/>
						)}
						<Box
							component="span"
							sx={{
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								gap: '6px',
								fontSize: 12,
								color: DESK.muted,
							}}
						>
							<DeskIcon d={DESK_ICONS.shield} size={14} />
							Free cancellation up to 2 hours before
						</Box>
					</Box>
				</Box>
			</Box>

			{loginModal}

			<AchievementDetailsModal
				open={detailsModalOpen}
				onClose={() => setDetailsModalOpen(false)}
				achievement={selectedAchievement}
			/>

			<ConsentForm
				open={consentOpen}
				onClose={() => setConsentOpen(false)}
				onAgree={(consentId) => {
					setConsentOpen(false)
					navigate('/payment', {
						state: {
							patient: selectedPatient,
							patientId: selectedPatient?.id, // the appointment is saved against this person
							patientName: selectedPatient?.name,
							patientRelation: selectedPatient?.relationship,
							patientAge: selectedPatient?.age,
							patientGender: selectedPatient?.gender,
							doctorName: doctorDetail?.name ?? '',
							avatarUrl: buildS3Url(doctorDetail?.details?.avatar_s3_key),
							specialty: doctorDetail?.specialities?.[0] ?? 'Doctor',
							experienceYears: doctorDetail?.details?.experience_years,
							distance: selectedHospitalEntry?.hospital?.distance,
							date: selectedDate.toLocaleDateString('en-GB', {
								day: 'numeric',
								month: 'long',
								year: 'numeric',
							}),
							time: resolvedSelectedTime,
							appointmentType: selectedType === 'clinic' ? 'Clinic Visit' : 'Video Call',
							location:
								(selectedHospitalEntry?.hospital?.name ?? '') +
								', ' +
								(selectedHospitalEntry?.hospital?.address ?? ''),
							consultationFee: freeFollowup
								? 0
								: selectedType === 'clinic'
									? (appointmentTypes[0]?.price ?? 0)
									: (appointmentTypes[1]?.price ?? 0),
							freeFollowup: !!freeFollowup,
							serviceFee: 0,
							doctorId: doctorDetail?.id ?? '',
							hospitalId: selectedHospital,
							consentVersionId: consentId,
							appointmentMode: selectedType === 'clinic' ? 'clinic_visit' : 'video_call',
							allowPayLater: selectedType === 'clinic',
							appointmentDate: formatDateForApi(selectedDate),
							startTime: formatTimeForApi(resolvedSelectedTime),
							// Which referral this visit fulfils follows who it is for; the server also links the person's open one itself.
							referralId: selectedReferral?.id ?? referralId,
						},
					})
				}}
			/>
		</Box>
	)
}

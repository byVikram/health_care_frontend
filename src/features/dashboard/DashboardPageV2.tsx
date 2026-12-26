// src/features/dashboard/DashboardPageV2.tsx
// Version 2 of the landing page (served at /home-v2). The original DashboardPage is untouched.
// Every list on the page comes from the same backend services the original dashboard uses.
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { Box, Button, Chip, InputBase, Skeleton, Typography } from '@mui/material'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import AddIcon from '@mui/icons-material/Add'
import CheckIcon from '@mui/icons-material/Check'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import PhoneInTalkIcon from '@mui/icons-material/PhoneInTalk'
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined'
import GppGoodOutlinedIcon from '@mui/icons-material/GppGoodOutlined'
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined'
import StarIcon from '@mui/icons-material/Star'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined'
import VaccinesOutlinedIcon from '@mui/icons-material/VaccinesOutlined'
import VideocamOutlinedIcon from '@mui/icons-material/VideocamOutlined'
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined'
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined'
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded'

import { ROUTES } from '../../constants/routes'
import { buildS3Url } from '../../utils/s3'
import { ReadCard } from '../portal/BlogListPage'
import { getSpecialities, getSymptoms } from '../doctor/doctorService'
import { fetchCatalogue, type ApiCatalogueItem } from '../lab/labService'
import { fetchCategories as fetchNursingCategories, NURSING_SERVICE_KEY } from '../nursing/nursingService'
import { likeDoctorAnswer, listHealthQuestions, type PatientQuestion } from '../../services/qaService'
import { listCommunityGroups, type CommunityGroup } from '../../services/communityService'
import { listBlogs, type BlogContentType, type BlogPost } from '../../services/blogService'
import { useGroupJoin } from '../portal/readsHelpers'
import type { SpecialityItem, SymptomItem } from '../../types/speciality'
import CareAtHomeDialog from './selectors/CareAtHomeDialog'
import MoreServicesDialog from './selectors/MoreServicesDialog'
import ScanTypeSelectorModal from './selectors/ScanTypeSelectorModal'
import TherapeuticSelectorModal from './selectors/TherapeuticSelectorModal'
import HeroSearchBox from './HeroSearchBox'
import { specialityPicture, symptomPicture } from './careImages'
import { SPECIALITY_TONES, SYMPTOM_TONES, iconFor } from './v2Shared'

import appointmentsIcon from '../../assets/quick-services/appointments.svg'
import labIcon from '../../assets/quick-services/lab.svg'
import pharmacyIcon from '../../assets/quick-services/pharmacy.svg'
import acupunctureIcon from '../../assets/allied-health/acupuncture.png'
import ayurvedaIcon from '../../assets/allied-health/ayurveda.png'
import homeopathyIcon from '../../assets/allied-health/homeopathy.png'
import therapeuticIcon from '../../assets/quick-services/therapeutic.png'
import reviewData from './reviews.json'
import { SPECS } from '../../constants/askSpecs'
import radiologyIcon from '../../assets/quick-services/radiology.svg'
import ancillaryIcon from '../../assets/quick-services/ancilary.svg'
import icuIcon from '../../assets/quick-services/icu.svg'
import bloodBankIcon from '../../assets/quick-services/blood-bank.svg'
import ambulanceIcon from '../../assets/quick-services/ambulance.svg'

// ---------- tokens ----------
const C = {
	teal: '#2B6F71',
	dark: '#12373E',
	ink: '#143A3F',
	muted: '#6B7F84',
	line: '#E3EBEC',
	mint: '#EAF3F2',
	paleBg: '#F3F8F8',
	red: '#B92214',
	orange: '#C2541A',
	peach: '#FBE6D9',
	blue: '#DCE8FB',
	blueDark: '#2F5FBF',
}
const MAX = 1240
const cardShadow = '0 2px 10px rgba(18,55,62,0.06)'

const Wrap = ({ children, sx }: { children: ReactNode; sx?: object }) => (
	<Box sx={{ width: { xs: 'calc(100% - 32px)', md: '86%' }, maxWidth: MAX, mx: 'auto', ...sx }}>{children}</Box>
)

const Eyebrow = ({ children }: { children: ReactNode }) => (
	<Typography sx={{ fontSize: 9.5, fontWeight: 800, letterSpacing: 1, color: '#2A5F63', textTransform: 'uppercase', mb: 0.75 }}>
		{children}
	</Typography>
)

const SectionTitle = ({ children }: { children: ReactNode }) => (
	<Typography component="h2" sx={{ fontSize: { xs: 22, md: 25 }, fontWeight: 800, color: C.dark, lineHeight: 1.2 }}>
		{children}
	</Typography>
)

const ViewAll = ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
	<Box
		onClick={onClick}
		sx={{ display: 'flex', alignItems: 'center', color: C.teal, fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}
	>
		{children}
		<ChevronRightIcon sx={{ fontSize: 18 }} />
	</Box>
)

const IconBubble = ({ children, bg, color, size = 36 }: { children: ReactNode; bg: string; color: string; size?: number }) => (
	<Box
		sx={{
			width: size,
			height: size,
			borderRadius: '50%',
			bgcolor: bg,
			color,
			display: 'flex',
			alignItems: 'center',
			justifyContent: 'center',
			flexShrink: 0,
			'& svg': { fontSize: size * 0.5 },
		}}
	>
		{children}
	</Box>
)

/** Loads one list from the backend. ApiService already toasts a failure, so an error just leaves the list empty. */
function useList<T>(load: () => Promise<T[]>, deps: unknown[] = []) {
	const [items, setItems] = useState<T[]>([])
	const [loading, setLoading] = useState(true)
	useEffect(() => {
		let active = true
		const run = async () => {
			setLoading(true)
			try {
				const data = await load()
				if (active) setItems(data)
			} catch {
				if (active) setItems([])
			} finally {
				if (active) setLoading(false)
			}
		}
		void run()
		return () => {
			active = false
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, deps)
	return { items, setItems, loading }
}

const CardSkeletons = ({ n, h = 64 }: { n: number; h?: number }) => (
	<>
		{Array.from({ length: n }).map((_, i) => (
			<Skeleton key={i} variant="rounded" height={h} />
		))}
	</>
)

const rupees = (v: string | number | null | undefined) => {
	const n = typeof v === 'string' ? parseFloat(v) : v
	return n == null || Number.isNaN(n) ? null : n
}
const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

// ---------- hero ----------
/** The little illustrated faces in the badge: head + shoulders on a tinted disc. */
const Face = ({ bg, skin, hair, coat }: { bg: string; skin: string; hair: string; coat: string }) => (
	<Box sx={{ position: 'relative', width: 30, height: 30, borderRadius: '50%', bgcolor: bg, overflow: 'hidden', border: '2px solid #fff', boxSizing: 'content-box' }}>
		<Box sx={{ position: 'absolute', bottom: -4, left: 4, width: 22, height: 14, borderRadius: '11px 11px 0 0', bgcolor: coat }} />
		<Box sx={{ position: 'absolute', top: 4, left: 8, width: 14, height: 15, borderRadius: '50%', bgcolor: hair }} />
		<Box sx={{ position: 'absolute', top: 8, left: 9.5, width: 11, height: 11, borderRadius: '50%', bgcolor: skin }} />
	</Box>
)

const TRUST = ['Registration-verified doctors', 'NABL-accredited labs', 'Background-checked nurses']

function Hero({ onService }: { onService: (key: string, tile?: HTMLElement | null) => void }) {
	const navigate = useNavigate()
	const [tab, setTab] = useState('Doctors')
	const [query, setQuery] = useState('')
	const [pin, setPin] = useState('')
	const [pinMsg, setPinMsg] = useState<{ ok: boolean; text: string } | null>(null)
	const [checking, setChecking] = useState(false)
	const [servedPin, setServedPin] = useState<string | null>(null)
	const tabs = ['Doctors', 'Lab tests', 'Care at home']
	const { items: popular } = useList<SpecialityItem>(async () => (await getSpecialities()).data.slice(0, 3))

	const search = () => {
		const typed = query.trim() ? `?search=${encodeURIComponent(query.trim())}` : ''
		if (tab === 'Lab tests') navigate(`${ROUTES.LAB.HOME}${typed}`)
		else if (tab === 'Care at home') navigate(`${ROUTES.NURSING.HOME}${typed}`)
		else navigate(`${ROUTES.DOCTORS.SEARCH}${query.trim() ? `?search=${encodeURIComponent(query.trim())}` : ''}`)
	}

	// "Is my area served?" is answered by the lab catalogue's coverage for that pincode
	const checkPin = async () => {
		if (!/^\d{6}$/.test(pin)) {
			setPinMsg({ ok: false, text: 'Enter a 6-digit PIN code' })
			return
		}
		setChecking(true)
		try {
			const res = await fetchCatalogue({ pincode: pin, limit: 1 })
			const ok = res.coverage ? res.coverage.serviceable : true
			if (ok) setServedPin(pin)
			else setPinMsg({ ok: false, text: `We don't serve ${pin} yet` })
		} catch {
			setPinMsg({ ok: false, text: "Couldn't check this PIN code right now" })
		} finally {
			setChecking(false)
		}
	}

	const services = [
		{ key: 'appointments', label: 'Appointments', icon: appointmentsIcon, bg: '#E2EEEE' },
		{ key: 'lab', label: 'Lab tests', icon: labIcon, bg: '#F8E1EE' },
		{ key: 'pharmacy', label: 'Pharmacy', icon: pharmacyIcon, bg: '#FDEBD6' },
		{ key: 'radiology', label: 'Radiology', icon: radiologyIcon, bg: '#E0E4F7' },
		{ key: 'ancillary', label: 'Ancillary care', icon: ancillaryIcon, bg: '#EEF2D9' },
		{ key: 'icu', label: 'ICU care', icon: icuIcon, bg: '#E0E6F8' },
		{ key: 'blood', label: 'Blood bank', icon: bloodBankIcon, bg: '#FADFDF' },
		{ key: 'ambulance', label: 'Ambulance', icon: ambulanceIcon, bg: '#FADFDF' },
	]

	return (
		<Box sx={{ position: 'relative', overflow: 'hidden', background: 'linear-gradient(180deg,#E3F0EF 0%,#F0F7F7 55%,#F7FAFA 100%)', pt: 4, pb: 3.5 }}>
			<Box sx={{ position: 'absolute', top: -140, left: -140, width: 400, height: 400, borderRadius: '50%', bgcolor: 'rgba(43,111,113,0.10)' }} />
			<Box sx={{ position: 'absolute', top: 60, right: -110, width: 300, height: 300, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.55)' }} />
			<Wrap sx={{ position: 'relative', textAlign: 'center' }}>
				{/* badge */}
				<Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.25, bgcolor: '#fff', borderRadius: '396px', py: 0.6, pl: 0.75, pr: 2, boxShadow: '0 4px 14px rgba(18,55,62,0.10)', fontSize: 12, fontWeight: 600, color: '#3F5559' }}>
					<Box sx={{ display: 'flex', '& > *': { ml: -0.9 }, '& > *:first-of-type': { ml: 0 } }}>
						<Face bg="#E6DDF5" skin="#B9805C" hair="#3A2A22" coat="#fff" />
						<Face bg="#D6E6F7" skin="#E9C3A4" hair="#5A4A3C" coat="#fff" />
						<Face bg="#FBE3D6" skin="#8A5A3E" hair="#1E1613" coat="#fff" />
					</Box>
					<Box component="span">Doctors, lab tests &amp; care at home</Box>
					<Box component="span" sx={{ color: C.teal, fontWeight: 700 }}>· Bengaluru</Box>
				</Box>

				<Typography component="h1" sx={{ mt: 2.5, fontSize: { xs: 34, md: 56 }, fontWeight: 800, color: C.dark, lineHeight: 1.1, letterSpacing: '-0.03em', maxWidth: 860, mx: 'auto' }}>
					Care for your whole family,{' '}
					<Box component="span" sx={{ color: C.teal }}>at the clinic or at home</Box>
				</Typography>
				<Typography sx={{ mt: 2.5, color: '#5E7479', fontSize: { xs: 14, md: 17 }, maxWidth: 600, mx: 'auto', lineHeight: 1.65 }}>
					Book verified doctors, lab tests with home sample pickup, and nurses who reach you in about 15 minutes.
				</Typography>

				{/* search card */}
				<Box sx={{ mt: 4, mx: 'auto', maxWidth: 700, bgcolor: '#fff', borderRadius: '16px', p: 1.5, boxShadow: '0 14px 40px rgba(18,55,62,0.14)', textAlign: 'left' }}>
					<Box role="tablist" aria-label="Search for" sx={{ display: 'flex', gap: '4px', p: '4px 4px 10px' }}>
						{tabs.map((t) => {
							const on = tab === t
							return (
								<Box
									key={t}
									component="button"
									type="button"
									role="tab"
									aria-selected={on}
									onClick={() => setTab(t)}
									sx={{ height: 36, px: '16px', border: 0, borderRadius: '9999px', bgcolor: on ? '#2B6F71' : '#F0F4F5', color: on ? '#fff' : C.dark, fontFamily: 'inherit', fontSize: 14, fontWeight: 800, cursor: 'pointer' }}
								>
									{t}
								</Box>
							)
						})}
					</Box>
					<HeroSearchBox
						query={query}
						onQueryChange={setQuery}
						onSubmit={search}
						showButton
						mode={tab === 'Lab tests' ? 'lab' : tab === 'Care at home' ? 'care' : 'doctors'}
						placeholder={tab === 'Doctors' ? 'Search doctors, specialities' : tab === 'Lab tests' ? 'Search tests, packages, health checkups' : 'Search nursing, injections, dressing'}
					/>
				</Box>

				{/* popular */}
				<Box sx={{ mt: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 1 }}>
					<Typography sx={{ fontSize: 12, color: C.muted, fontWeight: 700, mr: 0.5 }}>Popular:</Typography>
					{popular.map((p) => (
						<Chip
							key={p.id}
							label={p.label}
							onClick={() => navigate(`${ROUTES.DOCTORS.SEARCH}?${new URLSearchParams({ speciality_id: p.id, speciality_label: p.label })}`)}
							sx={{ bgcolor: '#fff', border: `1px solid ${C.line}`, fontSize: 12.5, fontWeight: 700, color: C.dark, height: 32 }}
						/>
					))}
					
				</Box>

				{/* pin check */}
				{servedPin ? (
					<Box sx={{ mt: 2, mx: 'auto', maxWidth: 520, display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: '#EAF3F2', border: `1px solid ${C.line}`, borderRadius: '12px', px: 2, py: 1.25, textAlign: 'left' }}>
						<PlaceOutlinedIcon sx={{ fontSize: 20, color: C.teal }} />
						<Box sx={{ flex: 1, minWidth: 0 }}>
							<Typography sx={{ fontSize: 14, fontWeight: 800, color: C.teal, lineHeight: 1.25 }}>Good news, we serve {servedPin}</Typography>
							<Typography sx={{ fontSize: 12, color: C.muted }}>Lab sample pickup is available at your doorstep</Typography>
						</Box>
						<Box
							onClick={() => {
								setServedPin(null)
								setPinMsg(null)
							}}
							sx={{ fontSize: 14, fontWeight: 800, color: C.dark, cursor: 'pointer', px: 1 }}
						>
							Change
						</Box>
					</Box>
				) : (
					<>
						<Box sx={{ mt: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 1.25 }}>
							<PlaceOutlinedIcon sx={{ fontSize: 16, color: C.teal }} />
							<Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#3F5559' }}>Home visits available across Bengaluru · check your area</Typography>
							<InputBase
								value={pin}
								onChange={(e) => {
									setPin(e.target.value.replace(/\D/g, '').slice(0, 6))
									setPinMsg(null)
								}}
								onKeyDown={(e) => e.key === 'Enter' && void checkPin()}
								placeholder="PIN code"
								sx={{ bgcolor: '#fff', border: `1px solid ${C.line}`, borderRadius: '8px', px: 1.5, py: 0.5, fontSize: 13, width: 112 }}
							/>
							<Button onClick={() => void checkPin()} disabled={checking} variant="contained" disableElevation sx={{ bgcolor: C.teal, color: '#fff', '&:hover': { bgcolor: '#245E60' }, textTransform: 'none', fontWeight: 800, fontSize: 14, borderRadius: '10px', px: 2.75 }}>
								Check
							</Button>
						</Box>
						{pinMsg && <Typography sx={{ mt: 0.75, fontSize: 12, fontWeight: 600, color: C.red }}>{pinMsg.text}</Typography>}
					</>
				)}

				{/* what do you need */}
				<Box sx={{ mt: 5, bgcolor: '#fff', borderRadius: '16px', p: { xs: 2, md: 3 }, boxShadow: '0 8px 30px rgba(18,55,62,0.08)', textAlign: 'left' }}>
					<Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, flexWrap: 'wrap', mb: 2.5 }}>
						<Typography sx={{ fontSize: 18, fontWeight: 800, color: C.dark }}>What do you need today?</Typography>
						<Typography sx={{ fontSize: 13, color: C.muted }}>Everything your family needs, in one place</Typography>
					</Box>
					<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(3,1fr)', md: `repeat(${services.length + 1},1fr)` }, gap: 2, textAlign: 'center', alignItems: 'start' }}>
						{services.map((s) => (
							<Box key={s.key} onClick={(e) => onService(s.key, e.currentTarget.firstElementChild as HTMLElement | null)} sx={{ cursor: 'pointer', '&:hover > div:first-of-type': { transform: 'translateY(-3px)' } }}>
								<Box sx={{ width: 64, height: 64, mx: 'auto', borderRadius: '12px', bgcolor: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'transform .15s' }}>
									<Box component="img" src={s.icon} alt="" sx={{ width: 38, height: 38, objectFit: 'contain' }} />
								</Box>
								<Typography sx={{ mt: 1.25, fontSize: 13, fontWeight: 800, color: C.dark }}>{s.label}</Typography>
							</Box>
						))}
						<Box onClick={(e) => onService('more', e.currentTarget.firstElementChild as HTMLElement | null)} sx={{ cursor: 'pointer', '&:hover > div:first-of-type': { transform: 'translateY(-3px)' } }}>
							<Box sx={{ width: 64, height: 64, mx: 'auto', borderRadius: '12px', bgcolor: '#fff', border: `1.5px solid ${C.line}`, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.5, p: 0.75, transition: 'transform .15s' }}>
								{[
									{ bg: '#E3F1EE', icon: acupunctureIcon },
									{ bg: '#EEF2D9', icon: ayurvedaIcon },
									{ bg: '#FDEBD6', icon: homeopathyIcon },
									{ bg: '#E6E0F4', icon: therapeuticIcon },
								].map(({ bg, icon }, i) => (
									<Box key={i} sx={{ borderRadius: '6px', bgcolor: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
										<Box component="img" src={icon} alt="" sx={{ width: 20, height: 20, objectFit: 'contain' }} />
									</Box>
								))}
							</Box>
							<Typography sx={{ mt: 1.25, fontSize: 13, fontWeight: 800, color: C.dark }}>More</Typography>
							<Typography sx={{ fontSize: 11, lineHeight: 1.2, color: '#2B6F9A' }}>All services</Typography>
						</Box>
					</Box>
				</Box>

				{/* trust */}
				<Box sx={{ mt: 2.5, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: { xs: 1.5, md: 4.5 } }}>
					{TRUST.map((t) => (
						<Box key={t} sx={{ display: 'flex', alignItems: 'center', gap: 0.6, fontSize: 12, fontWeight: 600, color: C.muted }}>
							<CheckIcon sx={{ fontSize: 14, color: C.teal }} />
							{t}
						</Box>
					))}
				</Box>
			</Wrap>
		</Box>
	)
}

function EmergencyStrip() {
	return (
		<Box sx={{ bgcolor: '#fff', borderTop: `1px solid ${C.line}`, borderBottom: `1px solid ${C.line}`, py: 1.25 }}>
			<Wrap sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
				<Box sx={{ width: 36, height: 36, borderRadius: '10px', bgcolor: '#FBE0E0', color: C.red, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
					<PhoneInTalkIcon sx={{ fontSize: 20 }} />
				</Box>
				<Typography sx={{ fontSize: 13, fontWeight: 800, color: C.red, whiteSpace: 'nowrap' }}>Emergency · SOS</Typography>
				<Typography sx={{ fontSize: 12.5, color: C.muted, flex: 1, display: { xs: 'none', sm: 'block' } }}>
					Call an ambulance or emergency care now, 24×7
				</Typography>
				<Box sx={{ flex: { xs: 1, sm: 0 } }} />
				<Button variant="contained" disableElevation sx={{ bgcolor: '#A82217', '&:hover': { bgcolor: '#8C1B11' }, textTransform: 'none', fontWeight: 800, fontSize: 13, borderRadius: '8px', px: 3, py: 1 }}>
					Call now
				</Button>
			</Wrap>
		</Box>
	)
}

function PromoCards() {
	const navigate = useNavigate()
	// the first health package of the lab catalogue is the featured checkup
	const { items: pkgs } = useList<ApiCatalogueItem>(async () => (await fetchCatalogue({ kind: 'package', limit: 1 })).items)
	// "From ₹x" of home care: the cheapest starting price of the nursing categories
	const { items: careFrom } = useList<number>(async () => {
		const cats = await fetchNursingCategories(NURSING_SERVICE_KEY)
		const prices = cats.map((c) => c.startingPrice).filter((p): p is number => p != null)
		return prices.length ? [Math.min(...prices)] : []
	})
	const pkg = pkgs[0]
	const price = rupees(pkg?.min_price ?? pkg?.min_mrp)
	const mrp = rupees(pkg?.min_mrp)
	const off = price != null && mrp != null && mrp > price ? Math.round((1 - price / mrp) * 100) : 0
	const sub = [pkg?.tests_count ? `${pkg.tests_count} tests` : null, pkg?.tat ? `Reports in ${pkg.tat}` : null, 'Free sample pickup'].filter(Boolean).join(' · ')

	const card = { position: 'relative', borderRadius: '16px', p: 3, minHeight: 236, display: 'flex', flexDirection: 'column' } as const
	const iconCircle = { position: 'absolute', top: 18, right: 18, width: 44, height: 44, borderRadius: '50%', bgcolor: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' } as const

	return (
		<Box sx={{ bgcolor: C.paleBg, py: 5 }}>
			<Wrap sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.25fr 1fr 1fr' }, gap: 2 }}>
				{/* full body checkup */}
				<Box sx={{ ...card, overflow: 'hidden', bgcolor: '#E3F2F1', color: C.ink }}>
					<Box sx={{ position: 'absolute', right: -40, bottom: -90, width: 230, height: 230, borderRadius: '50%', bgcolor: '#CDE7E5' }} />
					<Box sx={{ position: 'absolute', right: 30, bottom: 28, width: 70, height: 70, borderRadius: '14px', bgcolor: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
						<AssignmentOutlinedIcon sx={{ fontSize: 32, color: C.teal }} />
					</Box>
					{off > 0 && <Chip label={`UP TO ${off}% OFF`} size="small" sx={{ alignSelf: 'flex-start', bgcolor: '#FFF0E6', color: '#C65B16', fontWeight: 800, fontSize: 10, height: 22, borderRadius: '5px' }} />}
					<Typography sx={{ mt: off > 0 ? 1.5 : 0, fontSize: 22, fontWeight: 800, lineHeight: 1.25, color: C.ink }}>Full body checkup at home</Typography>
					<Typography sx={{ mt: 0.75, fontSize: 12, color: C.teal }}>{sub}</Typography>
					<Box sx={{ mt: 'auto', pt: 2, display: 'flex', alignItems: 'center', gap: 2, position: 'relative' }}>
						<Button onClick={() => navigate(ROUTES.LAB.HOME)} variant="contained" disableElevation sx={{ bgcolor: C.teal, color: '#fff', '&:hover': { bgcolor: '#245C5E' }, textTransform: 'none', fontWeight: 800, fontSize: 13, borderRadius: '8px', px: 3, py: 1 }}>
							Book now
						</Button>
						{price != null && (
							<Box>
								<Typography sx={{ fontSize: 19, fontWeight: 800, lineHeight: 1.1, color: C.ink }}>{inr(price)}</Typography>
								{off > 0 && mrp != null && <Typography sx={{ fontSize: 10.5, textDecoration: 'line-through', color: C.muted }}>{inr(mrp)}</Typography>}
							</Box>
						)}
					</Box>
				</Box>

				{/* care at home */}
				<Box sx={{ ...card, bgcolor: '#ECE6F7' }}>
					<Box sx={{ ...iconCircle, color: '#6B4FB3' }}><VaccinesOutlinedIcon sx={{ fontSize: 22 }} /></Box>
					<Typography sx={{ fontSize: 10, fontWeight: 800, letterSpacing: 1, color: '#6B4FB3' }}>CARE AT HOME</Typography>
					<Typography sx={{ mt: 1.25, fontSize: 21, fontWeight: 800, color: C.dark, lineHeight: 1.25, maxWidth: 220 }}>A nurse at your door in about 15 min</Typography>
					<Typography sx={{ mt: 1, fontSize: 12, color: C.muted }}>
						Injections, dressing, IV{careFrom[0] != null ? ` · From ${inr(careFrom[0])}` : ''}
					</Typography>
					<Box sx={{ mt: 'auto', pt: 2, display: 'flex', gap: 1 }}>
						<Button onClick={() => navigate(ROUTES.NURSING.HOME)} variant="contained" disableElevation sx={{ bgcolor: '#6B4FB3', color: '#fff', '&:hover': { bgcolor: '#573D96' }, textTransform: 'none', fontWeight: 800, fontSize: 13, borderRadius: '8px', px: 2.5, py: 1 }}>
							Book now
						</Button>
						<Button onClick={() => navigate(ROUTES.NURSING.HOME)} variant="outlined" sx={{ color: '#6B4FB3', borderColor: '#CBBDE8', bgcolor: 'rgba(255,255,255,0.35)', textTransform: 'none', fontWeight: 800, fontSize: 13, borderRadius: '8px', px: 2.5, py: 1 }}>
							Schedule later
						</Button>
					</Box>
				</Box>

				{/* video consult */}
				<Box sx={{ ...card, bgcolor: '#DCE8FB' }}>
					<Box sx={{ ...iconCircle, color: C.blueDark }}><VideocamOutlinedIcon sx={{ fontSize: 22 }} /></Box>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
						<Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#2E9E5B' }} />
						<Typography sx={{ fontSize: 10, fontWeight: 800, letterSpacing: 1, color: C.blueDark }}>VIDEO CONSULT</Typography>
					</Box>
					<Typography sx={{ mt: 1.25, fontSize: 21, fontWeight: 800, color: C.dark, lineHeight: 1.25, maxWidth: 200 }}>Talk to a doctor in about 60 seconds</Typography>
					<Typography sx={{ mt: 1, fontSize: 12, color: C.muted }}>
						No waiting room
					</Typography>
					<Box sx={{ mt: 'auto', pt: 2 }}>
						<Button onClick={() => navigate(`${ROUTES.DOCTORS.SEARCH}?consultation_type=video`)} variant="contained" disableElevation sx={{ bgcolor: '#2860B0', color: '#fff', '&:hover': { bgcolor: '#1F4F95' }, textTransform: 'none', fontWeight: 800, fontSize: 13, borderRadius: '8px', px: 2.5, py: 1 }}>
							Start a video consult
						</Button>
					</Box>
				</Box>
			</Wrap>
		</Box>
	)
}


type PictureItem = {
	key: string
	label: string
	sub?: string | null
	pic?: string
	tone: { bg: string; c: string }
	icon: ReactNode
	onClick: () => void
}

/** A horizontally scrolling row with a round "next" arrow on the right edge. */
function ScrollRow({ children, depKey, arrowTop }: { children: ReactNode; depKey: string; arrowTop: number | string }) {
	const ref = useRef<HTMLDivElement>(null)
	const [canNext, setCanNext] = useState(false)
	const update = () => {
		const el = ref.current
		if (el) setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
	}
	useEffect(() => {
		update()
		window.addEventListener('resize', update)
		return () => window.removeEventListener('resize', update)
	}, [depKey])

	return (
		<Box sx={{ position: 'relative' }}>
			<Box
				ref={ref}
				onScroll={update}
				sx={{ display: 'flex', gap: 1.25, overflowX: 'auto', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' }, scrollSnapType: 'x proximity' }}
			>
				{children}
			</Box>
			{canNext && (
				<Box
					component="button"
					type="button"
					aria-label="Next"
					onClick={() => ref.current?.scrollBy({ left: 300, behavior: 'smooth' })}
					sx={{ position: 'absolute', right: -6, top: arrowTop, width: 30, height: 30, borderRadius: '50%', border: `1px solid ${C.line}`, bgcolor: '#fff', boxShadow: cardShadow, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', p: 0, color: C.dark }}
				>
					<ChevronRightIcon sx={{ fontSize: 18 }} />
				</Box>
			)}
		</Box>
	)
}

/** A horizontally scrolling row of picture cards with a round "next" arrow on the right edge. */
function PictureCarousel({ items, loading, more }: { items: PictureItem[]; loading: boolean; more?: { count: number; label: string; onClick: () => void } }) {
	return (
		<ScrollRow depKey={`${items.length}-${loading}`} arrowTop={62}>
			<>
				{loading
					? Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} variant="rounded" width={140} height={170} sx={{ flexShrink: 0 }} />)
					: items.map((x) => (
							<Box
								key={x.key}
								onClick={x.onClick}
								sx={{ flex: '0 0 auto', width: 140, p: 1, borderRadius: '14px', cursor: 'pointer', textAlign: 'center', scrollSnapAlign: 'start', transition: 'background-color .15s', '&:hover': { bgcolor: '#EEF4F4' } }}
							>
								<Box sx={{ width: '100%', height: 100, borderRadius: '12px', bgcolor: x.tone.bg, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
									{x.pic ? (
										<Box component="img" src={x.pic} alt="" loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
									) : (
										<IconBubble bg="#fff" color={x.tone.c} size={52}>{x.icon}</IconBubble>
									)}
								</Box>
								<Typography sx={{ mt: 1.25, fontSize: 11.5, fontWeight: 800, color: C.dark, lineHeight: 1.35 }}>{x.label}</Typography>
								{x.sub && <Typography sx={{ mt: 0.25, fontSize: 10, color: C.muted, lineHeight: 1.3 }}>{x.sub}</Typography>}
							</Box>
						))}
				{!loading && more && more.count > 0 && (
					<Box
						onClick={more.onClick}
						sx={{ flex: '0 0 auto', width: 140, p: 1, borderRadius: '14px', cursor: 'pointer', textAlign: 'center', scrollSnapAlign: 'start', transition: 'background-color .15s', '&:hover': { bgcolor: '#EEF4F4' } }}
					>
						<Box sx={{ width: '100%', height: 100, borderRadius: '12px', bgcolor: '#EEF6F5', border: '2px dashed #9FC8C8', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0.75 }}>
							<Box sx={{ width: 36, height: 36, borderRadius: '50%', bgcolor: C.teal, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
								<AddIcon sx={{ fontSize: 22 }} />
							</Box>
							<Typography sx={{ fontSize: 12, fontWeight: 800, color: C.teal }}>{more.count} more</Typography>
						</Box>
						<Typography sx={{ mt: 1.25, fontSize: 11.5, fontWeight: 800, color: C.teal, lineHeight: 1.35 }}>{more.label}</Typography>
					</Box>
				)}
			</>
		</ScrollRow>
	)
}

/** The dashed "+N more" tile that ends a row; `height` matches the cards beside it. */
function MoreTile({ count, label, onClick, width, height }: { count: number; label?: string; onClick: () => void; width: number; height: number | string }) {
	return (
		<Box
			onClick={onClick}
			sx={{ flex: '0 0 auto', width, height, boxSizing: 'border-box', borderRadius: '12px', bgcolor: '#EEF6F5', border: '2px dashed #9FC8C8', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0.75, cursor: 'pointer', scrollSnapAlign: 'start', '&:hover': { bgcolor: '#E3F1EF' } }}
		>
			<Box sx={{ width: 36, height: 36, borderRadius: '50%', bgcolor: C.teal, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
				<AddIcon sx={{ fontSize: 22 }} />
			</Box>
			<Typography sx={{ fontSize: 12, fontWeight: 800, color: C.teal }}>{count} more</Typography>
			{label && <Typography sx={{ fontSize: 11.5, fontWeight: 800, color: C.teal }}>{label}</Typography>}
		</Box>
	)
}


const LIMIT = 12

function FindDoctor() {
	const navigate = useNavigate()
	const { items: symptoms, loading: lSym } = useList<SymptomItem>(async () => (await getSymptoms()).data)
	const { items: specs, loading: lSpec } = useList<SpecialityItem>(async () => (await getSpecialities()).data)

	const toSpeciality = (id: string | null, label: string | null) => {
		if (!id) {
			navigate(ROUTES.DOCTORS.SEARCH)
			return
		}
		navigate(`${ROUTES.DOCTORS.SEARCH}?${new URLSearchParams({ speciality_id: id, speciality_label: label ?? '' })}`)
	}

	return (
		<Box sx={{ bgcolor: '#fff', py: 4 }}>
			<Wrap>
				<Eyebrow>Find a doctor</Eyebrow>
				<SectionTitle>Not feeling well? Find the right doctor</SectionTitle>
				<Typography sx={{ mt: 1, color: C.muted, fontSize: 13.5 }}>Start with what's bothering you, or pick a speciality. Every doctor is verified.</Typography>

					{(lSym || symptoms.length > 0) && (
						<Box sx={{ mt: 3.5 }}>
							<Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1.5, mb: 1.5 }}>
								<Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, flexWrap: 'wrap' }}>
									<Typography sx={{ fontSize: 16, fontWeight: 800, color: C.dark }}>By symptom</Typography>
									<Typography sx={{ fontSize: 11.5, color: C.muted }}>Not sure who to see? Tap what's bothering you.</Typography>
								</Box>
							</Box>
							<PictureCarousel
								loading={lSym}
								more={{ count: symptoms.length - LIMIT, label: 'View all', onClick: () => navigate(ROUTES.SYMPTOMS_V2) }}
								items={symptoms.slice(0, LIMIT).map((x, i) => ({
									key: x.id,
									label: x.label,
									pic: symptomPicture(x.label, x.icon_key, x.image_url),
									tone: SYMPTOM_TONES[i % 5],
									icon: iconFor(x.label),
									onClick: () => toSpeciality(x.speciality_id, x.speciality_label),
								}))}
							/>
							<Box sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 1, bgcolor: '#FDECEA', borderRadius: '8px', px: 1.75, py: 1.1 }}>
								<WarningAmberRoundedIcon sx={{ fontSize: 15, color: C.red }} />
								<Typography sx={{ fontSize: 11.5, color: '#5A4A48' }}>
									<Box component="span" sx={{ fontWeight: 800, color: C.red }}>Severe chest pain, trouble breathing or fainting? </Box>
									Don't wait for a consult. Call 108 or go to the nearest emergency room.
								</Typography>
							</Box>
						</Box>
					)}

					{(lSpec || specs.length > 0) && (
						<Box sx={{ mt: 3.5 }}>
							<Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1.5, mb: 1.5 }}>
								<Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, flexWrap: 'wrap' }}>
									<Typography sx={{ fontSize: 16, fontWeight: 800, color: C.dark }}>By speciality</Typography>
									<Typography sx={{ fontSize: 11.5, color: C.muted }}>Already know the kind of doctor you need?</Typography>
								</Box>
							</Box>
							<PictureCarousel
								loading={lSpec}
								more={{ count: specs.length - LIMIT, label: 'View all', onClick: () => navigate(ROUTES.SPECIALITIES_V2) }}
								items={specs.slice(0, LIMIT).map((x, i) => ({
									key: x.id,
									label: x.label,
									sub: x.description,
									pic: specialityPicture(x.label, x.icon_key, x.image_url),
									tone: SPECIALITY_TONES[i % 5],
									icon: iconFor(x.label),
									onClick: () => toSpeciality(x.id, x.label),
								}))}
							/>
						</Box>
					)}
			</Wrap>
		</Box>
	)
}

function LabTests() {
	const navigate = useNavigate()
	const [total, setTotal] = useState(0)
	const { items, loading } = useList<ApiCatalogueItem>(async () => {
		const res = await fetchCatalogue({ limit: LIMIT })
		setTotal(res.total ?? res.items.length)
		return res.items
	})
	if (!loading && items.length === 0) return null
	return (
		<Box sx={{ bgcolor: C.mint, py: 6 }}>
			<Wrap>
				<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 2 }}>
					<Box>
						<Eyebrow>Lab tests at home</Eyebrow>
						<SectionTitle>Popular tests and health checkups</SectionTitle>
						<Box sx={{ mt: 1.25, display: 'flex', flexWrap: 'wrap', gap: { xs: 1.5, md: 3 } }}>
							{[
								[<LocalShippingOutlinedIcon key="a" />, 'Free home sample pickup'],
								[<GppGoodOutlinedIcon key="b" />, 'NABL-accredited labs'],
								[<ScheduleOutlinedIcon key="c" />, 'Reports in 24 hrs'],
							].map(([i, t], k) => (
								<Box key={k} sx={{ display: 'flex', alignItems: 'center', gap: 0.6, fontSize: 11.5, fontWeight: 500, color: C.muted, '& svg': { fontSize: 14, color: C.teal } }}>
									{i}
									{t}
								</Box>
							))}
						</Box>
					</Box>
				</Box>
				<Box sx={{ mt: 3 }}>
				<ScrollRow depKey={`${items.length}-${loading}`} arrowTop="50%">
					{loading ? (
						Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} variant="rounded" width={260} height={150} sx={{ flexShrink: 0 }} />)
					) : (
						items.map((t) => {
							const price = rupees(t.min_price ?? t.min_mrp)
							const mrp = rupees(t.min_mrp)
							const off = price != null && mrp != null && mrp > price ? Math.round((1 - price / mrp) * 100) : 0
							const sub = [t.tests_count ? `${t.tests_count} tests` : t.kind === 'test' ? '1 test' : null, t.tat ? `Reports in ${t.tat}` : null].filter(Boolean).join(' · ')
							return (
								<Box key={`${t.kind}-${t.id}`} sx={{ flex: '0 0 auto', width: 260, boxSizing: 'border-box', scrollSnapAlign: 'start', bgcolor: '#fff', border: `1px solid ${C.line}`, borderRadius: '12px', p: 2, boxShadow: cardShadow }}>
									<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
										<Box sx={{ width: 36, height: 36, borderRadius: '10px', bgcolor: '#E9E4F7', color: '#6B56C0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ScienceOutlinedIcon sx={{ fontSize: 19 }} /></Box>
										{t.kind === 'package' && <Chip label="PACKAGE" size="small" sx={{ height: 18, fontSize: 9, fontWeight: 700, bgcolor: '#FBEBCB', color: '#B9770E' }} />}
									</Box>
									<Typography sx={{ mt: 1.5, fontSize: 14, fontWeight: 700, color: C.ink }}>{t.display_name || t.name}</Typography>
									<Typography sx={{ mt: 0.25, fontSize: 11, color: C.muted, minHeight: 16 }}>{sub}</Typography>
									<Box sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 0.75 }}>
										{price != null && <Typography sx={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{inr(price)}</Typography>}
										{off > 0 && mrp != null && (
											<>
												<Typography sx={{ fontSize: 10, color: C.muted, textDecoration: 'line-through' }}>{inr(mrp)}</Typography>
												<Typography sx={{ fontSize: 10, fontWeight: 700, color: '#13854E' }}>{off}% off</Typography>
											</>
										)}
										<Box sx={{ flex: 1 }} />
										<Button onClick={() => navigate(ROUTES.LAB.HOME)} variant="outlined" size="small" sx={{ minWidth: 52, color: C.teal, borderColor: C.teal, textTransform: 'none', fontWeight: 700, borderRadius: '6px', py: 0.25 }}>
											Add
										</Button>
									</Box>
								</Box>
							)
						})
					)}
					{!loading && total - items.length > 0 && (
						<MoreTile count={total - items.length} label="View all" onClick={() => navigate(ROUTES.LAB.HOME)} width={260} height="auto" />
					)}
				</ScrollRow>
				</Box>
			</Wrap>
		</Box>
	)
}

const REVIEWS = reviewData.reviews
// illustrated faces for a review without a photo (the review's `photo` in reviews.json, a full image URL, wins)
const REVIEW_FACES = [
	{ bg: '#D6E6F7', skin: '#B9805C', hair: '#2A1E18', coat: '#3F6FA8' },
	{ bg: '#FBE3D6', skin: '#E9C3A4', hair: '#3A2A22', coat: '#C2541A' },
	{ bg: '#E6DDF5', skin: '#8A5A3E', hair: '#1E1613', coat: '#6B4FB3' },
]

function Trust() {
	const stats = reviewData.stats
	return (
		<Box sx={{ bgcolor: '#fff', py: 6 }}>
			<Wrap>
				<Eyebrow>Why families choose us</Eyebrow>
				<SectionTitle>Care you can trust</SectionTitle>
				<Box sx={{ mt: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,1fr)', md: 'repeat(4,1fr)' }, gap: 2 }}>
					{stats.map((x) => (
						<Box key={x.label} sx={{ bgcolor: '#F2F6F7', border: '1px solid #E9EFF0', borderRadius: '14px', px: 2.5, py: 2.25 }}>
							<Typography sx={{ fontSize: 12, color: C.muted, fontWeight: 600 }}>{x.label}</Typography>
							<Typography sx={{ mt: 0.5, fontSize: 30, fontWeight: 800, color: C.dark, lineHeight: 1.2 }}>{x.value}</Typography>
						</Box>
					))}
				</Box>
				<Box sx={{ mt: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3,1fr)' }, gap: 2 }}>
					{REVIEWS.map((r) => (
						<Box key={r.sub} sx={{ border: '1px solid #E9EFF0', borderRadius: '14px', p: 2.25, boxShadow: '0 1px 3px rgba(18,55,62,0.04)' }}>
							<Box sx={{ display: 'flex', color: '#E0A400' }}>
								{[0, 1, 2, 3, 4].map((i) => (
									<StarIcon key={i} sx={{ fontSize: 14 }} />
								))}
							</Box>
							<Typography sx={{ mt: 1, fontSize: 13, color: C.dark }}>{r.text}</Typography>
							<Box sx={{ mt: 1.75, display: 'flex', alignItems: 'center', gap: 1 }}>
								{r.photo ? (
										<Box component="img" src={r.photo} alt="" sx={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' }} />
									) : (
										<Face {...REVIEW_FACES[REVIEWS.indexOf(r) % REVIEW_FACES.length]} />
									)}
								<Box>
									<Typography sx={{ fontSize: 12, fontWeight: 800, color: C.dark, lineHeight: 1.2 }}>{r.who}</Typography>
									<Typography sx={{ fontSize: 10.5, color: C.muted }}>{r.sub}</Typography>
								</Box>
							</Box>
						</Box>
					))}
				</Box>
			</Wrap>
		</Box>
	)
}

// chip colours of the question tags, in the order the design shows them (purple, blue, yellow)
const initialsOf = (name: string) =>
	name
		.replace(/^dr\.?\s*/i, '')
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((w) => w[0].toUpperCase())
		.join('')

const TAG_TONES = [
	{ bg: '#E5E0F6', c: '#6B56C0' },
	{ bg: '#DDE8F8', c: '#3D63B8' },
	{ bg: '#FBEBCB', c: '#B9770E' },
	{ bg: '#D8EEEA', c: '#2B8A7B' },
	{ bg: '#FCE3D6', c: '#D0693A' },
]

function AskDoctor() {
	const navigate = useNavigate()
	const { items: questions, loading } = useList<PatientQuestion>(async () => (await listHealthQuestions(undefined, 1, 3)).data)
	const [text, setText] = useState('')
	const [tag, setTag] = useState('')
	const [spOpen, setSpOpen] = useState(false)
	// the first question starts opened (its first doctor answer shows); a row opens or closes on click
	const [openId, setOpenId] = useState<string | null | undefined>(undefined)
	const [helpful, setHelpful] = useState<Set<string>>(new Set())
	const shownId = openId === undefined ? (questions.find((q) => q.answers.length > 0)?.id ?? null) : openId
	const markHelpful = async (answerId: string) => {
		if (helpful.has(answerId)) return
		try {
			await likeDoctorAnswer(answerId)
			setHelpful((prev) => new Set(prev).add(answerId))
		} catch {
			// ApiService already toasted the server's message (for example: login first)
		}
	}
	const remaining = Math.max(0, 15 - text.trim().length)
	const steps = [
		['Post your question', "Write what's worrying you. Your name isn't shown."],
		['Verified doctors reply', 'Doctors in the right speciality answer, and you get a notification.'],
		['Book if you need more', 'If a doctor thinks you should be seen, book a clinic visit or video consult.'],
	]
	return (
		<Box sx={{ bgcolor: C.mint, py: 6 }}>
			<Wrap>
				<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
					<Box>
						<Eyebrow>Ask a doctor, free</Eyebrow>
						<SectionTitle>Got a health question? Ask a doctor</SectionTitle>
						<Typography sx={{ mt: 1, color: C.muted, fontSize: 14 }}>
							Post it for free and verified doctors reply. Questions show only age and gender, never your name.
						</Typography>
					</Box>
					<ViewAll onClick={() => navigate(ROUTES.PUBLIC.HEALTH_QUESTIONS)}>View all questions</ViewAll>
				</Box>

				<Box sx={{ mt: 3, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1.75, alignItems: 'stretch' }}>
					<Box sx={{ bgcolor: '#fff', borderRadius: '16px', p: 3, boxShadow: cardShadow }}>
						<Typography sx={{ fontSize: 17, fontWeight: 800, color: C.dark }}>Ask your question</Typography>
						<Typography sx={{ fontSize: 11.5, color: C.muted }}>Free · answered by verified doctors</Typography>
							<Box sx={{ mt: 2, position: 'relative', zIndex: spOpen ? 30 : 1 }}>
								<Box
									component="button"
									type="button"
									aria-haspopup="listbox"
									aria-expanded={spOpen}
									onClick={() => setSpOpen(!spOpen)}
									sx={{ width: '100%', height: 44, boxSizing: 'border-box', pl: '14px', pr: '12px', borderRadius: '10px', border: `1px solid ${spOpen || tag ? C.teal : '#D5E0E1'}`, bgcolor: tag ? C.mint : '#fff', color: C.dark, display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
								>
									<Box component="span" sx={{ flexGrow: 1, minWidth: 0, fontSize: 14, fontWeight: 700, color: tag ? C.dark : C.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
										{SPECS.find((x) => x.tag === tag)?.name ?? 'Select a specialization'}
									</Box>
									<KeyboardArrowDownIcon sx={{ fontSize: 20, color: C.muted, transform: spOpen ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />
								</Box>
								{spOpen && (
									<>
										<Box onClick={() => setSpOpen(false)} sx={{ position: 'fixed', inset: 0, zIndex: -1 }} />
										<Box role="listbox" sx={{ position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0, maxHeight: 300, overflowY: 'auto', p: '6px', borderRadius: '12px', bgcolor: '#fff', border: '1px solid #E3EBEC', boxShadow: '0 12px 28px rgba(18,55,62,0.14)', display: 'flex', flexDirection: 'column', gap: '2px' }}>
											{SPECS.map((x) => (
												<Box
													key={x.tag}
													component="button"
													type="button"
													role="option"
													aria-selected={x.tag === tag}
													onClick={() => {
														setTag(x.tag)
														setSpOpen(false)
													}}
													sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: 40, px: '10px', py: '6px', border: 0, borderRadius: '8px', bgcolor: x.tag === tag ? C.mint : 'transparent', color: C.dark, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', '&:hover': { bgcolor: '#F3F8F8' } }}
												>
													<Box component="span" sx={{ fontSize: 14, lineHeight: '18px', fontWeight: x.tag === tag ? 800 : 600 }}>{x.name}</Box>
													<Box component="span" sx={{ fontSize: 11, lineHeight: '14px', color: C.muted }}>{x.sub}</Box>
												</Box>
											))}
										</Box>
									</>
								)}
							</Box>
						<Box sx={{ mt: 1.5, bgcolor: '#F3F7F7', border: '1px solid #E4ECEC', borderRadius: '12px', px: 2, pt: 1.5, pb: 1 }}>
							<InputBase multiline minRows={2} fullWidth value={text} onChange={(e) => setText(e.target.value)} placeholder="Describe your health question" sx={{ fontSize: 13 }} />
							<Typography sx={{ textAlign: 'right', fontSize: 10.5, color: C.muted }}>
								{remaining > 0 ? `${remaining} more characters` : 'Ready to post'}
							</Typography>
						</Box>
						<Box sx={{ mt: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
							<Typography sx={{ fontSize: 9.5, color: C.muted, lineHeight: 1.4 }}>Not for emergencies. For urgent help, use Emergency · SOS.</Typography>
							<Button
								disabled={remaining > 0 || !tag}
								onClick={() => navigate(ROUTES.PUBLIC.HEALTH_QUESTIONS, { state: { text: text.trim(), tag } })}
								variant="contained"
								disableElevation
								sx={{ bgcolor: C.teal, textTransform: 'none', fontWeight: 700, borderRadius: '10px', whiteSpace: 'nowrap', px: 2.25, py: 0.9, fontSize: 12.5, '&.Mui-disabled': { bgcolor: '#86AEAF', color: '#fff' } }}
							>
								Ask a doctor →
							</Button>
						</Box>
						<Box sx={{ mt: 2.5, display: 'grid', gap: 1.5 }}>
							{steps.map(([t, s], i) => (
								<Box key={t} sx={{ display: 'flex', gap: 1.5 }}>
									<Box sx={{ width: 22, height: 22, borderRadius: '50%', bgcolor: C.mint, color: C.teal, fontSize: 11, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</Box>
									<Box>
										<Typography sx={{ fontSize: 13, fontWeight: 800, color: C.dark }}>{t}</Typography>
										<Typography sx={{ fontSize: 11, color: C.muted }}>{s}</Typography>
									</Box>
								</Box>
							))}
						</Box>
					</Box>

					<Box sx={{ bgcolor: '#fff', borderRadius: '16px', p: 3, boxShadow: cardShadow }}>
						<Typography sx={{ fontSize: 17, fontWeight: 800, color: C.dark }}>Recently answered</Typography>
						<Typography sx={{ fontSize: 11.5, color: C.muted }}>Real questions, replied to by verified doctors</Typography>
						<Box sx={{ mt: 1.5 }}>
							{loading && <CardSkeletons n={3} h={70} />}
							{!loading && questions.length === 0 && <Typography sx={{ fontSize: 12, color: C.muted, py: 2 }}>No questions yet. Be the first to ask.</Typography>}
							{questions.map((q, i) => {
								const a = TAG_TONES[i % TAG_TONES.length]
								const open = shownId === q.id
								const ans = q.answers[0]
								return (
									<Box key={q.id} sx={{ position: 'relative', py: 1.75, pr: 3, borderTop: '1px solid #E9EFF0', '&:last-of-type': { pb: 0.5 } }}>
										<Box onClick={() => setOpenId(open ? null : q.id)} sx={{ cursor: 'pointer' }}>
											<KeyboardArrowDownIcon sx={{ position: 'absolute', right: 0, top: 14, fontSize: 18, color: C.muted, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />
											<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
												{q.tag && <Chip label={q.tag} size="small" sx={{ height: 17, fontSize: 9.5, fontWeight: 700, borderRadius: '4px', bgcolor: a.bg, color: a.c, '& .MuiChip-label': { px: 0.75 } }} />}
												<Typography sx={{ fontSize: 10, color: C.muted }}>Asked for {[q.gender, q.age].filter(Boolean).join(', ')}</Typography>
											</Box>
											<Typography sx={{ mt: 0.75, fontSize: 13, fontWeight: 800, color: C.dark, lineHeight: 1.3 }}>{q.question}</Typography>
											<Typography sx={{ mt: 0.25, fontSize: 10.5, lineHeight: 1.45, color: C.muted, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
												{q.short_description}
											</Typography>
											{q.answers.length > 0 && (
												<Box sx={{ mt: 0.5, display: 'flex', alignItems: 'center', gap: 0.5, color: C.teal, fontSize: 10, fontWeight: 700 }}>
													<CheckIcon sx={{ fontSize: 12 }} /> {q.answers.length} {q.answers.length === 1 ? 'doctor' : 'doctors'} answered
												</Box>
											)}
										</Box>
										{open && ans && (
											<Box sx={{ mt: 1.25, bgcolor: '#F1F6F6', borderRadius: '10px', p: 1.5, display: 'flex', gap: 1.25 }}>
												<Box sx={{ width: 26, height: 26, borderRadius: '50%', bgcolor: '#DCE8F8', color: '#3D63B8', fontSize: 9.5, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' }}>
													{ans.doctor_avatar ? <Box component="img" src={buildS3Url(ans.doctor_avatar)} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initialsOf(ans.doctor_name)}
												</Box>
												<Box sx={{ minWidth: 0 }}>
													<Typography sx={{ fontSize: 11, fontWeight: 800, color: C.dark, lineHeight: 1.25 }}>{ans.doctor_name}</Typography>
													<Typography sx={{ fontSize: 9.5, color: C.muted }}>{ans.doctor_specialty}</Typography>
													<Typography sx={{ mt: 0.75, fontSize: 10.5, lineHeight: 1.5, color: C.dark, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{ans.answer}</Typography>
													<Box sx={{ mt: 0.75, display: 'flex', gap: 2, fontSize: 10, fontWeight: 800 }}>
														<Box onClick={() => navigate(ROUTES.PUBLIC.HEALTH_QUESTION_DETAIL.replace(':id', q.id))} sx={{ color: C.teal, cursor: 'pointer' }}>Read full answer</Box>
														<Box onClick={() => void markHelpful(ans.id)} sx={{ color: helpful.has(ans.id) ? '#13854E' : C.dark, cursor: 'pointer' }}>
															{helpful.has(ans.id) ? 'Thanks for your feedback' : 'Was this helpful?'}
														</Box>
													</Box>
												</Box>
											</Box>
										)}
									</Box>
								)
							})}
						</Box>
					</Box>
				</Box>
			</Wrap>
		</Box>
	)
}

const GROUP_TONES = [
	{ bg: '#E9E4F7', c: '#6B56C0' },
	{ bg: '#FBEBCB', c: '#C98A14' },
	{ bg: '#DCEAEA', c: '#2B6F71' },
	{ bg: '#FBE0EC', c: '#C2477F' },
]

function Learn() {
	const navigate = useNavigate()
	const tabs: { label: string; type: BlogContentType }[] = [
		{ label: 'Articles', type: 'article' },
		{ label: 'Blogs', type: 'blog' },
	]
	const [tab, setTab] = useState(tabs[0])
	const { items: posts, loading } = useList<BlogPost>(async () => (await listBlogs(undefined, 1, 12, true, tab.type)).data, [tab.type])
	const { items: groups, setItems: setGroups, loading: lGroups } = useList<CommunityGroup>(async () => (await listCommunityGroups(true, { limit: 12 })).data)
	const { toggle, busy } = useGroupJoin()
	const rail = useRef<HTMLDivElement>(null)
	const [edge, setEdge] = useState({ start: true, end: false })
	const updateEdge = () => {
		const el = rail.current
		if (!el) return
		setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 })
	}
	useEffect(() => {
		const t = window.setTimeout(updateEdge, 50)
		window.addEventListener('resize', updateEdge)
		return () => {
			window.clearTimeout(t)
			window.removeEventListener('resize', updateEdge)
		}
	}, [posts, loading])

	return (
		<Box sx={{ bgcolor: '#fff', py: 6 }}>
			<Wrap>
				<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
					<Box>
						<Eyebrow>Learn</Eyebrow>
						<SectionTitle>Health reads &amp; communities</SectionTitle>
						<Typography sx={{ mt: 1, color: C.muted, fontSize: 13.5 }}>Written and reviewed by doctors.</Typography>
					</Box>
					<Box
						onClick={() => navigate(`${ROUTES.BLOGS.LIST}?type=${tab.type}`)}
						sx={{ display: 'flex', alignItems: 'center', color: C.teal, fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', pb: 0.5 }}
					>
						See all {tab.label.toLowerCase()}
						<ChevronRightIcon sx={{ fontSize: 18 }} />
					</Box>
				</Box>
				<Box sx={{ mt: 2.5, display: 'flex', gap: 1 }}>
					{tabs.map((t) => (
						<Box
							key={t.type}
							onClick={() => setTab(t)}
							sx={{ px: 2, py: 0.75, borderRadius: '99px', fontSize: 12, fontWeight: 800, cursor: 'pointer', bgcolor: tab.type === t.type ? C.teal : '#fff', color: C.dark, ...(tab.type === t.type && { color: '#fff' }), border: `1px solid ${tab.type === t.type ? C.teal : '#E4ECEC'}` }}
						>
							{t.label}
						</Box>
					))}
				</Box>

				<Box sx={{ mt: 2.5, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 2fr' }, gap: 2.5, alignItems: 'stretch' }}>
					{/* communities */}
					<Box sx={{ border: '1px solid #E9EFF0', borderRadius: '16px', p: 2.25, bgcolor: '#fff', boxShadow: '0 1px 3px rgba(18,55,62,0.04)', display: 'flex', flexDirection: 'column', minHeight: 0, maxHeight: { md: 420 } }}>
						<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
							<Typography sx={{ fontSize: 15, fontWeight: 800, color: C.dark }}>Communities</Typography>
							<Box onClick={() => navigate(ROUTES.COMMUNITIES.LIST)} sx={{ display: 'flex', alignItems: 'center', color: C.teal, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
								Explore
								<ChevronRightIcon sx={{ fontSize: 17 }} />
							</Box>
						</Box>
						<Typography sx={{ fontSize: 11, color: C.muted, mt: 0.75, lineHeight: 1.45 }}>Talk to people going through the same thing, with doctors in the room.</Typography>
						<Box sx={{ mt: 1.25, flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
							{lGroups && <CardSkeletons n={4} h={40} />}
							{groups.map((g) => {
								const idx = groups.indexOf(g)
								const a = GROUP_TONES[idx % GROUP_TONES.length]
								return (
									<Box key={g.id} sx={{ flex: '1 0 auto', display: 'flex', alignItems: 'center', gap: 1.25, py: 1.25, borderTop: '1px solid #EEF3F3' }}>
										<Box sx={{ width: 34, height: 34, borderRadius: '10px', bgcolor: a.bg, color: a.c, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
											<GroupsOutlinedIcon sx={{ fontSize: 18 }} />
										</Box>
										<Box onClick={() => navigate(ROUTES.COMMUNITIES.DETAIL.replace(':groupId', g.id))} sx={{ flex: 1, minWidth: 0, cursor: 'pointer' }}>
											<Typography sx={{ fontSize: 12.5, fontWeight: 800, color: C.dark, lineHeight: 1.3 }} noWrap>{g.name}</Typography>
											<Typography sx={{ fontSize: 10, color: C.muted, lineHeight: 1.35 }} noWrap>{[g.category, g.group_type].filter(Boolean).join(' · ')}</Typography>
										</Box>
										<Button
											disabled={busy}
											onClick={() => void toggle(g.id, !!g.is_joined, (j) => setGroups((prev) => prev.map((x) => (x.id === g.id ? { ...x, is_joined: j } : x))))}
											variant={g.is_joined ? 'contained' : 'outlined'}
											disableElevation
											size="small"
											sx={{ minWidth: 52, color: g.is_joined ? '#fff' : C.dark, bgcolor: g.is_joined ? C.teal : undefined, borderColor: C.teal, borderWidth: 1.5, textTransform: 'none', fontWeight: 800, borderRadius: '99px', py: 0.35, fontSize: 11.5 }}
										>
											{g.is_joined ? 'Joined' : 'Join'}
										</Button>
									</Box>
								)
							})}
						</Box>
					</Box>
					{/* article carousel */}
					<Box sx={{ position: 'relative', minWidth: 0 }}>
						<Box
							ref={rail}
							onScroll={updateEdge}
							sx={{ display: 'flex', gap: 2, overflowX: 'auto', scrollSnapType: 'x proximity', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' }, pb: 0.5 }}
						>
							{loading && <Skeleton variant="rounded" height={300} sx={{ flex: '0 0 100%' }} />}
							{!loading && posts.length === 0 && <Typography sx={{ fontSize: 13, color: C.muted }}>Nothing published here yet.</Typography>}
							{posts.map((p) => (
								<Box
									key={p.id}
									sx={{
										flex: '0 0 300px',
										scrollSnapAlign: 'start',
										display: 'flex',
										'& > *': { flex: 1 },
										'& > a > div:first-of-type': { flex: 1, display: 'flex' },
										'& > a > div:first-of-type > div': { height: '100% !important', flex: 1 },
									}}
								>
									<ReadCard post={p} />
								</Box>
							))}
						</Box>
						{!edge.end && posts.length > 1 && (
							<Box
								component="button"
								type="button"
								aria-label="Next"
								onClick={() => rail.current?.scrollBy({ left: 316, behavior: 'smooth' })}
								sx={{ position: 'absolute', right: -6, top: '40%', width: 30, height: 30, borderRadius: '50%', border: `1px solid ${C.line}`, bgcolor: '#fff', boxShadow: cardShadow, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', p: 0, color: C.dark }}
							>
								<ChevronRightIcon sx={{ fontSize: 18 }} />
							</Box>
						)}
					</Box>

				</Box>
			</Wrap>
		</Box>
	)
}

function ProviderCta() {
	const navigate = useNavigate()
	const soon = () => toast.info('The Karolahealth app is coming soon.')
	return (
		<Box sx={{ bgcolor: '#F3F7F8', borderTop: '1px solid #E9EFF0', py: 5 }}>
			<Wrap sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
				<Box sx={{ bgcolor: '#fff', border: '1px solid #E9EFF0', borderRadius: '20px', px: 3.5, py: 3.5 }}>
					<Typography sx={{ fontSize: 18, fontWeight: 800, color: C.dark }}>Are you a doctor, nurse or physio?</Typography>
					<Typography sx={{ mt: 0.75, fontSize: 12, color: C.muted }}>Join Karolahealth to get bookings and visit requests near you.</Typography>
					<Button onClick={() => navigate(ROUTES.PUBLIC.WELCOME_DOCTOR)} variant="outlined" sx={{ mt: 2.5, color: C.dark, borderColor: '#D8E2E3', textTransform: 'none', fontWeight: 800, fontSize: 12.5, borderRadius: '10px', px: 2.5, py: 1 }}>
						Join as a provider
					</Button>
				</Box>
				<Box sx={{ bgcolor: '#E1EDEB', borderRadius: '20px', px: 3.5, py: 3.5 }}>
					<Typography sx={{ fontSize: 18, fontWeight: 800, color: C.dark }}>Get the Karolahealth app</Typography>
					<Typography sx={{ mt: 0.75, fontSize: 12, color: '#52696D' }}>Track your nurse live, get reminders and keep family records.</Typography>
					<Box sx={{ mt: 2.5, display: 'flex', gap: 1 }}>
						{['App Store', 'Google Play'].map((l) => (
							<Button key={l} onClick={soon} variant="contained" disableElevation sx={{ bgcolor: '#2B6F71', '&:hover': { bgcolor: C.dark }, textTransform: 'none', fontWeight: 800, fontSize: 12, borderRadius: '10px', px: 2.25, py: 1 }}>
								{l}
							</Button>
						))}
					</Box>
				</Box>
			</Wrap>
		</Box>
	)
}

export default function DashboardPageV2() {
	const navigate = useNavigate()
	const [picker, setPicker] = useState<'radiology' | 'ancillary' | 'allied' | 'therapeutic' | null>(null)

	const [origin, setOrigin] = useState<DOMRect | null>(null)
	const onService = (key: string, tile?: HTMLElement | null) => {
		setOrigin(tile?.getBoundingClientRect() ?? null)
		if (key === 'appointments') navigate(ROUTES.DOCTORS.SEARCH)
		else if (key === 'lab') navigate(ROUTES.LAB.HOME)
		else if (key === 'pharmacy') toast.info('Medicine delivery is coming soon in your area.')
		else if (key === 'radiology' || key === 'ancillary') setPicker(key)
		else if (key === 'more') setPicker('allied')
		else toast.info('This service is coming soon.')
	}

	return (
		<Box sx={{ bgcolor: '#fff', fontFamily: 'Inter, sans-serif', overflowX: 'hidden' }}>
			<Hero onService={onService} />
			<EmergencyStrip />
			<PromoCards />
			<FindDoctor />
			<LabTests />
			<Trust />
			<AskDoctor />
			<Learn />
			<ProviderCta />

			<ScanTypeSelectorModal open={picker === 'radiology'} onClose={() => setPicker(null)} />
			<CareAtHomeDialog open={picker === 'ancillary'} origin={origin} onClose={() => setPicker(null)} />
			<MoreServicesDialog open={picker === 'allied'} origin={origin} onClose={() => setPicker(null)} />
			<TherapeuticSelectorModal open={picker === 'therapeutic'} onClose={() => setPicker(null)} />
		</Box>
	)
}

// One hospital: beds free now by type, where it is and how to call it.
import { Box } from '@mui/material'
import { useCallback } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import Breadcrumbs from '../../../components/common/Breadcrumbs/Breadcrumbs'
import DeskButton from '../../../components/common/Button/DeskButton'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import { USER_ROLES } from '../../../constants/constants'
import { ROUTES } from '../../../constants/routes'
import { useAuth } from '../../../hooks/useAuth'
import { fetchIcuHospital, type IcuHospital } from '../../../services/icuService'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import {
	agoLabel,
	BED_INFO,
	bedLevel,
	directionsLink,
	fullAddress,
	hospitalTypeLabel,
	isStale,
	phoneLabel,
	telLink,
} from '../icuFormat'
import { Card, CardTitle, LevelPill, Pill } from '../IcuParts'
import { HospitalDetailBodySkeleton, HospitalHeroSkeleton } from '../IcuSkeletons'
import { AmbulanceBanner, ErrorBox, TealHero } from './PatientParts'
import { announceCall, PAGE_WIDTH } from './patientShared'
import { useLiveData } from './useLiveData'
import { usePosition } from './usePosition'

const KEEP_READY = ["Patient's age and current condition", 'Type of ICU bed needed', 'Where the patient is right now']

async function share(hospital: IcuHospital) {
	const text = `${hospital.name}, ${fullAddress(hospital)}. ICU helpdesk ${phoneLabel(hospital.helpdesk_number)}. ${directionsLink(hospital)}`
	try {
		if (navigator.share) await navigator.share({ title: hospital.name, text })
		else {
			await navigator.clipboard.writeText(text)
			toast.success('Hospital details copied')
		}
	} catch (e) {
		// closing the share sheet is not a failure
		if ((e as Error).name !== 'AbortError') toast.error('Could not share the details.')
	}
}

export default function IcuHospitalPage() {
	const { role } = useAuth()
	const { hospitalId = '' } = useParams()
	const position = usePosition()

	const load = useCallback(
		() => fetchIcuHospital(hospitalId, position?.latitude, position?.longitude),
		[hospitalId, position]
	)
	const {
		data: hospital,
		error,
		retry,
	} = useLiveData(load, position !== undefined, 'We could not load this hospital.')

	// open to visitors who are not logged in; only a logged-in non-patient (doctor, admin...) is sent away
	if (role && role !== USER_ROLES.PATIENT) return <Navigate to={ROUTES.ROOT} replace />

	const crumbs = [{ label: 'Find ICU beds', to: ROUTES.ICU.HOME }, { label: hospital?.name ?? 'Hospital' }]

	if (!hospital) {
		if (error) {
			return (
				<Box sx={{ ...PAGE_WIDTH, py: '24px' }}>
					<Breadcrumbs items={crumbs} />
					<ErrorBox message={error} onRetry={retry} />
				</Box>
			)
		}
		return (
			<Box sx={{ bgcolor: DESK.page, color: DESK.ink, pb: '40px' }}>
				<TealHero>
					<Box sx={{ '& nav, & nav a, & nav b': { color: DESK.raised } }}>
						<Breadcrumbs items={crumbs} />
					</Box>
					<HospitalHeroSkeleton />
				</TealHero>
				<Box sx={{ ...PAGE_WIDTH, pt: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
					<HospitalDetailBodySkeleton />
				</Box>
			</Box>
		)
	}

	const updated = `Updated ${agoLabel(hospital.updated_minutes_ago)}`
	const callButton = (label: string) => (
		<Box component="span" onClick={() => announceCall(hospital.helpdesk_number)}>
			<DeskButton label={label} icon={DESK_ICONS.phone} kind="primary" href={telLink(hospital.helpdesk_number)} />
		</Box>
	)

	return (
		<Box sx={{ bgcolor: DESK.page, color: DESK.ink, pb: '40px' }}>
			<TealHero>
				<Box sx={{ '& nav, & nav a, & nav b': { color: DESK.raised } }}>
					<Breadcrumbs items={crumbs} />
				</Box>
				<Box sx={{ mt: '16px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '20px' }}>
					<Box
						sx={{
							width: 72,
							height: 72,
							borderRadius: '14px',
							bgcolor: DESK.raised,
							color: DESK.primary,
							overflow: 'hidden',
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
						}}
					>
						{hospital.photo_url ? (
							<Box
								component="img"
								src={hospital.photo_url}
								alt=""
								sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
							/>
						) : (
							<DeskIcon d={DESK_ICONS.clinic} size={28} />
						)}
					</Box>
					<Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
						<Box component="h1" sx={{ m: 0, fontSize: { xs: 24, md: 34 }, fontWeight: 800 }}>
							{hospital.name}
						</Box>
						<Box
							sx={{
								mt: '8px',
								display: 'flex',
								flexWrap: 'wrap',
								alignItems: 'center',
								gap: '12px',
								fontSize: 14,
							}}
						>
							<Pill bg="#FFFFFF26" fg="#FFFFFF">
								{hospitalTypeLabel(hospital.hospital_type)}
							</Pill>
							<span>
								{[
									hospital.area,
									hospital.distance_km != null ? `${hospital.distance_km} km` : null,
									updated,
								]
									.filter(Boolean)
									.join(' · ')}
							</span>
						</Box>
					</Box>
					<Box sx={{ display: 'flex', gap: '12px' }}>
						<DeskButton
							label="Share"
							icon={DESK_ICONS.share}
							fullWidth={false}
							onClick={() => share(hospital)}
						/>
						<Box onClick={() => announceCall(hospital.helpdesk_number)}>
							<DeskButton
								label="Call ICU helpdesk"
								icon={DESK_ICONS.phone}
								fullWidth={false}
								href={telLink(hospital.helpdesk_number)}
							/>
						</Box>
					</Box>
				</Box>
			</TealHero>

			<Box sx={{ ...PAGE_WIDTH, pt: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
				<AmbulanceBanner />
				{(!hospital.accepting_admissions || isStale(hospital.updated_minutes_ago)) && (
					<Box
						sx={{
							p: '14px 18px',
							borderRadius: '14px',
							bgcolor: DESK.warningSoft,
							color: DESK.warning,
							fontWeight: 800,
						}}
					>
						{!hospital.accepting_admissions
							? 'This hospital is not accepting new admissions now.'
							: `${updated}. These numbers may be out of date: call to confirm.`}
					</Box>
				)}

				<Box
					sx={{
						display: 'grid',
						gridTemplateColumns: { xs: '1fr', lg: '1fr 424px' },
						gap: '24px',
						alignItems: 'start',
					}}
				>
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
						<Card sx={{ p: 0, overflow: 'hidden' }}>
							<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px', p: '22px' }}>
								<Box sx={{ flexGrow: 1 }}>
									<CardTitle>Beds free now</CardTitle>
								</Box>
								<Box sx={{ fontSize: 13, color: DESK.muted }}>{updated}</Box>
							</Box>
							{hospital.beds.map((bed) => (
								<Box
									key={bed.type}
									sx={{
										display: 'flex',
										alignItems: 'center',
										gap: '16px',
										px: '22px',
										py: '14px',
										borderTop: `1px solid ${DESK.lineSoft}`,
									}}
								>
									<Box sx={{ flexGrow: 1 }}>
										<Box sx={{ fontWeight: 800 }}>{BED_INFO[bed.type].name}</Box>
										<Box sx={{ fontSize: 13, color: DESK.muted }}>
											{BED_INFO[bed.type].patientHint}
										</Box>
									</Box>
									<Box sx={{ color: DESK.muted, fontSize: 13, whiteSpace: 'nowrap' }}>
										<Box component="b" sx={{ fontSize: 22, color: bedLevel(bed.free).fg }}>
											{bed.free}
										</Box>{' '}
										free
									</Box>
									<Box sx={{ width: 96 }}>
										<LevelPill free={bed.free} />
									</Box>
								</Box>
							))}
							<Box sx={{ p: '16px 22px', bgcolor: DESK.page }}>
								<b>{hospital.total_free}</b> ICU beds free · <b>{hospital.ventilators_free}</b>{' '}
								ventilators free
							</Box>
						</Card>

						<Card>
							<CardTitle>Before you call, keep this ready</CardTitle>
							<Box component="ul" sx={{ m: '12px 0 0', p: 0, listStyle: 'none' }}>
								{KEEP_READY.map((item) => (
									<Box
										component="li"
										key={item}
										sx={{ display: 'flex', gap: '10px', py: '5px', fontSize: 14 }}
									>
										<Box component="span" sx={{ color: DESK.primary }}>
											<DeskIcon d={DESK_ICONS.check} size={16} />
										</Box>
										{item}
									</Box>
								))}
							</Box>
						</Card>
					</Box>

					<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
						<Card>
							<CardTitle>Location</CardTitle>
							{hospital.latitude != null && hospital.longitude != null && (
								<Box
									component="iframe"
									title={`Map of ${hospital.name}`}
									loading="lazy"
									referrerPolicy="no-referrer"
									src={`https://maps.google.com/maps?q=${hospital.latitude},${hospital.longitude}&z=15&output=embed`}
									sx={{ mt: '14px', width: '100%', height: 220, border: 0, borderRadius: '12px' }}
								/>
							)}
							<Box sx={{ my: '12px', fontSize: 14 }}>{fullAddress(hospital)}</Box>
							<DeskButton
								label="Get directions"
								icon={DESK_ICONS.send}
								fullWidth={false}
								href={directionsLink(hospital)}
								external
							/>
						</Card>

						<Card>
							<CardTitle>Contact</CardTitle>
							<Box
								sx={{ my: '12px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: 14 }}
							>
								{[
									['ICU helpdesk · 24 hours', hospital.helpdesk_number],
									['Alternate', hospital.alternate_number],
								]
									.filter(([, number]) => number)
									.map(([label, number]) => (
										<Box
											key={label}
											sx={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}
										>
											<Box component="span" sx={{ color: DESK.muted }}>
												{label}
											</Box>
											<Box
												component="a"
												href={telLink(number)}
												sx={{ color: DESK.ink, fontWeight: 800 }}
											>
												{phoneLabel(number)}
											</Box>
										</Box>
									))}
							</Box>
							{callButton('Call ICU helpdesk')}
						</Card>

						<Box
							sx={{
								p: '18px',
								borderRadius: '14px',
								bgcolor: DESK.primaryTint,
								fontSize: 13,
								color: DESK.inkSoft,
							}}
						>
							Bed counts are shared by the hospital and can change quickly. Always call to confirm before
							you travel.
						</Box>
					</Box>
				</Box>
			</Box>
		</Box>
	)
}

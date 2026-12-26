// src/features/doctor/profile/DoctorProfilePage.tsx
import { useState, useMemo, useEffect, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import { Box, Typography } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import { ProfilePageSkeleton } from '../../../components/common/ProfileShell/ProfileSkeleton'
import ProfileShell, { type ProfileNavGroup } from '../../../components/common/ProfileShell/ProfileShell'
import ProfileCard, { PhotoCard } from '../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS, RAIL_TONES } from '../../../components/common/ProfileShell/profileIcons'
import { useHomePath } from '../../../hooks/useGoBack'
import { logout } from '../../auth/authService'
import DoctorPersonalTab from './components/DoctorPersonalTab'
import DoctorProfessionalTab from './components/DoctorProfessionalTab'
import DoctorHospitalsTab from './components/DoctorHospitalsTab'
import DoctorAvailabilityTab from './components/DoctorAvailabilityTab'
import DoctorSettingTab from './components/DoctorSettingTab'
import DoctorFavouritesTab from './components/DoctorFavouritesTab'
import DoctorAchievementsTab, { type AchievementsFormMode } from './components/DoctorAchievementsTab'
import SessionsTab from '../../../components/common/SessionsTab/SessionsTab'
import {
	DoctorProfile,
	DoctorProfilePersonal,
	DoctorProfileProfessional,
	DoctorAdditionalDetail,
} from '../../../types/doctor-profile'
import { getDoctorProfile, mapDoctorProfileApi, updateAdditionalDetails } from '../doctorService'
import { useAuth, setAuth } from '../../../hooks/useAuth'
import { useAvatarChange } from '../../../hooks/useAvatarChange'
import { NO_BACK } from '../../../hooks/useGoBack'

const TITLES: Record<string, { title: string; sub: string }> = {
	personal: { title: 'Personal details', sub: 'Shown on your public profile.' },
	professional: { title: 'Professional & documents', sub: 'Qualifications, certificates and ID.' },
	hospitals: { title: 'My hospitals & clinics', sub: 'Where patients can visit you.' },
	availability: { title: 'Availability', sub: 'Hours are set per clinic.' },
	achievements: { title: 'Achievements', sub: 'Awards, research, publications and memberships.' },
	favourites: { title: 'Favourite doctors', sub: 'Doctors you have saved.' },
	sessions: { title: 'Login & security', sub: 'Devices you are logged in on.' },
	settings: { title: 'Settings', sub: 'Notifications, language, privacy.' },
}

function calcCompletion(doctor: DoctorProfile): number {
	const personalFields = Object.entries(doctor.personal)
		.filter(
			([key]) =>
				!['contactVerified', 'emailVerified', 'avatar', 'languages', 'instagram', 'facebook'].includes(key)
		)
		.map(([, val]) => val as string)
	const langFilled = doctor.personal.languages?.length > 0 ? 1 : 0
	const professionalFields = Object.values(doctor.professional) as string[]
	const allFields = [...personalFields, ...professionalFields]
	const filled = allFields.filter((v) => v && String(v).trim()).length + langFilled
	return Math.round((filled / (allFields.length + 1)) * 100)
}

export default function DoctorProfilePage() {
	const location = useLocation()
	const navigate = useNavigate()
	const homePath = useHomePath()
	const queryParams = new URLSearchParams(location.search)
	const tabFromUrl = queryParams.get('tab')
	const [activeTab, setActiveTab] = useState<string>(
		tabFromUrl === 'additional' ? 'professional' : tabFromUrl || 'personal'
	)
	const [achievementsForm, setAchievementsForm] = useState<AchievementsFormMode>(null)
	const [availabilityHospitalId, setAvailabilityHospitalId] = useState<string | undefined>(undefined)
	const [doctor, setDoctor] = useState<DoctorProfile | null>(null)
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)

	const { role, user, accessToken, refreshToken, lookupData } = useAuth()

	// ── Fetch profile ───────────────────────────────────────────────────────────
	const fetchProfile = useCallback(() => {
		setLoading(true)
		getDoctorProfile()
			.then((res) => {
				if (res.success) {
					setDoctor(mapDoctorProfileApi(res.data))
				} else {
					setError(res.message)
				}
			})
			.catch(() => setError('Failed to load profile'))
			.finally(() => setLoading(false))
	}, [])

	// useEffect(() => {
	// 	fetchProfile()
	// }, [fetchProfile])

	useEffect(() => {
		const loadProfile = async () => {
			setLoading(true)

			try {
				const res = await getDoctorProfile()

				if (res.success) {
					setDoctor(mapDoctorProfileApi(res.data))
				} else {
					setError(res.message)
				}
			} catch {
				setError('Failed to load profile')
			} finally {
				setLoading(false)
			}
		}

		loadProfile()
	}, [])

	const completionPercent = useMemo(() => (doctor ? calcCompletion(doctor) : 0), [doctor])

	const handlePersonalChange = (updated: Partial<DoctorProfilePersonal>) =>
		setDoctor((prev) => (prev ? { ...prev, personal: { ...prev.personal, ...updated } } : prev))

	const handleProfessionalChange = (updated: Partial<DoctorProfileProfessional>) =>
		setDoctor((prev) => (prev ? { ...prev, professional: { ...prev.professional, ...updated } } : prev))

	// the photo is compulsory for doctors: it can be replaced but not removed, so no `remove` is wired
	const { change: handleAvatarChange, busy: avatarBusy } = useAvatarChange({
		current: doctor?.personal.avatar ?? '',
		onChanged: (avatar) => setDoctor((prev) => (prev ? { ...prev, personal: { ...prev.personal, avatar } } : prev)),
		onSaved: (avatar) => setAuth(role!, { ...user!, avatar }, accessToken!, refreshToken!, lookupData),
	})

	const handleHospitalsChange = (hospitals: DoctorProfile['hospitals']) =>
		setDoctor((prev) => (prev ? { ...prev, hospitals } : prev))

	const handleAvailabilityChange = (availability: DoctorProfile['availability']) =>
		setDoctor((prev) => (prev ? { ...prev, availability } : prev))

	const handleAdditionalDetailChange = (updated: Partial<DoctorAdditionalDetail>) =>
		setDoctor((prev) =>
			prev
				? { ...prev, additionalDetail: { ...prev.additionalDetail, ...updated } as DoctorAdditionalDetail }
				: prev
		)

	const handleAdditionalDetailsSave = async () => {
		if (!doctor?.additionalDetail) return
		const payload = {
			treatments: doctor.additionalDetail.treatments.map((t) => t.id),
			areas_of_expertise: doctor.additionalDetail.areas_of_expertise.map((a) => a.id),
		}
		// The screen already holds these values, so there is no reload: a reload swaps the page for its skeleton and drops what is being
		// edited on the tab. A failure is shown by the shared API client and goes back to the caller, which stops its own save.
		await updateAdditionalDetails(payload)
	}

	if (loading) {
		return <ProfilePageSkeleton />
	}

	if (error || !doctor) {
		return (
			<Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
				<Typography variant="body1" sx={{ color: 'error.main' }}>
					{error ?? 'Failed to load profile'}
				</Typography>
			</Box>
		)
	}

	const renderTab = () => {
		switch (activeTab) {
			case 'personal':
				return (
					<DoctorPersonalTab
						data={doctor.personal}
						onChange={handlePersonalChange}
						onSaveSuccess={fetchProfile}
					/>
				)
			case 'professional':
				return (
					<DoctorProfessionalTab
						data={doctor.professional}
						onChange={handleProfessionalChange}
						onSaveSuccess={fetchProfile}
						additional={{
							data: doctor.additionalDetail ?? { treatments: [], areas_of_expertise: [] },
							onChange: handleAdditionalDetailChange,
							onSave: handleAdditionalDetailsSave,
						}}
					/>
				)
			case 'hospitals':
				return (
					<DoctorHospitalsTab
						hospitals={doctor.hospitals}
						onChange={handleHospitalsChange}
						onRefresh={fetchProfile}
						onSetAvailability={(hospitalId) => {
							setAvailabilityHospitalId(hospitalId)
							setActiveTab('availability')
						}}
					/>
				)
			case 'availability':
				return (
					<DoctorAvailabilityTab
						hospitals={doctor.hospitals}
						availability={doctor.availability}
						onChange={handleAvailabilityChange}
						initialHospitalId={availabilityHospitalId}
					/>
				)
			case 'achievements':
				return <DoctorAchievementsTab formMode={achievementsForm} onFormModeChange={setAchievementsForm} />
			case 'favourites':
				return <DoctorFavouritesTab />
			case 'sessions':
				return <SessionsTab />
			case 'settings':
				return <DoctorSettingTab />
			default:
				return (
					<ProfileCard>
						<Box sx={{ color: 'text.secondary', textAlign: 'center' }}>Coming soon...</Box>
					</ProfileCard>
				)
		}
	}

	const handleLogout = async () => {
		await logout()
		navigate('/login')
	}

	const tone = (t: readonly [string, string]) => ({ tileBg: t[0], tileInk: t[1] })
	const groups: ProfileNavGroup[] = [
		{
			title: 'YOUR PRACTICE',
			items: [
				{
					id: 'personal',
					label: 'Personal details',
					sub: 'Name, languages, contact, email',
					icon: PROFILE_ICONS.user,
					...tone(RAIL_TONES.teal),
				},
				{
					id: 'professional',
					label: 'Professional & documents',
					sub: 'Qualifications, certificates, ID',
					icon: PROFILE_ICONS.steth,
					...tone(RAIL_TONES.lilac),
				},
				{
					id: 'hospitals',
					label: 'My hospitals & clinics',
					sub: `${doctor.hospitals?.length ?? 0} places · fees and consultation rules`,
					icon: PROFILE_ICONS.hosp,
					...tone(RAIL_TONES.blue),
				},
				{
					id: 'availability',
					label: 'Availability',
					sub: 'Hours and date overrides for each clinic',
					icon: PROFILE_ICONS.cal,
					...tone(RAIL_TONES.sand),
				},
				{
					id: 'achievements',
					label: 'Achievements',
					sub: 'Awards and memberships',
					icon: PROFILE_ICONS.grad,
					...tone(RAIL_TONES.green),
				},
				{
					id: 'favourites',
					label: 'Favourite doctors',
					sub: 'Doctors you have saved',
					icon: PROFILE_ICONS.heart,
					...tone(RAIL_TONES.lilac),
				},
			],
		},
		{
			title: 'APP',
			items: [
				{
					id: 'settings',
					label: 'Settings',
					sub: 'Notifications, language, privacy',
					icon: PROFILE_ICONS.gear,
					...tone(RAIL_TONES.blue),
				},
				{
					id: 'sessions',
					label: 'Login & security',
					sub: 'Logged-in devices',
					icon: PROFILE_ICONS.lock,
					...tone(RAIL_TONES.green),
				},
			],
		},
	]
	const section = TITLES[activeTab] ?? TITLES.personal
	const inAchievementForm = activeTab === 'achievements' && achievementsForm !== null

	return (
		<ProfileShell
			identity={{
				name: doctor.personal.name,
				avatar: doctor.personal.avatar,
				line: doctor.specialization,
				completion: completionPercent,
			}}
			groups={groups}
			activeId={activeTab}
			onSelect={(id) => {
				setAchievementsForm(null)
				setActiveTab(id)
			}}
			onLogout={() => void handleLogout()}
			onHome={() => navigate(homePath, NO_BACK)}
			crumbs={['My profile', section.title]}
			title={
				inAchievementForm
					? achievementsForm === 'edit'
						? 'Edit achievement'
						: 'Add new achievement'
					: section.title
			}
			subtitle={
				inAchievementForm
					? 'Highlight your awards, certifications, research and publications to build trust with patients and peers.'
					: section.sub
			}
			back={
				inAchievementForm
					? { label: 'Back to achievements', onClick: () => setAchievementsForm(null) }
					: undefined
			}
		>
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
				{activeTab === 'personal' && (
					<PhotoCard
						name={doctor.personal.name}
						sub={doctor.specialization}
						avatar={doctor.personal.avatar}
						busy={avatarBusy}
						onPick={handleAvatarChange}
						required
					/>
				)}
				{renderTab()}
			</Box>
		</ProfileShell>
	)
}

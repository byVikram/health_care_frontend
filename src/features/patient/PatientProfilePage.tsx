// src/features/patient/PatientProfilePage.tsx
import { useState, useMemo, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Box } from '@mui/material'
import { ProfileCardsSkeleton } from '../../components/common/ProfileShell/ProfileSkeleton'
import DeskButton from '../../components/common/Button/DeskButton'
import ProfileShell, { type ProfileNavGroup } from '../../components/common/ProfileShell/ProfileShell'
import ProfileCard, { PhotoCard, ProfileGrid, SaveBar } from '../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS, RAIL_TONES } from '../../components/common/ProfileShell/profileIcons'
import PersonalTab from './components/PersonalTab'
import MedicalTab from './components/MedicalTab'
import LifeStyleTab from './components/LifeStyleTab'
import { BodyBloodCard, EmergencyContactCard } from './components/BodyBloodCards'
import { Patient, PatientPersonal, PatientMedical, PatientLifeStyle } from '../../types/patient'
import { updatePatientProfile, getPatientDetails } from './patientService'
import { toast } from 'react-toastify'
import { useAvatarChange } from '../../hooks/useAvatarChange'
import { useAuth, setAuth, accountHolderId } from '../../hooks/useAuth'
import { useFamilyMembers } from '../../hooks/useFamilyMembers'
import { useHomePath } from '../../hooks/useGoBack'
import { logout } from '../auth/authService'
import PatientSettingTab from './components/SettingsTab'
import SessionsTab from '../../components/common/SessionsTab/SessionsTab'
import PatientAddressesTab from './components/PatientAddressesTab'
import PatientFamilySection from './components/PatientFamilySection'
import FamilyMemberModal from './components/FamilyMemberModal'

const EMPTY_PATIENT: Patient = {
	id: '',
	personal: {
		name: '',
		contact_number: '',
		contact_verified: false,
		email: '',
		email_verified: false,
		gender: '',
		date_of_birth: '',
		blood_group: '',
		marital_status: '',
		height: '',
		weight: '',
		emergency_contact: { name: '', number: '' },
		location: '',
		avatar: '',
	},
	medical: {
		allergies: [],
		chronic_conditions: [],
		current_medications: [],
		past_surgeries: [],
		family_history: [],
	},
	lifestyle: {
		smoking_status: '',
		alcohol_consumption: '',
		activity_level: '',
		diet_type: '',
		sleep_hours: '',
	},
}

/** The screens of the profile (the rail rows). */
type Section = 'personal' | 'health' | 'family' | 'addr' | 'settings' | 'security'

/** Maps the `?tab=` of a link (the account menu and old links use the earlier tab names) to a screen. */
function sectionOf(tab: string | null): Section | null {
	switch (tab) {
		case 'personal':
			return 'personal'
		case 'medical':
		case 'lifestyle':
		case 'health':
			return 'health'
		case 'family':
			return 'family'
		case 'addresses':
		case 'addr':
			return 'addr'
		case 'settings':
			return 'settings'
		case 'sessions':
		case 'security':
			return 'security'
		default:
			return null
	}
}

const TITLES: Record<Section, { title: string; sub: string }> = {
	personal: { title: 'Personal details', sub: 'Used on bookings and reports.' },
	health: { title: 'Health details', sub: 'Shared with your care team only.' },
	family: { title: 'Family members', sub: 'Book and manage care for them.' },
	addr: { title: 'Saved addresses', sub: 'For home visits and sample pickup.' },
	settings: { title: 'Settings', sub: 'Changes save automatically.' },
	security: { title: 'Login & security', sub: 'Devices you are logged in on.' },
}

function calcCompletion(patient: Patient): number {
	const personalFields = Object.entries(patient.personal)
		.filter(([key]) => !['contact_verified', 'email_verified', 'avatar', 'emergency_contact'].includes(key))
		.map(([, val]) => val as string)
	const ecFields = [patient.personal.emergency_contact.name, patient.personal.emergency_contact.number]

	// For medical fields (string[]), count as filled if the array has at least one entry
	const medicalValues = Object.values(patient.medical).map((arr) =>
		Array.isArray(arr) ? (arr.length > 0 ? 'filled' : '') : arr
	)

	const allFields = [
		...personalFields,
		...ecFields,
		...medicalValues,
		...Object.values(patient.lifestyle),
	]
	const filled = allFields.filter((v) => v && String(v).trim()).length
	return Math.round((filled / allFields.length) * 100)
}

export default function PatientProfilePage() {
	// The account menu opens a screen through the link (?tab=settings); it is followed again when the link changes while this
	// page is already open (Settings picked from the menu while on the profile).
	const tabFromUrl = useSearchParams()[0].get('tab')
	const [activeTab, setActiveTab] = useState<Section>(sectionOf(tabFromUrl) || 'personal')
	const [patient, setPatient] = useState<Patient>(EMPTY_PATIENT)
	const [loading, setLoading] = useState(false)
	const { role, user, accessToken, refreshToken, lookupData } = useAuth()
	const navigate = useNavigate()
	const homePath = useHomePath()

	// Whose details this page shows and saves: the signed-in patient (the account holder) or one of their family
	// members, chosen on the Family members screen. Choosing one never changes who is signed in; the backend still checks the
	// caller is that member's guardian on every request. `memberId` is set only for a family member (a photo change
	// must go to that person).
	const selfId = accountHolderId({ lookupData, user })
	const { members, loading: membersLoading } = useFamilyMembers()
	const [selectedPatientId, setSelectedPatientId] = useState('') // '' = the account holder
	const activePatientId = selectedPatientId || selfId
	const memberId = selectedPatientId && selectedPatientId !== selfId ? selectedPatientId : undefined
	const member = memberId ? members.find((m) => m.id === memberId) : undefined
	const [memberModal, setMemberModal] = useState(false)

	useEffect(() => {
		const section = sectionOf(tabFromUrl)
		if (section) {
			setActiveTab(section)
			setSelectedPatientId('')
		}
	}, [tabFromUrl])

	const [dirtyPersonal, setDirtyPersonal] = useState<Partial<PatientPersonal>>({})
	const [dirtyMedical, setDirtyMedical] = useState<Partial<PatientMedical>>({})
	const [dirtyLifeStyle, setDirtyLifeStyle] = useState<Partial<PatientLifeStyle>>({})

	useEffect(() => {
		const fetchPatient = async () => {
			try {
				setLoading(true)
				if (!activePatientId) {
					toast.error('We could not find your patient profile. Please log in again.')
					return
				}
				const data = await getPatientDetails(activePatientId)
				setPatient(data.data)
				// unsaved edits belong to the person they were typed for
				setDirtyPersonal({})
				setDirtyMedical({})
				setDirtyLifeStyle({})
			} catch (err) {
				console.error('Failed to load patient:', err)
			} finally {
				setLoading(false)
			}
		}
		fetchPatient()
	}, [activePatientId])

	const completionPercent = useMemo(() => calcCompletion(patient), [patient])

	const handlePersonalChange = (updated: Partial<PatientPersonal>) => {
		setPatient((prev) => ({ ...prev, personal: { ...prev.personal, ...updated } }))
		setDirtyPersonal((prev) => ({ ...prev, ...updated }))
	}

	const handleMedicalChange = (updated: Partial<PatientMedical>) =>
		setPatient((prev) => ({ ...prev, medical: { ...prev.medical, ...updated } }))

	const handleLifeStyleChange = (updated: Partial<PatientLifeStyle>) =>
		setPatient((prev) => ({ ...prev, lifestyle: { ...prev.lifestyle, ...updated } }))

	const handleMedicalDirtyChange = (updated: Partial<PatientMedical>) =>
		setDirtyMedical((prev) => ({ ...prev, ...updated }))

	const handleLifeStyleDirtyChange = (updated: Partial<PatientLifeStyle>) =>
		setDirtyLifeStyle((prev) => ({ ...prev, ...updated }))

	const handleMedicalUpdate = (updated: Partial<PatientMedical>) => {
		handleMedicalChange(updated)
		handleMedicalDirtyChange(updated)
	}

	const handleLifeStyleUpdate = (updated: Partial<PatientLifeStyle>) => {
		handleLifeStyleChange(updated)
		handleLifeStyleDirtyChange(updated)
	}

	const { change: handleAvatarChange, remove: handleAvatarRemove, busy: avatarBusy } = useAvatarChange({
		current: patient.personal.avatar ?? '',
		patientId: memberId,
		onChanged: (avatar) => setPatient((prev) => ({ ...prev, personal: { ...prev.personal, avatar } })),
		// keep the header's copies in step: the account list entry of the person whose photo changed and, only when it
		// is the signed-in patient's own photo, the signed-in user's avatar
		onSaved: (avatar) =>
			setAuth(
				role!,
				memberId ? user! : { ...user!, avatar },
				accessToken!,
				refreshToken!,
				lookupData && {
					...lookupData,
					patient_profiles: lookupData.patient_profiles.map((p) =>
						p.id === (memberId ?? selfId) ? { ...p, avatar_s3_key: avatar } : p
					),
				}
			),
	})

	const handlePersonalSave = async () => {
		if (!Object.keys(dirtyPersonal).length) return
		const res = await updatePatientProfile(patient.id, dirtyPersonal)
		toast.success(res.message || 'Personal details updated')
		setDirtyPersonal({})
	}

	const handleMedicalSave = async () => {
		if (!Object.keys(dirtyMedical).length) return
		const res = await updatePatientProfile(patient.id, dirtyMedical)
		toast.success(res.message || 'Medical details updated')
		setDirtyMedical({})
	}

	const handleLifeStyleSave = async () => {
		if (!Object.keys(dirtyLifeStyle).length) return
		const res = await updatePatientProfile(patient.id, dirtyLifeStyle)
		toast.success(res.message || 'Life style details updated')
		setDirtyLifeStyle({})
	}

	// the Health screen has one save for the medical and the lifestyle cards
	const healthDirty =
		Object.keys(dirtyMedical).length > 0 || Object.keys(dirtyLifeStyle).length > 0 || Object.keys(dirtyPersonal).length > 0
	const [healthSaving, setHealthSaving] = useState(false)
	const handleHealthSave = async () => {
		setHealthSaving(true)
		try {
			// blood group, height, weight and the emergency contact are part of the personal record
			await handlePersonalSave()
			await handleMedicalSave()
			await handleLifeStyleSave()
		} finally {
			setHealthSaving(false)
		}
	}

	const handleLogout = async () => {
		await logout()
		navigate('/login')
	}

	const familyMembers = members.filter((m) => !m.isSelf)
	const incompleteCount = familyMembers.filter((m) => !m.isComplete).length

	const groups: ProfileNavGroup[] = [
		{
			title: 'ABOUT YOU',
			items: [
				{ id: 'personal', label: 'Personal details', sub: 'Name, date of birth, contact', icon: PROFILE_ICONS.user, tileBg: RAIL_TONES.teal[0], tileInk: RAIL_TONES.teal[1] },
				{ id: 'health', label: 'Health details', sub: 'Allergies, conditions, medicines, emergency contacts', icon: PROFILE_ICONS.heart, tileBg: RAIL_TONES.peach[0], tileInk: RAIL_TONES.peach[1] },
				{
					id: 'family',
					label: 'Family members',
					sub: familyMembers.map((m) => m.name).join(', ') || 'Add the people you care for',
					icon: PROFILE_ICONS.fam,
					tileBg: RAIL_TONES.lilac[0],
					tileInk: RAIL_TONES.lilac[1],
					badge: incompleteCount ? `${incompleteCount} incomplete` : undefined,
				},
				{ id: 'addr', label: 'Saved addresses', sub: 'For home visits and sample pickup', icon: PROFILE_ICONS.home, tileBg: RAIL_TONES.green[0], tileInk: RAIL_TONES.green[1] },
			],
		},
		{
			title: 'APP',
			items: [
				{ id: 'settings', label: 'Settings', sub: 'Notifications, language, privacy', icon: PROFILE_ICONS.gear, tileBg: RAIL_TONES.blue[0], tileInk: RAIL_TONES.blue[1] },
				{ id: 'security', label: 'Login & security', sub: 'Logged-in devices', icon: PROFILE_ICONS.lock, tileBg: RAIL_TONES.green[0], tileInk: RAIL_TONES.green[1] },
			],
		},
	]

	const selectSection = (id: string) => {
		setSelectedPatientId('')
		setActiveTab(id as Section)
	}

	// The account holder's own screens (personal, health) always show the account holder; a family member's screen is reached
	// from the Family members screen.
	const showingMember = activeTab === 'family' && !!memberId
	const section = TITLES[activeTab]
	const subject = showingMember ? member?.name || patient.personal.name : patient.personal.name

	const renderBody = () => {
		if (loading) {
			return <ProfileCardsSkeleton cards={3} />
		}

		const personal = (
			<>
				<PhotoCard
					name={patient.personal.name}
					sub={member ? `${member.relationship}` : 'Self'}
					avatar={patient.personal.avatar}
					busy={avatarBusy}
					onPick={handleAvatarChange}
					onRemove={handleAvatarRemove}
				/>
				<PersonalTab
					data={patient.personal}
					onChange={handlePersonalChange}
					onAvatarChange={handleAvatarChange}
					handleSave={handlePersonalSave}
					member={showingMember}
				/>
			</>
		)
		const health = (
			<ProfileGrid>
				<ProfileCard>
					<MedicalTab
						data={patient.medical}
						onChange={handleMedicalUpdate}
						handleSave={handleMedicalSave}
						hideSaveBar
						before={<BodyBloodCard data={patient.personal} onChange={handlePersonalChange} />}
						after={showingMember ? null : <EmergencyContactCard data={patient.personal} onChange={handlePersonalChange} />}
					/>
					<LifeStyleTab data={patient.lifestyle} onChange={handleLifeStyleUpdate} handleSave={handleLifeStyleSave} hideSaveBar />
					<SaveBar dirty={healthDirty} saving={healthSaving} onSave={() => void handleHealthSave()} />
				</ProfileCard>
			</ProfileGrid>
		)

		if (showingMember) {
			return (
				<>
					{personal}
					{health}
					<ProfileCard
						title="Relationship, ID and removal"
						sub="You manage this profile. Their bookings, reports and prescriptions appear under your account."
						action={<DeskButton label="Edit relationship & ID" kind="secondary" onClick={() => setMemberModal(true)} />}
					/>
				</>
			)
		}

		switch (activeTab) {
			case 'personal':
				return personal
			case 'health':
				return health
			case 'family':
				return (
					<PatientFamilySection
						members={familyMembers}
						loading={membersLoading}
						onOpenMember={(id) => {
							setSelectedPatientId(id)
							setActiveTab('family')
						}}
					/>
				)
			case 'settings':
				return <PatientSettingTab />
			case 'security':
				return <SessionsTab />
			case 'addr':
				return <PatientAddressesTab />
			default:
				return null
		}
	}

	return (
		<>
			<ProfileShell
				identity={{
					name: patient.personal.name,
					avatar: patient.personal.avatar,
					line: patient.personal.contact_number,
					verified: patient.personal.contact_verified ? 'Mobile verified' : undefined,
					completion: completionPercent,
				}}
				groups={groups}
				activeId={activeTab}
				onSelect={selectSection}
				onLogout={() => void handleLogout()}
				onHome={() => navigate(homePath)}
				crumbs={showingMember ? ['My profile', 'Family members', subject] : ['My profile', section.title]}
				title={showingMember ? subject : section.title}
				subtitle={showingMember ? `${member?.relationship ?? ''} · some details may be missing` : section.sub}
				back={showingMember ? { label: 'All family members', onClick: () => setSelectedPatientId('') } : undefined}
			>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>{renderBody()}</Box>
			</ProfileShell>
			{memberModal && memberId ? (
				<FamilyMemberModal key={memberId} open memberId={memberId} onClose={() => setMemberModal(false)} />
			) : null}
		</>
	)
}

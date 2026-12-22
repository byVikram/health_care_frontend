// src/features/patient/PatientProfilePage.tsx
import { useState, useMemo, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Box } from '@mui/material'
import { ProfileCardsSkeleton } from '../../components/common/ProfileShell/ProfileSkeleton'
import ProfileShell, { type ProfileNavGroup } from '../../components/common/ProfileShell/ProfileShell'
import ProfileCard, { PhotoCard, ProfileGrid, SaveBar } from '../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS, RAIL_TONES } from '../../components/common/ProfileShell/profileIcons'
import ConfirmModal from '../../components/common/Modal/ConfirmModal'
import PersonalTab from './components/PersonalTab'
import MedicalTab from './components/MedicalTab'
import LifeStyleTab from './components/LifeStyleTab'
import { BodyBloodCard, EmergencyContactCard } from './components/BodyBloodCards'
import { Patient, PatientPersonal, PatientMedical, PatientLifeStyle } from '../../types/patient'
import {
	updatePatientProfile,
	getPatientDetails,
	updateFamilyMember,
	createFamilyMember,
	removeFamilyMember,
} from './patientService'
import { messageOf, numberOrUndefined, relationLabel } from './familyMemberForm'
import { uploadAvatar } from '../../services/avatarService'
import { validatePersonal } from './personalValidation'
import { toast } from 'react-toastify'
import { useAvatarChange } from '../../hooks/useAvatarChange'
import { useAuth, setAuth, accountHolderId } from '../../hooks/useAuth'
import { useFamilyMembers, announceFamilyMembersChanged } from '../../hooks/useFamilyMembers'
import { useHomePath } from '../../hooks/useGoBack'
import { logout } from '../auth/authService'
import PatientSettingTab from './components/SettingsTab'
import SessionsTab from '../../components/common/SessionsTab/SessionsTab'
import PatientAddressesTab, { type AddressScreen } from './components/PatientAddressesTab'
import PatientFamilySection from './components/PatientFamilySection'
import { NO_BACK } from '../../hooks/useGoBack'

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
		emergency_contacts: [],
		location: '',
		avatar: '',
	},
	medical: {
		allergies: [],
		chronic_conditions: [],
		current_medications: [],
		medications: [],
		past_surgeries: [],
		family_history: '',
	},
	lifestyle: {
		smoking_status: '',
		alcohol_consumption: '',
		activity_level: '',
		food_preference: '',
		sleep_hours: '',
		occupation: '',
	},
}

/** The screens of the profile (the rail rows). */
type Section = 'personal' | 'health' | 'lifestyle' | 'family' | 'addr' | 'settings' | 'security'

/** Maps the `?tab=` of a link (the account menu and old links use the earlier tab names) to a screen. */
function sectionOf(tab: string | null): Section | null {
	switch (tab) {
		case 'personal':
			return 'personal'
		case 'medical':
		case 'health':
			return 'health'
		case 'lifestyle':
			return 'lifestyle'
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
	lifestyle: { title: 'Lifestyle', sub: 'Helps doctors give better advice.' },
	family: { title: 'Family members', sub: 'Book and manage care for them.' },
	addr: { title: 'Saved addresses', sub: 'For home visits and sample pickup.' },
	settings: { title: 'Settings', sub: 'Notifications, language, privacy.' },
	security: { title: 'Login & security', sub: 'Devices you are logged in on.' },
}

function calcCompletion(patient: Patient): number {
	const personalFields = Object.entries(patient.personal)
		.filter(
			([key]) =>
				!['contact_verified', 'email_verified', 'avatar', 'emergency_contact', 'emergency_contacts'].includes(
					key
				)
		)
		.map(([, val]) => val as string)
	const contacts = patient.personal.emergency_contacts ?? []
	const ecFields = contacts.length
		? [contacts[0].name, contacts[0].phone]
		: [patient.personal.emergency_contact.name, patient.personal.emergency_contact.number]

	// For medical fields (string[]), count as filled if the array has at least one entry
	const medicalValues = Object.values(patient.medical).map((arr) =>
		Array.isArray(arr) ? (arr.length > 0 ? 'filled' : '') : arr
	)

	const allFields = [...personalFields, ...ecFields, ...medicalValues, ...Object.values(patient.lifestyle)]
	const filled = allFields.filter((v) => v && String(v).trim()).length
	return Math.round((filled / allFields.length) * 100)
}

export default function PatientProfilePage() {
	// The account menu opens a screen through the link (?tab=settings); it is followed again when the link changes while this
	// page is already open (Settings picked from the menu while on the profile).
	const [searchParams, setSearchParams] = useSearchParams()
	const tabFromUrl = searchParams.get('tab')
	const newMemberFromUrl = searchParams.get('new') === '1'
	const memberFromUrl = searchParams.get('member') || ''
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
	// The card at the left is always the account holder, also while a family member's screen is open: their record is kept apart
	const [holder, setHolder] = useState<Patient | null>(null)
	// the add / edit screen of a saved address (null = the list of addresses)
	const [removeId, setRemoveId] = useState<string | null>(null)
	const removeTarget = removeId ? members.find((m) => m.id === removeId) : undefined
	const [removing, setRemoving] = useState(false)
	const [addressScreen, setAddressScreen] = useState<AddressScreen>(null)
	// "Add family member": the same screen as a member's, empty (nothing is created until it is saved)
	const [addingMember, setAddingMember] = useState(newMemberFromUrl)
	const [newMember, setNewMember] = useState<PatientPersonal>(EMPTY_PATIENT.personal)
	const [newMedical, setNewMedical] = useState<PatientMedical>(EMPTY_PATIENT.medical)
	const [newRelation, setNewRelation] = useState('')
	const [newPhoto, setNewPhoto] = useState<File | null>(null)
	const newPhotoUrl = useMemo(() => (newPhoto ? URL.createObjectURL(newPhoto) : undefined), [newPhoto])
	const [addSaving, setAddSaving] = useState(false)
	// the errors of the new member screen show once Save was pressed
	const [addTried, setAddTried] = useState(false)
	// the Save of the Health card is on once something of the health cards (or a photo) was entered
	const addHealthDirty =
		!!newMember.blood_group ||
		!!newMember.height ||
		!!newMember.weight ||
		JSON.stringify(newMedical) !== JSON.stringify(EMPTY_PATIENT.medical) ||
		newPhoto !== null
	const startAddingMember = () => {
		setNewMember(EMPTY_PATIENT.personal)
		setNewMedical(EMPTY_PATIENT.medical)
		setNewRelation('')
		setNewPhoto(null)
		setAddTried(false)
		setAddingMember(true)
	}
	// how the member is related to the account holder (an upper-case value such as SPOUSE); an edit is kept with the member it belongs to
	const savedRelation = member && member.relationship !== 'Family member' ? member.relationship.toUpperCase() : ''
	const [relationEdit, setRelationEdit] = useState<{ id: string; value: string } | null>(null)
	const relation = relationEdit && relationEdit.id === memberId ? relationEdit.value : savedRelation
	const relationDirty = !!memberId && relation !== savedRelation

	useEffect(() => {
		const section = sectionOf(tabFromUrl)
		if (section) {
			setActiveTab(section)
			setSelectedPatientId(section === 'family' ? memberFromUrl : '')
			setAddingMember(section === 'family' && newMemberFromUrl)
		}
	}, [tabFromUrl, newMemberFromUrl, memberFromUrl])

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
				if (activePatientId === selfId) setHolder(data.data)
				else if (selfId) setHolder((await getPatientDetails(selfId)).data)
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
	}, [activePatientId, selfId])

	const holderPatient = memberId ? (holder ?? patient) : patient
	const completionPercent = useMemo(() => calcCompletion(holderPatient), [holderPatient])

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

	const {
		change: handleAvatarChange,
		remove: handleAvatarRemove,
		busy: avatarBusy,
	} = useAvatarChange({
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

	/** Saves the changed personal fields; false when a required field was left empty (nothing is sent, and the reason is shown). */
	const handlePersonalSave = async (): Promise<boolean> => {
		if (!Object.keys(dirtyPersonal).length && !relationDirty) return true
		const problems = validatePersonal(patient.personal, !!memberId, relation)
		const changed = relationDirty ? [...Object.keys(dirtyPersonal), 'relation'] : Object.keys(dirtyPersonal)
		const blocked = changed.find((key) => key in problems)
		if (blocked) {
			toast.error(problems[blocked as keyof typeof problems] || 'Please fill in the required fields.')
			return false
		}
		// a family member's relationship and own mobile number are on the member's record
		const { contact_number, ...rest } = dirtyPersonal
		if (memberId && (relationDirty || 'contact_number' in dirtyPersonal)) {
			await updateFamilyMember(memberId, {
				...(relationDirty ? { relation } : {}),
				...('contact_number' in dirtyPersonal
					? { contact_number: String(contact_number ?? '').trim() || null }
					: {}),
			})
			announceFamilyMembersChanged()
		}
		const payload = memberId ? rest : dirtyPersonal
		const res = Object.keys(payload).length ? await updatePatientProfile(patient.id, payload) : null
		toast.success(res?.message || 'Personal details updated')
		setDirtyPersonal({})
		setRelationEdit(null)
		return true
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

	// the Health screen has one save for the personal record and the medical cards; Lifestyle has its own
	const healthDirty = Object.keys(dirtyMedical).length > 0 || Object.keys(dirtyPersonal).length > 0
	const [healthSaving, setHealthSaving] = useState(false)
	const handleHealthSave = async () => {
		setHealthSaving(true)
		try {
			// blood group, height, weight and the emergency contact are part of the personal record
			if (!(await handlePersonalSave())) return
			await handleMedicalSave()
		} finally {
			setHealthSaving(false)
		}
	}

	const lifestyleDirty = Object.keys(dirtyLifeStyle).length > 0
	const [lifestyleSaving, setLifestyleSaving] = useState(false)
	const handleLifestyleSave = async () => {
		setLifestyleSaving(true)
		try {
			await handleLifeStyleSave()
		} finally {
			setLifestyleSaving(false)
		}
	}

	/** Creates the member from the new-member screen (basics, health details, photo), then opens their screen. */
	const handleAddMember = async (): Promise<boolean> => {
		const problems = validatePersonal(newMember, true, newRelation)
		setAddTried(true)
		if (Object.keys(problems).length) {
			toast.error('Please fill in the required fields.')
			return false
		}
		const name = newMember.name.trim()
		setAddSaving(true)
		try {
			const created = await createFamilyMember({
				name,
				relation: newRelation,
				gender: newMember.gender,
				date_of_birth: newMember.date_of_birth || null,
				contact_number: newMember.contact_number.trim() || null,
			})
			// the rest of the screen: health details and the photo go on the new member's record
			const height = numberOrUndefined(newMember.height)
			const weight = numberOrUndefined(newMember.weight)
			const health = {
				...(newMember.blood_group ? { blood_group: newMember.blood_group } : {}),
				...(height ? { height } : {}),
				...(weight ? { weight } : {}),
				...(newMedical.allergies.length ? { allergies: newMedical.allergies } : {}),
				...(newMedical.chronic_conditions.length ? { chronic_conditions: newMedical.chronic_conditions } : {}),
				...(newMedical.medications.length ? { medications: newMedical.medications } : {}),
			}
			let partial = false
			if (Object.keys(health).length) {
				try {
					await updateFamilyMember(created.id, health)
				} catch {
					partial = true
				}
			}
			if (newPhoto) {
				try {
					await uploadAvatar(newPhoto, created.id)
				} catch {
					partial = true
				}
			}
			toast.success(`${name} added to your family`)
			if (partial) toast.info('Some details were not saved. You can add them on their screen.')
			announceFamilyMembersChanged()
			setAddingMember(false)
			setSelectedPatientId(created.id)
			setActiveTab('family')
			setSearchParams({ tab: 'family', member: created.id }, { replace: true })
			return true
		} catch (error) {
			toast.error(messageOf(error, "Couldn't add the family member. Please try again."))
			return false
		} finally {
			setAddSaving(false)
		}
	}

	const handleRemoveMember = async () => {
		if (!removeId) return
		setRemoving(true)
		try {
			await removeFamilyMember(removeId)
			announceFamilyMembersChanged()
			toast.success(`${(removeTarget?.name || 'They').split(' ')[0]} removed from your family`)
			if (removeId === memberId) setSelectedPatientId('')
		} catch (error) {
			toast.error(messageOf(error, "Couldn't remove this family member. Please try again."))
		} finally {
			setRemoveId(null)
			setRemoving(false)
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
				{
					id: 'personal',
					label: 'Personal details',
					sub: 'Name, date of birth, contact',
					icon: PROFILE_ICONS.user,
					tileBg: RAIL_TONES.teal[0],
					tileInk: RAIL_TONES.teal[1],
				},
				{
					id: 'health',
					label: 'Health details',
					sub: 'Allergies, conditions, medicines, emergency contacts',
					icon: PROFILE_ICONS.heart,
					tileBg: RAIL_TONES.peach[0],
					tileInk: RAIL_TONES.peach[1],
				},
				{
					id: 'lifestyle',
					label: 'Lifestyle',
					sub: 'Smoking, alcohol, activity, sleep',
					icon: PROFILE_ICONS.pulse,
					tileBg: RAIL_TONES.blue[0],
					tileInk: RAIL_TONES.blue[1],
				},
				{
					id: 'family',
					label: 'Family members',
					sub: familyMembers.map((m) => m.name).join(', ') || 'Add the people you care for',
					icon: PROFILE_ICONS.fam,
					tileBg: RAIL_TONES.lilac[0],
					tileInk: RAIL_TONES.lilac[1],
					badge: incompleteCount ? `${incompleteCount} incomplete` : undefined,
				},
				{
					id: 'addr',
					label: 'Saved addresses',
					sub: 'For home visits and sample pickup',
					icon: PROFILE_ICONS.home,
					tileBg: RAIL_TONES.green[0],
					tileInk: RAIL_TONES.green[1],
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
					tileBg: RAIL_TONES.blue[0],
					tileInk: RAIL_TONES.blue[1],
				},
				{
					id: 'security',
					label: 'Login & security',
					sub: 'Logged-in devices',
					icon: PROFILE_ICONS.lock,
					tileBg: RAIL_TONES.green[0],
					tileInk: RAIL_TONES.green[1],
				},
			],
		},
	]

	const selectSection = (id: string) => {
		setAddingMember(false)
		setAddressScreen(null)
		setSelectedPatientId('')
		setActiveTab(id as Section)
	}

	// The account holder's own screens (personal, health) always show the account holder; a family member's screen is reached
	// from the Family members screen.
	const showingMember = activeTab === 'family' && !!memberId
	const showingNew = activeTab === 'family' && addingMember
	const showingAddress = activeTab === 'addr' && !!addressScreen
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
					relation={relation}
					onRelationChange={(value) => memberId && setRelationEdit({ id: memberId, value })}
					relationDirty={relationDirty}
					onDelete={showingMember ? () => setRemoveId(memberId ?? null) : undefined}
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
						member={showingMember}
						before={<BodyBloodCard data={patient.personal} onChange={handlePersonalChange} />}
						after={
							showingMember ? null : (
								<EmergencyContactCard data={patient.personal} onChange={handlePersonalChange} />
							)
						}
					/>
					<SaveBar dirty={healthDirty} saving={healthSaving} onSave={() => void handleHealthSave()} />
				</ProfileCard>
			</ProfileGrid>
		)

		const lifestyle = (
			<ProfileGrid>
				<ProfileCard>
					<LifeStyleTab data={patient.lifestyle} onChange={handleLifeStyleUpdate} />
					<SaveBar
						dirty={lifestyleDirty}
						saving={lifestyleSaving}
						onSave={() => void handleLifestyleSave()}
					/>
				</ProfileCard>
			</ProfileGrid>
		)

		if (showingNew) {
			return (
				<>
					<PhotoCard
						name={newMember.name}
						sub={newRelation ? relationLabel(newRelation) : 'New family member'}
						avatar={newPhotoUrl}
						onPick={setNewPhoto}
						onRemove={() => setNewPhoto(null)}
					/>
					<PersonalTab
						key="new-member"
						data={newMember}
						onChange={(updated) => setNewMember((prev) => ({ ...prev, ...updated }))}
						handleSave={handleAddMember}
						member
						showErrors={addTried}
						relation={newRelation}
						onRelationChange={setNewRelation}
						relationDirty={newRelation !== ''}
					/>
					<ProfileGrid>
						<ProfileCard>
							<MedicalTab
								data={newMedical}
								onChange={(updated) => setNewMedical((prev) => ({ ...prev, ...updated }))}
								handleSave={() => undefined}
								hideSaveBar
								member
								before={
									<BodyBloodCard
										data={newMember}
										onChange={(updated) => setNewMember((prev) => ({ ...prev, ...updated }))}
									/>
								}
							/>
							<SaveBar dirty={addHealthDirty} saving={addSaving} onSave={() => void handleAddMember()} />
						</ProfileCard>
					</ProfileGrid>
				</>
			)
		}

		if (showingMember) {
			return (
				<>
					{personal}
					{health}
				</>
			)
		}

		switch (activeTab) {
			case 'personal':
				return personal
			case 'health':
				return health
			case 'lifestyle':
				return lifestyle
			case 'family':
				return (
					<PatientFamilySection
						members={familyMembers}
						loading={membersLoading}
						onAdd={startAddingMember}
						onDelete={setRemoveId}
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
				return <PatientAddressesTab screen={addressScreen} onScreenChange={setAddressScreen} />
			default:
				return null
		}
	}

	return (
		<>
			<ProfileShell
				identity={{
					name: holderPatient.personal.name,
					avatar: holderPatient.personal.avatar,
					line: holderPatient.personal.contact_number,
					verified: holderPatient.personal.contact_verified ? 'Mobile verified' : undefined,
					completion: completionPercent,
				}}
				groups={groups}
				activeId={activeTab}
				onSelect={selectSection}
				onLogout={() => void handleLogout()}
				onHome={() => navigate(homePath, NO_BACK)}
				crumbs={
					showingAddress
						? [
								{ label: 'My profile', onClick: () => selectSection('personal') },
								{ label: 'Saved addresses', onClick: () => setAddressScreen(null) },
								addressScreen?.id ? 'Edit address' : 'Add address',
							]
						: showingNew
							? [
									{ label: 'My profile', onClick: () => selectSection('personal') },
									{ label: 'Family members', onClick: () => setAddingMember(false) },
									'Add family member',
								]
							: showingMember
								? [
										{ label: 'My profile', onClick: () => selectSection('personal') },
										{ label: 'Family members', onClick: () => setSelectedPatientId('') },
										subject,
									]
								: [{ label: 'My profile', onClick: () => selectSection('personal') }, section.title]
				}
				title={
					showingAddress
						? addressScreen?.id
							? 'Edit address'
							: 'Add address'
						: showingNew
							? 'Add family member'
							: showingMember
								? subject
								: section.title
				}
				subtitle={
					showingAddress
						? "Home, work or a family member's place."
						: showingNew
							? 'Parents, spouse, children or anyone you care for.'
							: showingMember
								? `${member?.relationship ?? ''} · some details may be missing`
								: section.sub
				}
				back={
					showingAddress
						? { label: 'All saved addresses', onClick: () => setAddressScreen(null) }
						: showingNew
							? { label: 'All family members', onClick: () => setAddingMember(false) }
							: showingMember
								? { label: 'All family members', onClick: () => setSelectedPatientId('') }
								: undefined
				}
			>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>{renderBody()}</Box>
			</ProfileShell>
			<ConfirmModal
				open={removeId !== null}
				onClose={() => !removing && setRemoveId(null)}
				onConfirm={handleRemoveMember}
				variant="delete"
				title={`Remove ${(removeTarget?.name || 'them').split(' ')[0]} from family?`}
				description="They won't appear in booking lists any more. Their past bookings, reports and prescriptions are kept."
				confirmLabel="Remove"
				loading={removing}
			/>
		</>
	)
}

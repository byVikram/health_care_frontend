// "Hospital details": the photo, name and type, the numbers families call and the address with its position. Everything here
// is what families see; changes apply as soon as they are saved.
import { Box, CircularProgress } from '@mui/material'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { toast } from 'react-toastify'
import DeskButton from '../../../components/common/Button/DeskButton'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import AppInput from '../../../components/common/Input/AppInput'
import AppSelect from '../../../components/common/Select/AppSelect'
import { useAvatarChange } from '../../../hooks/useAvatarChange'
import { useCurrentLocation } from '../../../hooks/useCurrentLocation'
import {
	icuErrorMessage,
	saveMyIcuHospital,
	type HospitalDetails,
	type HospitalType,
	type MyIcuHospital,
} from '../../../services/icuService'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { AVATAR_ACCEPTED_TYPES } from '../../../services/avatarService'
import { HOSPITAL_TYPE_OPTIONS, initialsOf } from '../icuFormat'
import { useIcuHospital } from './useIcuHospital'

const formOf = (hospital: MyIcuHospital) => ({
	name: hospital.name ?? '',
	hospital_type: (hospital.hospital_type ?? '') as HospitalType | '',
	helpdesk_number: hospital.helpdesk_number ?? '',
	alternate_number: hospital.alternate_number ?? '',
	address: hospital.address ?? '',
	area: hospital.area ?? '',
	city: hospital.city ?? '',
	state: hospital.state ?? '',
	pincode: hospital.pincode ?? '',
	latitude: hospital.latitude,
	longitude: hospital.longitude,
})

type Form = ReturnType<typeof formOf>
type TextKey = Exclude<keyof Form, 'latitude' | 'longitude'>

const PHONE = /^\d{10,11}$/

function problemsOf(form: Form): Partial<Record<keyof Form, string>> {
	const problems: Partial<Record<keyof Form, string>> = {}
	if (form.name.trim().length < 2) problems.name = 'Enter the hospital name'
	if (!form.hospital_type) problems.hospital_type = 'Choose the hospital type'
	if (!PHONE.test(form.helpdesk_number)) problems.helpdesk_number = 'Enter 10 or 11 digits'
	if (form.alternate_number && !PHONE.test(form.alternate_number)) problems.alternate_number = 'Enter 10 or 11 digits'
	if (form.address.trim().length < 3) problems.address = 'Enter the building and street'
	if (form.area.trim().length < 2) problems.area = 'Enter the area'
	if (form.city.trim().length < 2) problems.city = 'Enter the city'
	if (form.state.trim().length < 2) problems.state = 'Enter the state'
	if (!/^\d{6}$/.test(form.pincode)) problems.pincode = 'Enter the 6 digit PIN code'
	if (form.latitude == null || form.longitude == null) problems.latitude = 'Set the hospital’s location'
	return problems
}

function Field({ label, children }: { label: string; children: ReactNode }) {
	return (
		<Box sx={{ flex: '1 1 200px', minWidth: 0 }}>
			<Box component="label" sx={{ display: 'block', mb: '6px', fontSize: 13, fontWeight: 800 }}>
				{label}
			</Box>
			{children}
		</Box>
	)
}

/** `focus`: "contact" scrolls to the numbers ("Contact for families" in the profile list). */
export default function HospitalForm({ focus }: { focus: 'details' | 'contact' }) {
	const { hospital, setHospital } = useIcuHospital()
	const [form, setForm] = useState<Form>(() => formOf(hospital))
	const [tried, setTried] = useState(false)
	const [saving, setSaving] = useState(false)
	const contactRef = useRef<HTMLDivElement>(null)
	const fileRef = useRef<HTMLInputElement>(null)
	const problems = tried ? problemsOf(form) : {}

	useEffect(() => {
		if (focus === 'contact') contactRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
	}, [focus])

	const photo = useAvatarChange({
		current: hospital.photo_url ?? '',
		onChanged: (url) => setHospital({ ...hospital, photo_url: url || null }),
	})

	const onFound = useCallback(
		(coords: { latitude: number; longitude: number }) => setForm((f) => ({ ...f, ...coords })),
		[]
	)
	const location = useCurrentLocation(onFound)

	const input = (key: TextKey, digits?: number) => (
		<AppInput
			fullWidth
			value={form[key]}
			error={!!problems[key]}
			helperText={problems[key]}
			onChange={(e) => {
				const value = digits ? e.target.value.replace(/\D/g, '').slice(0, digits) : e.target.value
				setForm((f) => ({ ...f, [key]: value }))
			}}
		/>
	)

	const save = async () => {
		setTried(true)
		if (Object.keys(problemsOf(form)).length) return
		setSaving(true)
		try {
			const saved = await saveMyIcuHospital({
				...form,
				alternate_number: form.alternate_number || null,
			} as HospitalDetails)
			setHospital(saved)
			setForm(formOf(saved))
			toast.success('Hospital details saved')
		} catch (e) {
			toast.error(icuErrorMessage(e, 'The details were not saved. Please try again.'))
		} finally {
			setSaving(false)
		}
	}

	return (
		<Box>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: '16px', mb: '18px' }}>
				<Box sx={{ position: 'relative', flexShrink: 0 }}>
					<Box
						sx={{
							width: 80,
							height: 80,
							borderRadius: '50%',
							overflow: 'hidden',
							bgcolor: DESK.primarySoft,
							color: DESK.primary,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							fontSize: 24,
							fontWeight: 800,
						}}
					>
						{photo.busy ? (
							<CircularProgress size={24} />
						) : hospital.photo_url ? (
							<Box
								component="img"
								src={hospital.photo_url}
								alt="Hospital"
								sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
							/>
						) : (
							initialsOf(hospital.name)
						)}
					</Box>
					<Box
						component="button"
						type="button"
						aria-label="Change photo"
						onClick={() => fileRef.current?.click()}
						sx={{
							position: 'absolute',
							right: -2,
							bottom: -2,
							width: 30,
							height: 30,
							borderRadius: '50%',
							border: `2px solid ${DESK.raised}`,
							bgcolor: DESK.primary,
							color: DESK.raised,
							cursor: 'pointer',
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
						}}
					>
						<DeskIcon d={DESK_ICONS.edit} size={14} />
					</Box>
					<input
						ref={fileRef}
						type="file"
						hidden
						accept={AVATAR_ACCEPTED_TYPES.join(',')}
						onChange={(e) => {
							const file = e.target.files?.[0]
							if (file) photo.change(file)
							e.target.value = ''
						}}
					/>
				</Box>
				<Box>
					<Box sx={{ fontWeight: 800 }}>Hospital logo or entrance photo</Box>
					<Box sx={{ fontSize: 13, color: DESK.muted }}>
						JPG, PNG or WebP, up to 5 MB. Helps families recognise you.
					</Box>
				</Box>
			</Box>

			<Box sx={{ p: '12px 14px', mb: '18px', borderRadius: '10px', bgcolor: DESK.page, fontSize: 13 }}>
				Families see changes here as soon as you save.
			</Box>

			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
					<Field label="Hospital name *">{input('name')}</Field>
					<Field label="Hospital type *">
						<AppSelect
							fullWidth
							value={form.hospital_type}
							options={HOSPITAL_TYPE_OPTIONS}
							error={!!problems.hospital_type}
							helperText={problems.hospital_type}
							onChange={(e) => setForm((f) => ({ ...f, hospital_type: e.target.value as HospitalType }))}
						/>
					</Field>
				</Box>

				<Box ref={contactRef} sx={{ scrollMarginTop: '16px', fontSize: 16, fontWeight: 800 }}>
					Contact for families
				</Box>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
					<Field label="ICU helpdesk number * (+91)">{input('helpdesk_number', 11)}</Field>
					<Field label="Alternate number (+91)">{input('alternate_number', 11)}</Field>
				</Box>
				<Box sx={{ mt: '-8px', fontSize: 12.5, color: DESK.muted }}>
					Families call this number about ICU beds. Use one answered 24 hours.
				</Box>

				<Box sx={{ fontSize: 16, fontWeight: 800 }}>Address</Box>
				<Box sx={{ display: 'flex' }}>
					<Field label="Building, street *">{input('address')}</Field>
				</Box>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
					<Field label="Area *">{input('area')}</Field>
					<Field label="City *">{input('city')}</Field>
				</Box>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
					<Field label="State *">{input('state')}</Field>
					<Field label="PIN code *">{input('pincode', 6)}</Field>
				</Box>

				<Box>
					<Box sx={{ mb: '6px', fontSize: 13, fontWeight: 800 }}>Location on the map *</Box>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
						<DeskButton
							label="Use my current location"
							icon={DESK_ICONS.gps}
							fullWidth={false}
							loading={location.locating}
							onClick={location.start}
						/>
						<Box sx={{ fontSize: 13, color: DESK.muted }}>
							{form.latitude != null && form.longitude != null ? (
								<a
									href={`https://www.google.com/maps?q=${form.latitude},${form.longitude}`}
									target="_blank"
									rel="noreferrer"
								>
									Location set · check it on the map
								</a>
							) : (
								'Press this while you are at the hospital.'
							)}
						</Box>
					</Box>
					{problems.latitude && (
						<Box sx={{ mt: '6px', fontSize: 12, color: DESK.danger }}>{problems.latitude}</Box>
					)}
				</Box>
			</Box>

			<Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', mt: '24px' }}>
				<DeskButton
					label="Cancel"
					fullWidth={false}
					onClick={() => {
						setForm(formOf(hospital))
						setTried(false)
					}}
				/>
				<DeskButton label="Save changes" kind="primary" fullWidth={false} loading={saving} onClick={save} />
			</Box>
		</Box>
	)
}

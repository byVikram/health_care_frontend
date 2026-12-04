import { useState, useEffect } from 'react'
import { Box } from '@mui/material'
import AppInput from '../../../components/common/Input/AppInput'
import DeskButton from '../../../components/common/Button/DeskButton'
import ConfirmModal from '../../../components/common/Modal/ConfirmModal'
import AppSegmentedToggle from '../../../components/common/Switch/AppSegmentedToggle'
import AppSwitch from '../../../components/common/Switch/AppSwitch'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import { ProfileCardsSkeleton } from '../../../components/common/ProfileShell/ProfileSkeleton'
import ProfileCard, {
	ProfileGrid,
	AddTile,
	Notice,
	InfoLine,
	IconAction,
	FormSection,
	FieldGrid,
	FieldCell,
	SaveBar,
} from '../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS } from '../../../components/common/ProfileShell/profileIcons'
import { DESK } from '../../../styles/deskTokens'
import { toast } from 'react-toastify'
import { locate } from '../../../hooks/useCurrentLocation'
import {
	getPatientAddresses,
	addPatientAddress,
	updatePatientAddress,
	deletePatientAddress,
	PatientAddressOut,
} from '../patientService'
import { hasLetter, isValidIndianMobile, isValidPincode, MOBILE_ERROR } from '../../../utils/regex'

/** Which address screen is open: null = the list, `{}` = a new address, `{ id }` = editing that one. */
export type AddressScreen = { id?: string } | null

interface PatientAddressesTabProps {
	/** The open address screen (the page shows its title and back link). */
	screen: AddressScreen
	onScreenChange: (screen: AddressScreen) => void
}

const TAGS = ['Home', 'Work', 'Other']
const TAG_OPTIONS = TAGS.map((t) => ({ value: t, label: t }))

interface AddressFormProps {
	initial?: PatientAddressOut
	/** The first address is the default one. */
	isFirst: boolean
	onSaved: () => void
}

/**
 * The add / edit screen of one address (a page of its own, like the family member screen). The same fields as the app:
 * flat and building, street and area, landmark, city, PIN code, who to ask for and their phone, "Save as" Home / Work / Other
 * and the default switch; editing adds "Delete this address".
 */
function AddressForm({ initial, isFirst, onSaved }: AddressFormProps) {
	const preset = initial ? TAGS.slice(0, 2).find((t) => t.toLowerCase() === initial.label.toLowerCase()) : 'Home'
	const [flat, setFlat] = useState(
		initial ? initial.flat || (initial.area || initial.landmark ? '' : initial.address_line) : ''
	)
	const [area, setArea] = useState(initial?.area ?? '')
	const [landmark, setLandmark] = useState(initial?.landmark ?? '')
	const [city, setCity] = useState(initial?.city ?? '')
	const [pincode, setPincode] = useState(initial?.pincode ?? '')
	const [contactName, setContactName] = useState(initial?.contact_name ?? '')
	const [contactPhone, setContactPhone] = useState(initial?.contact_phone ?? '')
	const [tag, setTag] = useState(preset ?? 'Other')
	const [customLabel, setCustomLabel] = useState(initial && !preset ? initial.label : '')
	const [isDefault, setIsDefault] = useState(initial ? initial.is_default : isFirst)
	const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(
		initial?.latitude != null && initial?.longitude != null
			? { latitude: initial.latitude, longitude: initial.longitude }
			: null
	)
	const [locating, setLocating] = useState(false)
	const [submitting, setSubmitting] = useState(false)
	const [confirmDelete, setConfirmDelete] = useState(false)
	const [deleting, setDeleting] = useState(false)
	// the errors show once Save was pressed and go as the fields are fixed
	const [tried, setTried] = useState(false)
	// the default one cannot be switched off here: make another address the default instead
	const wasDefault = !!initial?.is_default

	const problems: Partial<
		Record<'flat' | 'area' | 'city' | 'pincode' | 'contactName' | 'contactPhone' | 'customLabel', string>
	> = {}
	if (!flat.trim()) problems.flat = 'Enter the flat / house number and building'
	if (area.trim().length < 2) problems.area = 'Enter the street and area'
	else if (!hasLetter(area)) problems.area = 'Enter a valid street and area'
	if (city.trim().length < 2) problems.city = 'Enter the city'
	else if (!hasLetter(city)) problems.city = 'Enter a valid city name'
	if (!isValidPincode(pincode.trim())) problems.pincode = 'Enter a 6-digit PIN code'
	if (contactName.trim().length < 2) problems.contactName = 'Who should the nurse ask for?'
	else if (!hasLetter(contactName)) problems.contactName = 'Enter a valid contact name'
	if (!isValidIndianMobile(contactPhone)) problems.contactPhone = MOBILE_ERROR
	if (tag === 'Other' && !customLabel.trim()) problems.customLabel = 'Name this address, e.g. Parents’ home'
	const errors = tried ? problems : {}

	const findLocation = async () => {
		if (locating) return
		setLocating(true)
		try {
			const found = await locate()
			if (found) {
				setCoords(found)
				toast.success('Location added. Check the address and add your flat number.')
			} else {
				toast.error('Allow location access, or type the address instead.')
			}
		} finally {
			setLocating(false)
		}
	}

	// puts every field back as it was when the screen opened
	const handleCancel = () => {
		setFlat(initial ? initial.flat || (initial.area || initial.landmark ? '' : initial.address_line) : '')
		setArea(initial?.area ?? '')
		setLandmark(initial?.landmark ?? '')
		setCity(initial?.city ?? '')
		setPincode(initial?.pincode ?? '')
		setContactName(initial?.contact_name ?? '')
		setContactPhone(initial?.contact_phone ?? '')
		setTag(preset ?? 'Other')
		setCustomLabel(initial && !preset ? initial.label : '')
		setIsDefault(initial ? initial.is_default : isFirst)
		setCoords(
			initial?.latitude != null && initial?.longitude != null
				? { latitude: initial.latitude, longitude: initial.longitude }
				: null
		)
		setTried(false)
	}

	const handleSubmit = async () => {
		setTried(true)
		if (Object.keys(problems).length) {
			toast.error('Please fill in the required fields.')
			return
		}
		try {
			setSubmitting(true)
			const payload = {
				label: tag === 'Other' ? customLabel.trim() : tag,
				flat: flat.trim(),
				area: area.trim(),
				landmark: landmark.trim(),
				city: city.trim(),
				pincode: pincode.trim(),
				contact_name: contactName.trim(),
				contact_phone: contactPhone.trim(),
				is_default: isDefault,
				...(coords ? coords : {}),
			}
			if (initial) {
				await updatePatientAddress(initial.id, payload)
				toast.success('Address updated successfully')
			} else {
				await addPatientAddress(payload)
				toast.success('Address added successfully')
			}
			onSaved()
		} catch (err) {
			console.error('Failed to save address', err)
			toast.error(initial ? 'Failed to update address' : 'Failed to add address')
		} finally {
			setSubmitting(false)
		}
	}

	const handleDelete = async () => {
		if (!initial) return
		setDeleting(true)
		try {
			await deletePatientAddress(initial.id)
			toast.success('Address deleted')
			setConfirmDelete(false)
			onSaved()
		} catch (err) {
			console.error('Failed to delete address', err)
			toast.error('Failed to delete address')
			setConfirmDelete(false)
		} finally {
			setDeleting(false)
		}
	}

	return (
		<>
			<ProfileGrid>
				<ProfileCard>
					<Box>
						<DeskButton
							label={
								locating
									? 'Finding you…'
									: coords
										? 'Location added · use my current location again'
										: 'Use my current location'
							}
							kind="secondary"
							icon={PROFILE_ICONS.pin}
							loading={locating}
							onClick={() => void findLocation()}
						/>
					</Box>

					<FormSection title="Address">
						<FieldGrid>
							<FieldCell full>
								<AppInput
									label="Flat / house no. and building *"
									value={flat}
									placeholder="e.g. 4B, Sunrise Apartments"
									error={Boolean(errors.flat)}
									helperText={errors.flat}
									onChange={(e) => setFlat(e.target.value)}
								/>
							</FieldCell>
							<FieldCell full>
								<AppInput
									label="Street and area *"
									value={area}
									placeholder="e.g. 2nd Cross, Jayanagar"
									error={Boolean(errors.area)}
									helperText={errors.area}
									onChange={(e) => setArea(e.target.value)}
								/>
							</FieldCell>
							<FieldCell full>
								<AppInput
									label="Landmark"
									value={landmark}
									placeholder="e.g. Opposite City Park"
									onChange={(e) => setLandmark(e.target.value)}
								/>
							</FieldCell>
							<FieldCell>
								<AppInput
									label="City *"
									value={city}
									placeholder="City"
									error={Boolean(errors.city)}
									helperText={errors.city}
									onChange={(e) => setCity(e.target.value)}
								/>
							</FieldCell>
							<FieldCell>
								<AppInput
									label="PIN code *"
									value={pincode}
									placeholder="6 digits"
									error={Boolean(errors.pincode)}
									helperText={errors.pincode}
									onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
								/>
							</FieldCell>
						</FieldGrid>
					</FormSection>

					<FormSection title="Contact at this address">
						<FieldGrid>
							<FieldCell>
								<AppInput
									label="Contact name *"
									value={contactName}
									placeholder="Who should the nurse ask for?"
									error={Boolean(errors.contactName)}
									helperText={errors.contactName}
									onChange={(e) => setContactName(e.target.value)}
								/>
							</FieldCell>
							<FieldCell>
								<AppInput
									label="Phone number *"
									value={contactPhone}
									placeholder="+91"
									type="tel"
									error={Boolean(errors.contactPhone)}
									helperText={errors.contactPhone}
									onChange={(e) => setContactPhone(e.target.value)}
								/>
							</FieldCell>
						</FieldGrid>
					</FormSection>

					<FormSection title="Save as">
						{/* only as wide as its three options, not stretched across the card */}
						<Box sx={{ width: 'fit-content' }}>
							<AppSegmentedToggle value={tag} onChange={setTag} options={TAG_OPTIONS} fullWidth={false} />
						</Box>
						{tag === 'Other' ? (
							<FieldGrid>
								<FieldCell>
									<AppInput
										label="Name this address *"
										value={customLabel}
										placeholder="e.g. Parents’ home, Office"
										error={Boolean(errors.customLabel)}
										helperText={errors.customLabel}
										inputProps={{ maxLength: 50 }}
										onChange={(e) => setCustomLabel(e.target.value)}
									/>
								</FieldCell>
							</FieldGrid>
						) : null}
						<Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
							<Box sx={{ flexGrow: 1, minWidth: 0 }}>
								<Box component="b" sx={{ display: 'block', fontSize: 14 }}>
									Set as default address
								</Box>
								<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
									{wasDefault
										? 'This is your default. Make another address the default to change it.'
										: 'Picked first for new bookings'}
								</Box>
							</Box>
							<AppSwitch
								checked={isDefault}
								disabled={wasDefault}
								onChange={(e) => setIsDefault(e.target.checked)}
								inputProps={{ 'aria-label': 'Set as default address' }}
							/>
						</Box>
					</FormSection>

					<SaveBar
						bare
						dirty
						saving={submitting}
						onSave={() => void handleSubmit()}
						onCancel={handleCancel}
						onDiscard={initial ? () => setConfirmDelete(true) : undefined}
						discardLabel="Delete"
						discardKind="danger"
					/>
				</ProfileCard>
			</ProfileGrid>

			<ConfirmModal
				open={confirmDelete}
				onClose={() => !deleting && setConfirmDelete(false)}
				onConfirm={handleDelete}
				variant="delete"
				title="Delete this address?"
				description="It will be removed from your saved addresses."
				confirmLabel="Delete"
				loading={deleting}
			/>
		</>
	)
}

export default function PatientAddressesTab({ screen, onScreenChange }: PatientAddressesTabProps) {
	const [addresses, setAddresses] = useState<PatientAddressOut[]>([])
	const [loading, setLoading] = useState(true)
	// the address a bin was pressed on (the screen asks to confirm)
	const [deleteId, setDeleteId] = useState<string | null>(null)
	const [deleting, setDeleting] = useState(false)

	const fetchAddresses = async () => {
		try {
			setLoading(true)
			const res = await getPatientAddresses()
			if (res.success) {
				setAddresses(res.data)
			}
		} catch (err) {
			console.error('Failed to fetch addresses', err)
			toast.error('Failed to load addresses')
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => {
		fetchAddresses()
	}, [])

	const handleDelete = async () => {
		if (!deleteId) return
		setDeleting(true)
		try {
			await deletePatientAddress(deleteId)
			toast.success('Address deleted')
			await fetchAddresses()
		} catch (err) {
			console.error('Failed to delete address', err)
			toast.error('Failed to delete address')
		} finally {
			setDeleteId(null)
			setDeleting(false)
		}
	}

	const getIcon = (addrLabel: string) => {
		const lower = addrLabel.toLowerCase()
		if (lower.includes('office') || lower.includes('work')) return PROFILE_ICONS.hosp
		if (lower.includes('home')) return PROFILE_ICONS.home
		return PROFILE_ICONS.pin
	}

	const cityLine = (addr: PatientAddressOut) =>
		[addr.city && addr.state ? `${addr.city}, ${addr.state}` : addr.city || addr.state, addr.pincode]
			.filter(Boolean)
			.join(' ')

	if (screen) {
		return (
			<AddressForm
				key={screen.id ?? 'new'}
				initial={screen.id ? addresses.find((a) => a.id === screen.id) : undefined}
				isFirst={addresses.length === 0}
				onSaved={() => {
					onScreenChange(null)
					void fetchAddresses()
				}}
			/>
		)
	}

	return (
		<>
			<ProfileGrid>
				<Box sx={{ gridColumn: 'span 2' }}>
					<Notice>Your default address is picked first when you book home sample collection.</Notice>
				</Box>

				{loading ? (
					<Box sx={{ gridColumn: 'span 2' }}>
						<ProfileCardsSkeleton cards={3} columns={2} rows={2} />
					</Box>
				) : (
					<>
						{addresses.length === 0 ? (
							<ProfileCard span={2}>
								<Box sx={{ fontSize: 13, color: DESK.muted }}>
									No addresses saved yet. Add one to get started.
								</Box>
							</ProfileCard>
						) : null}

						{addresses.map((addr) => (
							<ProfileCard key={addr.id} span={1} accent={addr.is_default}>
								<Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
									<Box
										sx={{
											width: 36,
											height: 36,
											borderRadius: '10px',
											bgcolor: DESK.primaryTint,
											color: DESK.primary,
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'center',
											flexShrink: 0,
										}}
									>
										<DeskIcon d={getIcon(addr.label)} size={18} />
									</Box>
									<Box
										component="h2"
										sx={{
											m: 0,
											fontSize: 16,
											fontWeight: 800,
											minWidth: 0,
											overflowWrap: 'anywhere',
										}}
									>
										{addr.label}
									</Box>
									{addr.is_default ? <StatusPill tone="ok" label="Default" /> : null}
									<Box sx={{ ml: 'auto', display: 'flex', gap: '8px' }}>
										<IconAction
											icon={PROFILE_ICONS.edit}
											label="Edit address"
											onClick={() => onScreenChange({ id: addr.id })}
										/>
										<IconAction
											icon={PROFILE_ICONS.trash}
											label="Delete address"
											danger
											onClick={() => setDeleteId(addr.id)}
										/>
									</Box>
								</Box>
								<Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
									<InfoLine label="Address" value={addr.address_line} />
									<InfoLine label="Contact" value={cityLine(addr) || '—'} />
								</Box>
							</ProfileCard>
						))}

						<AddTile
							label="Add new address"
							sub="Home, work or a family member's place"
							onClick={() => onScreenChange({})}
						/>
					</>
				)}
			</ProfileGrid>
			<ConfirmModal
				open={deleteId !== null}
				onClose={() => !deleting && setDeleteId(null)}
				onConfirm={handleDelete}
				variant="delete"
				title="Delete this address?"
				description="It will be removed from your saved addresses."
				confirmLabel="Delete"
				loading={deleting}
			/>
		</>
	)
}

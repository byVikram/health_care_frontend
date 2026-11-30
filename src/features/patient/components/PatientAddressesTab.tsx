import { useState, useEffect } from 'react'
import {
	Box,
	CircularProgress,
	Dialog,
	DialogTitle,
	DialogContent,
	DialogActions,
	FormControlLabel,
	Checkbox,
	Grid,
} from '@mui/material'
import AppButton from '../../../components/common/Button/AppButton'
import AppInput from '../../../components/common/Input/AppInput'
import DeskButton from '../../../components/common/Button/DeskButton'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import ProfileCard, { ProfileGrid, AddTile, Notice, InfoLine } from '../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS } from '../../../components/common/ProfileShell/profileIcons'
import { DESK } from '../../../styles/deskTokens'
import { toast } from 'react-toastify'
import { getPatientAddresses, addPatientAddress, updatePatientAddress, PatientAddressOut } from '../patientService'

export default function PatientAddressesTab() {
	const [addresses, setAddresses] = useState<PatientAddressOut[]>([])
	const [loading, setLoading] = useState(true)
	const [dialogOpen, setDialogOpen] = useState(false)
	const [submitting, setSubmitting] = useState(false)
	const [editingId, setEditingId] = useState<string | null>(null)

	// Form State
	const [label, setLabel] = useState('Home')
	const [addressLine, setAddressLine] = useState('')
	const [city, setCity] = useState('')
	const [stateName, setStateName] = useState('')
	const [pincode, setPincode] = useState('')
	const [isDefault, setIsDefault] = useState(false)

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

	const handleOpen = (addr?: PatientAddressOut) => {
		if (addr) {
			setEditingId(addr.id)
			setLabel(addr.label)
			setAddressLine(addr.address_line)
			setCity(addr.city)
			setStateName(addr.state)
			setPincode(addr.pincode)
			setIsDefault(addr.is_default)
		} else {
			setEditingId(null)
			setLabel('Home')
			setAddressLine('')
			setCity('')
			setStateName('')
			setPincode('')
			setIsDefault(addresses.length === 0)
		}
		setDialogOpen(true)
	}

	const handleClose = () => {
		setDialogOpen(false)
	}

	const handleSubmit = async () => {
		if (!addressLine || !city || !stateName || !pincode) {
			toast.error('Please fill in all required fields.')
			return
		}

		try {
			setSubmitting(true)
			const payload = {
				label,
				address_line: addressLine,
				city,
				state: stateName,
				pincode,
				is_default: isDefault,
			}
			if (editingId) {
				await updatePatientAddress(editingId, payload)
				toast.success('Address updated successfully')
			} else {
				await addPatientAddress(payload)
				toast.success('Address added successfully')
			}

			setDialogOpen(false)
			fetchAddresses()
		} catch (err) {
			console.error('Failed to add address', err)
			toast.error('Failed to add address')
		} finally {
			setSubmitting(false)
		}
	}

	const getIcon = (addrLabel: string) => {
		const lower = addrLabel.toLowerCase()
		if (lower.includes('office') || lower.includes('work')) return PROFILE_ICONS.hosp
		if (lower.includes('home')) return PROFILE_ICONS.home
		return PROFILE_ICONS.pin
	}

	const cityLine = (addr: PatientAddressOut) =>
		[addr.city && addr.state ? `${addr.city}, ${addr.state}` : addr.city || addr.state, addr.pincode].filter(Boolean).join(' ')

	return (
		<>
			<ProfileGrid>
				<Box sx={{ gridColumn: 'span 2' }}>
					<Notice>Your default address is picked first when you book home sample collection.</Notice>
				</Box>

				{loading ? (
					<ProfileCard span={2}>
						<Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
							<CircularProgress size={28} sx={{ color: DESK.primary }} />
						</Box>
					</ProfileCard>
				) : (
					<>
						{addresses.length === 0 ? (
							<ProfileCard span={2}>
								<Box sx={{ fontSize: 13, color: DESK.muted }}>No addresses saved yet. Add one to get started.</Box>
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
									<Box component="h2" sx={{ m: 0, fontSize: 16, fontWeight: 800, minWidth: 0, overflowWrap: 'anywhere' }}>
										{addr.label}
									</Box>
									{addr.is_default ? <StatusPill tone="ok" label="Default" /> : null}
								</Box>
								<Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
									<InfoLine label="Address" value={addr.address_line} />
									<InfoLine label="Contact" value={cityLine(addr) || '—'} />
								</Box>
								<Box sx={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
									<DeskButton label="Edit" kind="secondary" size="md" onClick={() => handleOpen(addr)} />
								</Box>
							</ProfileCard>
						))}

						<AddTile label="Add new address" sub="Home, work or a family member's place" onClick={() => handleOpen()} />
					</>
				)}
			</ProfileGrid>

			<Dialog open={dialogOpen} onClose={handleClose} maxWidth="sm" fullWidth>
				<DialogTitle sx={{ fontWeight: 600 }}>{editingId ? 'Edit Address' : 'Add New Address'}</DialogTitle>
				<DialogContent dividers>
					<Grid container spacing={2} sx={{ mt: 0.5 }}>
						<Grid size={{ xs: 12 }}>
							<AppInput
								fullWidth
								label="Label (e.g. Home, Office)"
								value={label}
								onChange={(e) => setLabel(e.target.value)}
								size="small"
								required
							/>
						</Grid>
						<Grid size={{ xs: 12 }}>
							<AppInput
								fullWidth
								label="Address Line"
								value={addressLine}
								onChange={(e) => setAddressLine(e.target.value)}
								size="small"
								required
								multiline
								rows={2}
							/>
						</Grid>
						<Grid size={{ xs: 12, sm: 6 }}>
							<AppInput
								fullWidth
								label="City"
								value={city}
								onChange={(e) => setCity(e.target.value)}
								size="small"
								required
							/>
						</Grid>
						<Grid size={{ xs: 12, sm: 6 }}>
							<AppInput
								fullWidth
								label="State"
								value={stateName}
								onChange={(e) => setStateName(e.target.value)}
								size="small"
								required
							/>
						</Grid>
						<Grid size={{ xs: 12, sm: 6 }}>
							<AppInput
								fullWidth
								label="Pincode"
								value={pincode}
								onChange={(e) => setPincode(e.target.value)}
								size="small"
								required
							/>
						</Grid>
						<Grid size={{ xs: 12, sm: 6 }}>
							<FormControlLabel
								control={<Checkbox checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />}
								label="Set as default address"
							/>
						</Grid>
					</Grid>
				</DialogContent>
				<DialogActions sx={{ p: 2, gap: 1 }}>
					<AppButton variant="outlined" onClick={handleClose} label="Cancel" />
					<AppButton
						variant="contained"
						onClick={handleSubmit}
						disabled={submitting}
						label={submitting ? 'Saving...' : editingId ? 'Update Address' : 'Save Address'}
					/>
				</DialogActions>
			</Dialog>
		</>
	)
}

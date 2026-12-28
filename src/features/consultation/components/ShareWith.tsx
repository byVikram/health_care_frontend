// src/features/consultation/components/ShareWith.tsx
import { useState } from 'react'
import { Box, Typography, Grid } from '@mui/material'
import PhoneIcon from '@mui/icons-material/Phone'
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined'
import AppSelect from '../../../components/common/Select/AppSelect'
import AppButton from '../../../components/common/Button/AppButton'
import { customCardStyle, customScrollbar } from '../../../styles/commonStyles'
import ApiService from '../../../services/apiService'
import { toast } from 'react-toastify'

const CITY_OPTIONS = [
	{ value: 'bengaluru', label: 'Bengaluru' },
	{ value: 'mysuru', label: 'Mysuru' },
]
const AREA_OPTIONS = [
	{ value: 'kr_puram', label: 'KR Puram' },
	{ value: 'whitefield', label: 'Whitefield' },
	{ value: 'marathalli', label: 'Marathalli' },
]

// Fixed height for the results panel — the list scrolls internally instead
// of pushing the rest of the page down.
const RESULTS_MAX_HEIGHT = 360

interface Place {
	id: string
	name: string
	address: string
	phone?: string
	distance?: string
}

// Ancillary centers are not backed by an API yet — placeholder list.
const ANCILLARY_MOCK_PLACES: Place[] = [
	{
		id: '1',
		name: 'Apollo Pharmacy, Chikpet - KR Puram',
		address:
			'1st Block, 318, 9th Main Rd, near The Studio, HRBR Layout 1st Block, HRBR Layout, Kalyan Nagar, Bengaluru, Karnataka 560043',
		phone: '+91 9876543250',
		distance: '300m away',
	},
	{
		id: '2',
		name: 'Med plus, Chikpet - KR Puram',
		address:
			'1st Block, 318, 9th Main Rd, near The Studio, HRBR Layout 1st Block, HRBR Layout, Kalyan Nagar, Bengaluru, Karnataka 560043',
		phone: '+91 9876543250',
		distance: '300m away',
	},
	{
		id: '3',
		name: 'jeevan medstore, Chikpet- KR Puram',
		address:
			'1st Block, 318, 9th Main Rd, near The Studio, HRBR Layout 1st Block, HRBR Layout, Kalyan Nagar, Bengaluru, Karnataka 560043',
		phone: '+91 9876543250',
		distance: '300m away',
	},
]

interface ShareWithProps {
	appointmentId?: string
}

export default function ShareWith({ appointmentId }: ShareWithProps) {
	const [city, setCity] = useState('')
	const [area, setArea] = useState('')

	const handleShare = async (place: Place) => {
		if (!appointmentId) {
			toast.error('No active appointment context found.')
			return
		}
		try {
			await ApiService.post('/api/referrals/share', {
				appointment_id: appointmentId,
				target_type: 'ancillary',
				target_id: place.id,
			})
			toast.success(`Successfully shared prescription with ${place.name}!`)
		} catch {
			toast.error('Failed to share prescription with selected center.')
		}
	}

	return (
		<Box sx={{ ...customCardStyle, mt: 2 }}>
			<Typography variant="h6" sx={{ fontWeight: 600, mb: 2, color: 'primary.main' }}>
				Share with:
			</Typography>

			{/* Select address */}
			<Typography
				variant="caption"
				sx={{ color: 'text.secondary', fontSize: '12px', fontWeight: 500, display: 'block', mb: 1 }}
			>
				Select address
			</Typography>
			<Grid container spacing={1.5} sx={{ mb: 2.5 }}>
				<Grid size={{ xs: 6 }}>
					<AppSelect
						label="City"
						value={city}
						options={CITY_OPTIONS}
						// placeholder="City"
						onChange={(e) => setCity(e.target.value as string)}
						size="small"
					/>
				</Grid>
				<Grid size={{ xs: 6 }}>
					<AppSelect
						label="Area"
						value={area}
						options={AREA_OPTIONS}
						onChange={(e) => setArea(e.target.value as string)}
						size="small"
					/>
				</Grid>
			</Grid>

			{/* Results panel — fixed height + internal scroll so the card (and the
			    rest of the page) doesn't jump around. */}
			<Box
				sx={{
					maxHeight: RESULTS_MAX_HEIGHT,
					overflowY: 'auto',
					pr: 0.5,
					...customScrollbar,
				}}
			>
				{/* Place list */}
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
						{ANCILLARY_MOCK_PLACES.map((place, index) => (
							<Box
								key={place.id}
								sx={{
									py: 1,
									borderTop: index === 0 ? 'none' : '1px solid',
									borderColor: 'divider',
									display: 'flex',
									alignItems: 'flex-start',
									justifyContent: 'space-between',
									gap: 1.5,
								}}
							>
								<Box sx={{ flex: 1, minWidth: 0 }}>
									<Typography
										variant="body2"
										sx={{ fontWeight: 700, color: 'text.primary', fontSize: '13.5px', mb: 0.4 }}
									>
										{place.name}
									</Typography>
									<Typography
										variant="caption"
										sx={{
											color: 'text.secondary',
											fontSize: '12px',
											lineHeight: 1.5,
											display: 'block',
											mb: place.phone || place.distance ? 0.6 : 0,
										}}
									>
										{place.address}
									</Typography>
									{(place.phone || place.distance) && (
										<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
											{place.phone && (
												<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
													<PhoneIcon sx={{ fontSize: 13, color: 'primary.main' }} />
													<Typography
														variant="caption"
														sx={{ color: 'primary.main', fontSize: '12px' }}
													>
														{place.phone}
													</Typography>
												</Box>
											)}
											{place.phone && place.distance && (
												<Typography variant="caption" sx={{ color: 'text.disabled' }}>
													|
												</Typography>
											)}
											{place.distance && (
												<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
													<LocationOnOutlinedIcon
														sx={{ fontSize: 13, color: 'text.secondary' }}
													/>
													<Typography
														variant="caption"
														sx={{ color: 'text.secondary', fontSize: '12px' }}
													>
														{place.distance}
													</Typography>
												</Box>
											)}
										</Box>
									)}
								</Box>
								<AppButton
									variant="contained"
									label="Share"
									size="small"
									onClick={() => handleShare(place)}
									sx={{
										flexShrink: 0,
										alignSelf: 'flex-start',
										borderRadius: '8px',
										textTransform: 'none',
										fontWeight: 600,
										px: 2.5,
										py: 0.6,
										fontSize: '12px',
									}}
								/>
							</Box>
						))}
				</Box>
			</Box>
		</Box>
	)
}

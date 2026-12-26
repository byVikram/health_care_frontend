// src/features/booking/WhoSection.tsx
//
// Step 1 of the Lab tests cart and the home-care booking: who it is for. One card: the question and its line on the left, and the shared
// PersonSelect dropdown on the right (the signed-in patient and their family members, "Add family member" as its last row, which opens the
// same family-member form the profile uses).
import { Box } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import PersonSelect, { type PersonSelectOption } from '../../components/common/PersonSelect/PersonSelect'
import { DESK } from '../../styles/deskTokens'
import { ROUTES } from '../../constants/routes'
import { bookingPatientKey, type BookingPatient } from './useBookingPatients'
import CartSection from './CartSection'

interface WhoSectionProps {
	/** The question ("Who is this test for?") and the line under it. */
	title: string
	sub: string
	patients: BookingPatient[]
	loading: boolean
	/** `bookingPatientKey` of the chosen person. */
	selectedKey: string
	onSelect: (patient: BookingPatient) => void
}

export default function WhoSection({ title, sub, patients, loading, selectedKey, onSelect }: WhoSectionProps) {
	const navigate = useNavigate()

	const people: PersonSelectOption[] = patients.map((p) => ({
		id: bookingPatientKey(p),
		name: p.name,
		note: p.isSelf ? 'You' : p.relationship,
		avatar: p.avatar || undefined,
	}))

	return (
		<CartSection
			step={1}
			title={title}
			sub={sub}
			right={
				<Box sx={{ width: { xs: '100%', sm: 300 }, flexShrink: 0 }}>
					{people.length > 0 ? (
						<PersonSelect
							label={title}
							hideLabel
							people={people}
							value={selectedKey}
							onChange={(key) => {
								const picked = patients.find((p) => bookingPatientKey(p) === key)
								if (picked) onSelect(picked)
							}}
							onAdd={() => navigate(`${ROUTES.PORTAL.PROFILE}?tab=family&new=1`)}
						/>
					) : (
						<Box component="span" sx={{ fontSize: 14, color: DESK.muted }}>
							{loading ? 'Loading your family…' : 'No one to book for yet.'}
						</Box>
					)}
				</Box>
			}
		/>
	)
}

// src/components/common/DateSlotPicker/SlotPill.tsx
//
// One time button ("2:00 PM"), drawn like the time buttons of the DateSlotPicker: a rounded outline, teal when chosen. It is for the
// places that list a few times outside the picker (the doctor search cards), so a time looks the same everywhere.
import { Box, Typography } from '@mui/material'

interface SlotPillProps {
	/** The time as it is shown ("2:00 PM"). */
	label: string
	selected?: boolean
	disabled?: boolean
	onClick: () => void
}

export default function SlotPill({ label, selected = false, disabled = false, onClick }: SlotPillProps) {
	return (
		<Box
			component="button"
			type="button"
			aria-pressed={selected}
			disabled={disabled}
			onClick={onClick}
			sx={{
				py: 0.6,
				px: 0.4,
				textAlign: 'center',
				fontFamily: 'inherit',
				bgcolor: selected ? 'primary.main' : 'background.paper',
				border: '1.5px solid',
				borderColor: selected ? 'primary.main' : 'divider',
				borderRadius: '8px',
				cursor: disabled ? 'default' : 'pointer',
				transition: 'all 0.15s',
				'&:hover': disabled
					? {}
					: { borderColor: 'primary.main', bgcolor: selected ? 'primary.main' : 'rgba(43,111,113,0.06)' },
				'&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
			}}
		>
			<Typography
				variant="body1"
				sx={{
					fontWeight: selected ? 600 : 400,
					color: selected ? '#fff' : disabled ? 'text.disabled' : 'text.primary',
				}}
			>
				{label}
			</Typography>
		</Box>
	)
}

// src/components/common/FilterSheet/FilterSheet.tsx
//
// The responsive shell of a browse page's filters. Desktop (lg and up): the children sit in a card. Phones and tablets: one
// "Filters" button, with the optional sort control on the same row, and the children open in a bottom sheet.
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import { Box, Drawer, type SxProps, type Theme } from '@mui/material'
import { useState, type ReactNode } from 'react'
import { DESK } from '../../../styles/deskTokens'
import { BOOKING_CARD } from '../../../features/booking/bookingStyles'

interface FilterSheetProps {
	/** How many filters are on; shown on the button and tints it. */
	activeCount: number
	/** The sort control, shown beside the button on phones and tablets. */
	sort?: ReactNode
	/** Extra styles for the desktop card (width, sticky, scrolling). */
	desktopSx?: SxProps<Theme>
	children: ReactNode
}

const sheetPaperSx = { maxHeight: '85vh', borderRadius: '20px 20px 0 0', bgcolor: '#FFFFFF' } as const

export default function FilterSheet({ activeCount, sort, desktopSx, children }: FilterSheetProps) {
	const [open, setOpen] = useState(false)
	const active = activeCount > 0

	return (
		<>
			<Box
				sx={{
					display: { xs: 'flex', lg: 'none' },
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: '12px',
					minWidth: 0,
				}}
			>
				<Box
					component="button"
					type="button"
					onClick={() => setOpen(true)}
					aria-haspopup="dialog"
					sx={{
						display: 'flex',
						flexShrink: 0,
						height: 44,
						px: '16px',
						borderRadius: '18px',
						border: `1.5px solid ${active ? DESK.primary : DESK.lineStrong}`,
						bgcolor: active ? DESK.primaryTint : '#FFFFFF',
						color: active ? DESK.primary : DESK.ink,
						fontFamily: 'inherit',
						fontSize: 14,
						fontWeight: 800,
						alignItems: 'center',
						gap: '8px',
						cursor: 'pointer',
					}}
				>
					<TuneRoundedIcon sx={{ fontSize: 20 }} />
					Filters{active ? ` · ${activeCount}` : ''}
				</Box>
				{sort}
			</Box>
			<Drawer
				anchor="bottom"
				open={open}
				onClose={() => setOpen(false)}
				PaperProps={{ sx: sheetPaperSx }}
				sx={{ display: { lg: 'none' } }}
			>
				<Box sx={{ p: '6px 18px 18px', overflowY: 'auto' }}>
					{children}
					<Box
						component="button"
						type="button"
						onClick={() => setOpen(false)}
						sx={{
							mt: '8px',
							width: '100%',
							height: 50,
							border: 0,
							borderRadius: '12px',
							bgcolor: DESK.primary,
							color: '#FFFFFF',
							fontFamily: 'inherit',
							fontSize: 15,
							fontWeight: 800,
							cursor: 'pointer',
						}}
					>
						Show results
					</Box>
				</Box>
			</Drawer>
			<Box
				component="aside"
				aria-label="Filters"
				sx={[
					BOOKING_CARD,
					{ display: { xs: 'none', lg: 'block' }, flexShrink: 0, boxSizing: 'border-box' },
					...(Array.isArray(desktopSx) ? desktopSx : [desktopSx]),
				]}
			>
				{children}
			</Box>
		</>
	)
}

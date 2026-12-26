// src/features/admin/shared/DetailDrawer.tsx
//
// The panel that opens from a row of an admin list: what kind of booking, its title, id and status, the facts and its history,
// with the actions at the bottom.
import { Box, Drawer, Skeleton } from '@mui/material'
import type { ReactNode } from 'react'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import { customScrollbar } from '../../../styles/commonStyles'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { BUTTON, CAPS } from '../verification/consoleStyles'

interface DetailDrawerProps {
	open: boolean
	onClose: () => void
	/** "DOCTOR · IN-CLINIC" */
	eyebrow?: string
	title?: string
	/** The id and the status chip under the title. */
	meta?: ReactNode
	loading?: boolean
	error?: string | null
	children?: ReactNode
	footer?: ReactNode
}

export default function DetailDrawer({
	open,
	onClose,
	eyebrow,
	title,
	meta,
	loading = false,
	error,
	children,
	footer,
}: DetailDrawerProps) {
	return (
		<Drawer
			anchor="right"
			open={open}
			onClose={onClose}
			slotProps={{
				backdrop: { sx: { bgcolor: DESK.scrim } },
				paper: {
					sx: { width: { xs: '100%', sm: 460 }, color: DESK.ink, display: 'flex', flexDirection: 'column' },
				},
			}}
		>
			<Box sx={{ display: 'flex', gap: '12px', p: '20px 24px 16px', borderBottom: `1px solid ${DESK.line}` }}>
				<Box sx={{ flexGrow: 1, minWidth: 0 }}>
					{eyebrow && <Box sx={CAPS}>{eyebrow}</Box>}
					<Box component="h2" sx={{ m: '2px 0 0', fontSize: 20, lineHeight: '26px', fontWeight: 800 }}>
						{loading ? <Skeleton width="60%" /> : title}
					</Box>
					{meta && (
						<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', mt: '8px' }}>
							{meta}
						</Box>
					)}
				</Box>
				<Box
					component="button"
					type="button"
					aria-label="Close"
					onClick={onClose}
					sx={{ ...BUTTON, width: 34, height: 34, flexShrink: 0 }}
				>
					<DeskIcon d={DESK_ICONS.close} size={16} strokeWidth={2.2} />
				</Box>
			</Box>
			<Box
				sx={{
					flex: 1,
					overflowY: 'auto',
					p: '18px 24px',
					display: 'flex',
					flexDirection: 'column',
					gap: '18px',
					'& > *': { flexShrink: 0 },
					...customScrollbar,
				}}
			>
				{error && (
					<Box role="alert" sx={{ fontSize: 14, color: DESK.danger }}>
						{error}
					</Box>
				)}
				{loading && [0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={56} />)}
				{!loading && !error && children}
			</Box>
			{footer && !loading && !error && (
				<Box
					sx={{
						display: 'flex',
						flexWrap: 'wrap',
						gap: '10px',
						p: '16px 24px',
						borderTop: `1px solid ${DESK.line}`,
					}}
				>
					{footer}
				</Box>
			)}
		</Drawer>
	)
}

/** Label and value pairs, two to a row. */
export function Facts({ items }: { items: { label: string; value: ReactNode }[] }) {
	return (
		<Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 16px' }}>
			{items.map((item) => (
				<Box key={item.label} sx={{ minWidth: 0 }}>
					<Box sx={{ fontSize: 12, color: DESK.muted }}>{item.label}</Box>
					<Box sx={{ fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}>{item.value}</Box>
				</Box>
			))}
		</Box>
	)
}

/** What happened to the booking, oldest first. */
export function Timeline({ steps }: { steps: { title: string; when: string }[] }) {
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
			<Box sx={CAPS}>TIMELINE</Box>
			<Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none' }}>
				{steps.map((step, i) => (
					<Box component="li" key={`${step.title}-${i}`} sx={{ display: 'flex', gap: '12px' }}>
						<Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
							<Box
								sx={{ width: 10, height: 10, mt: '5px', borderRadius: '999px', bgcolor: DESK.primary }}
							/>
							{i < steps.length - 1 && <Box sx={{ flex: 1, width: '2px', bgcolor: DESK.line }} />}
						</Box>
						<Box sx={{ pb: '12px' }}>
							<Box sx={{ fontSize: 14, fontWeight: 700 }}>{step.title}</Box>
							<Box sx={{ fontSize: 12, color: DESK.muted }}>{step.when}</Box>
						</Box>
					</Box>
				))}
			</Box>
		</Box>
	)
}

// src/features/admin/shared/AdminSkeletons.tsx
//
// What an admin page draws while it waits for its data, in the shape of the page it stands in for (tiles, panels, a record header,
// a list of rows), so nothing jumps when the data arrives. Tables have their own rows (`DataTable` / `AppTable` with `loading`).
import { Box, Skeleton } from '@mui/material'
import type { ReactNode } from 'react'
import { DESK } from '../../../styles/deskTokens'

const CARD = {
	background: DESK.raised,
	border: `1px solid ${DESK.line}`,
	borderRadius: '16px',
	p: '18px',
	display: 'flex',
	flexDirection: 'column',
	gap: '12px',
} as const

/** Wraps a skeleton so a screen reader hears one "loading" instead of every bar. */
function Busy({ label, children }: { label: string; children: ReactNode }) {
	return (
		<Box role="status" aria-busy="true" aria-label={label} sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
			{children}
		</Box>
	)
}

/** The row of `StatTile`s at the top of a page. */
export function StatTilesSkeleton({ count = 4 }: { count?: number }) {
	return (
		<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
			{Array.from({ length: count }, (_, i) => (
				<Box key={i} sx={{ ...CARD, flex: 1, minWidth: 160, gap: '6px', p: '16px 18px' }}>
					<Skeleton variant="text" width="55%" height={18} />
					<Skeleton variant="text" width="35%" height={38} />
					<Skeleton variant="text" width="70%" height={16} />
				</Box>
			))}
		</Box>
	)
}

/** A card with a title and some lines (a dashboard block, a record section). */
export function PanelSkeleton({ rows = 4, minHeight }: { rows?: number; minHeight?: number }) {
	return (
		<Box sx={{ ...CARD, minHeight }}>
			<Skeleton variant="text" width="38%" height={24} />
			{Array.from({ length: rows }, (_, i) => (
				<Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
					<Skeleton variant="circular" width={32} height={32} sx={{ flexShrink: 0 }} />
					<Box sx={{ flex: 1 }}>
						<Skeleton variant="text" width={`${70 - (i % 3) * 12}%`} />
						<Skeleton variant="text" width="40%" height={14} />
					</Box>
				</Box>
			))}
		</Box>
	)
}

/** The dashboard's three tabs (overview, insights, the officer's own): tiles, then a pair of panels. */
export function DashboardSkeleton({ label = 'Loading the dashboard', tiles = 4 }: { label?: string; tiles?: number }) {
	return (
		<Busy label={label}>
			<StatTilesSkeleton count={tiles} />
			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: '16px' }}>
				<PanelSkeleton rows={4} />
				<PanelSkeleton rows={4} />
			</Box>
			<PanelSkeleton rows={3} />
		</Busy>
	)
}

/** A doctor, provider, patient or order record before it loads: the header, the tabs and a few sections. */
export function RecordSkeleton() {
	return (
		<Busy label="Loading">
			<Box sx={{ ...CARD, flexDirection: 'row', alignItems: 'center', gap: '16px' }}>
				<Skeleton variant="rounded" width={72} height={72} sx={{ flexShrink: 0, borderRadius: '18px' }} />
				<Box sx={{ flex: 1 }}>
					<Skeleton variant="text" width="32%" height={30} />
					<Skeleton variant="text" width="55%" />
					<Skeleton variant="text" width="25%" />
				</Box>
				<Skeleton variant="rounded" width={96} height={36} sx={{ display: { xs: 'none', sm: 'block' } }} />
			</Box>
			<Box sx={{ display: 'flex', gap: '24px', borderBottom: `1px solid ${DESK.line}`, pb: '10px' }}>
				{[64, 80, 72, 88].map((width, i) => (
					<Skeleton key={i} variant="text" width={width} height={22} />
				))}
			</Box>
			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' }, gap: '16px' }}>
				<PanelSkeleton rows={5} />
				<PanelSkeleton rows={3} />
			</Box>
		</Busy>
	)
}

/** An application (doctor or provider verification) before it loads: the title line, the fact grid and its documents. */
export function ApplicationSkeleton() {
	return (
		<Busy label="Loading the application">
			<Box sx={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
				<Box sx={{ flex: 1 }}>
					<Skeleton variant="text" width="30%" height={30} />
					<Skeleton variant="text" width="50%" />
				</Box>
				<Skeleton variant="rounded" width={110} height={36} />
			</Box>
			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: '16px' }}>
				<PanelSkeleton rows={5} />
				<PanelSkeleton rows={5} />
			</Box>
		</Busy>
	)
}

/** A short list inside a card (reviews, activity): `rows` lines in place of "Loading…". */
export function LinesSkeleton({ rows = 3, label = 'Loading' }: { rows?: number; label?: string }) {
	return (
		<Box role="status" aria-busy="true" aria-label={label}>
			{Array.from({ length: rows }, (_, i) => (
				<Box key={i} sx={{ py: '10px', borderTop: i === 0 ? 0 : `1px solid ${DESK.lineSoft}` }}>
					<Skeleton variant="text" width={`${60 - (i % 3) * 10}%`} />
					<Skeleton variant="text" width="85%" height={14} />
				</Box>
			))}
		</Box>
	)
}

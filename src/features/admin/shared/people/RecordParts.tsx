// src/features/admin/shared/people/RecordParts.tsx
//
// The cards a record is made of: a titled card, a grid of facts, the documents and the number tiles of Performance.
import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import StatusPill from '../../../../components/common/StatusPill/StatusPill'
import { DESK } from '../../../../styles/deskTokens'
import { CAPS, CARD } from '../../verification/consoleStyles'
import { DOCUMENT_STATUS, monthYear } from './peopleFormat'
import type { RecordDocument } from './peopleTypes'

export const RAISED = '0 1px 2px #12373E0F, 0 8px 20px -10px #12373E2E'

export function SectionCard({
	title,
	aside,
	caps = false,
	children,
}: {
	title: string
	/** Right of the title: a link or a short note. */
	aside?: ReactNode
	/** The small capital heading of the patient's profile cards. */
	caps?: boolean
	children: ReactNode
}) {
	return (
		<Box
			component="section"
			sx={{
				...CARD,
				boxShadow: RAISED,
				p: '18px',
				display: 'flex',
				flexDirection: 'column',
				gap: '14px',
				minWidth: 0,
			}}
		>
			<Box
				sx={{
					display: 'flex',
					flexWrap: 'wrap',
					justifyContent: 'space-between',
					alignItems: 'center',
					gap: '8px',
				}}
			>
				<Box
					component="h2"
					sx={
						caps
							? { ...CAPS, m: 0, letterSpacing: '0.06em', textTransform: 'uppercase' }
							: { m: 0, fontSize: 16, fontWeight: 800 }
					}
				>
					{title}
				</Box>
				{aside && <Box sx={{ fontSize: 13, color: DESK.muted }}>{aside}</Box>}
			</Box>
			{children}
		</Box>
	)
}

/** The content of a tab with a narrow column on the right (actions, a new note). */
export function TwoColumns({ children, side }: { children: ReactNode; side: ReactNode }) {
	return (
		<Box
			sx={{
				display: 'grid',
				gap: '16px',
				alignItems: 'start',
				gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 340px' },
			}}
		>
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>{children}</Box>
			{side}
		</Box>
	)
}

export function DetailsGrid({
	items,
	columns = 3,
}: {
	/** An item with no label is an empty cell, keeping the ones after it in their columns. */
	items: { label: string; value: ReactNode }[]
	columns?: 2 | 3
}) {
	return (
		<Box
			component="dl"
			sx={{
				m: 0,
				display: 'grid',
				gap: '14px 20px',
				gridTemplateColumns: { xs: '1fr 1fr', md: `repeat(${columns}, minmax(0, 1fr))` },
			}}
		>
			{items.map((item, index) => (
				<Box key={index} aria-hidden={item.label ? undefined : true} sx={{ minWidth: 0 }}>
					{item.label && (
						<>
							<Box component="dt" sx={{ fontSize: 12, color: DESK.muted }}>
								{item.label}
							</Box>
							<Box component="dd" sx={{ m: 0, fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}>
								{item.value || '—'}
							</Box>
						</>
					)}
				</Box>
			))}
		</Box>
	)
}

export function DocumentsCard({ documents }: { documents: RecordDocument[] }) {
	return (
		<SectionCard title="Documents">
			{documents.length === 0 ? (
				<Box sx={{ fontSize: 14, color: DESK.muted }}>No documents on file.</Box>
			) : (
				<Box sx={{ border: '1px solid #E3EAEB', borderRadius: '12px' }}>
					{documents.map((document, index) => {
						const state = DOCUMENT_STATUS[document.status]
						const when = monthYear(document.changed_at)
						return (
							<Box
								key={document.id}
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: '10px',
									p: '10px 12px',
									borderTop: index ? `1px solid ${DESK.lineSoft}` : 0,
								}}
							>
								<Box sx={{ flex: 1, minWidth: 0 }}>
									<Box sx={{ fontSize: 13, fontWeight: 700 }}>{document.name}</Box>
									<Box sx={{ fontSize: 12, color: DESK.muted }}>
										{[state.note, when].filter(Boolean).join(' · ')}
									</Box>
								</Box>
								<StatusPill size="md" tone={state.tone} label={state.label} />
							</Box>
						)
					})}
				</Box>
			)}
		</SectionCard>
	)
}

export interface Kpi {
	label: string
	value: ReactNode
	note?: ReactNode
}

export function KpiRow({ items }: { items: Kpi[] }) {
	return (
		<Box sx={{ display: 'grid', gap: '12px', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
			{items.map((item) => (
				<Box key={item.label} sx={{ ...CARD, borderRadius: '14px', boxShadow: RAISED, p: '12px 14px' }}>
					<Box sx={{ fontSize: 12, fontWeight: 600, color: DESK.muted }}>{item.label}</Box>
					<Box sx={{ fontSize: 22, fontWeight: 800 }}>{item.value}</Box>
					{item.note && <Box sx={{ fontSize: 12, color: DESK.muted }}>{item.note}</Box>}
				</Box>
			))}
		</Box>
	)
}

/** A label on the left, a number on the right. */
export function Lines({ items }: { items: { label: string; value: ReactNode }[] }) {
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
			{items.map((item) => (
				<Box
					key={item.label}
					sx={{ display: 'flex', justifyContent: 'space-between', gap: '12px', fontSize: 14 }}
				>
					<Box sx={{ color: DESK.inkSoft }}>{item.label}</Box>
					<Box sx={{ fontWeight: 600 }}>{item.value}</Box>
				</Box>
			))}
		</Box>
	)
}

// src/features/medical-records/RecordListItem.tsx
//
// One row of the records list: the type's tile, a small caps caption, the title and the line under it, and the date with where the
// record came from. The chosen row is tinted.
import { Box } from '@mui/material'
import DeskIcon from '../../components/common/Icon/DeskIcon'
import { DESK } from '../../styles/deskTokens'
import { captionOf, recordDateLabel } from './medicalRecordsView'
import type { MedicalRecord } from './medicalRecordsTypes'
import { RECORD_ICONS, SOURCE_TAGS } from './recordVisuals'

interface RecordListItemProps {
	record: MedicalRecord
	selected: boolean
	/** A line under the last row of a group has no rule. */
	last: boolean
	onSelect: () => void
}

const ellipsis = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } as const

export default function RecordListItem({ record, selected, last, onSelect }: RecordListItemProps) {
	const caption = captionOf(record)
	return (
		<Box
			component="button"
			type="button"
			aria-pressed={selected}
			onClick={onSelect}
			sx={{
				width: '100%',
				p: '12px 16px',
				border: 0,
				borderBottom: last ? 0 : `1px solid ${DESK.lineSoft}`,
				bgcolor: selected ? DESK.primaryTint : DESK.raised,
				color: DESK.ink,
				fontFamily: 'inherit',
				textAlign: 'left',
				display: 'grid',
				gridTemplateColumns: '40px minmax(0, 1fr) 128px',
				alignItems: 'center',
				gap: '14px',
				cursor: 'pointer',
				'&:hover': { bgcolor: selected ? DESK.primaryTint : DESK.page },
				'&:focus-visible': { outline: 'none', boxShadow: `inset 0 0 0 2px ${DESK.primary}` },
			}}
		>
			<Box
				component="span"
				aria-hidden="true"
				sx={{
					width: 40,
					height: 40,
					borderRadius: '10px',
					bgcolor: DESK.primarySoft,
					color: DESK.primary,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
				}}
			>
				<DeskIcon d={RECORD_ICONS[record.type]} size={20} />
			</Box>
			<Box component="span" sx={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '1px' }}>
				{caption ? (
					<Box
						component="span"
						sx={{
							fontSize: 10,
							lineHeight: '13px',
							fontWeight: 800,
							letterSpacing: '0.05em',
							color: DESK.primary,
						}}
					>
						{caption}
					</Box>
				) : null}
				<Box component="span" sx={{ fontSize: 14, lineHeight: '20px', fontWeight: 800, ...ellipsis }}>
					{record.title}
				</Box>
				{record.subtitle ? (
					<Box component="span" sx={{ fontSize: 12, lineHeight: '16px', color: DESK.muted, ...ellipsis }}>
						{record.subtitle}
					</Box>
				) : null}
			</Box>
			<Box component="span" sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
				<Box component="span" sx={{ fontSize: 13, lineHeight: '18px', fontWeight: 700 }}>
					{recordDateLabel(record.date)}
				</Box>
				<Box component="span" sx={{ fontSize: 12, lineHeight: '16px', color: DESK.faint }}>
					{SOURCE_TAGS[record.type]}
				</Box>
			</Box>
		</Box>
	)
}

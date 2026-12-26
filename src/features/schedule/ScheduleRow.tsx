// src/features/schedule/ScheduleRow.tsx
//
// One appointment of the day list: time, round initials, the patient's name with In-clinic / Video, the reason, the status chip, the one
// main button (Check in / Start video / Start consult / Open consultation) and the three-dots menu.
import { Box } from '@mui/material'
import DeskIcon from '../../components/common/Icon/DeskIcon'
import AvatarTile from '../../components/common/Avatar/AvatarTile'
import { buildS3Url } from '../../utils/s3'
import { drName } from '../../services/referralService'
import StatusPill from '../../components/common/StatusPill/StatusPill'
import DeskButton from '../../components/common/Button/DeskButton'
import DeskMenu from '../../components/common/Menu/DeskMenu'
import { DESK, DESK_ICONS } from '../../styles/deskTokens'
import { mainButtonBoxSx } from '../doctor/home/homeStyles'
import type { ScheduleActions } from './useScheduleActions'
import type { ScheduleRowVM } from './scheduleView'
import { menuItemsOf } from './scheduleMenu'

const MODE = {
	clinic: { label: 'In-clinic', icon: DESK_ICONS.clinic, ink: DESK.lilac },
	video: { label: 'Video', icon: DESK_ICONS.video, ink: DESK.info },
}

interface ScheduleRowProps {
	vm: ScheduleRowVM
	actions: ScheduleActions
	/** The row the page was opened on (?appointment_id=). */
	highlighted?: boolean
}

export default function ScheduleRow({ vm, actions, highlighted = false }: ScheduleRowProps) {
	const mode = vm.video ? MODE.video : MODE.clinic
	const items = menuItemsOf(vm, actions)
	const busy = actions.busyIds.has(vm.id)
	// One plain border for every row (only the row a link opened the page on is marked).
	const border = highlighted ? DESK.primary : DESK.line
	const isOpen = vm.main?.kind === 'open'

	return (
		<Box
			id={`schedule-row-${vm.id}`}
			sx={{
				display: 'flex',
				alignItems: 'center',
				flexWrap: { xs: 'wrap', sm: 'nowrap' },
				gap: '10px',
				p: '8px 12px',
				borderRadius: '12px',
				border: `1.5px solid ${border}`,
				bgcolor: vm.finished ? '#FBFCFC' : DESK.raised,
			}}
		>
			<Box component="span" sx={{ width: 46, flexShrink: 0, display: 'flex', flexDirection: 'column' }}>
				<Box component="b" sx={{ fontSize: 14, lineHeight: '17px', color: vm.finished ? DESK.faint : DESK.ink }}>
					{vm.time}
				</Box>
				<Box component="span" sx={{ fontSize: 10, fontWeight: 700, lineHeight: '12px', color: DESK.faint }}>
					{vm.ampm}
				</Box>
			</Box>
			<AvatarTile
				src={buildS3Url(vm.appt.patient?.avatar_s3_key) || undefined}
				alt={vm.name}
				initials={vm.initials}
				size={34}
				radius="round"
			/>
			<Box
				component="span"
				sx={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '1px' }}
			>
				<Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
					<Box
						component="b"
						title={vm.name}
						sx={{
							minWidth: 0,
							fontSize: 14,
							lineHeight: '19px',
							color: vm.finished ? DESK.muted : DESK.ink,
							whiteSpace: 'nowrap',
							overflow: 'hidden',
							textOverflow: 'ellipsis',
						}}
					>
						{vm.name}
					</Box>
					<Box
						component="span"
						sx={{
							display: 'inline-flex',
							alignItems: 'center',
							flexShrink: 0,
							whiteSpace: 'nowrap',
							gap: '4px',
							fontSize: 11,
							fontWeight: 700,
							color: mode.ink,
						}}
					>
						<DeskIcon d={mode.icon} size={12} />
						{mode.label}
					</Box>
				</Box>
				{vm.sub ? (
					<Box
						component="span"
						title={vm.sub}
						sx={{
							fontSize: 11,
							lineHeight: '14px',
							color: DESK.muted,
							whiteSpace: 'nowrap',
							overflow: 'hidden',
							textOverflow: 'ellipsis',
						}}
					>
						{vm.sub}
					</Box>
				) : null}
				{vm.appt.referral?.referring_doctor?.name ? (
					<Box
						component="span"
						title={`Referred by ${drName(vm.appt.referral.referring_doctor.name)}`}
						sx={{
							fontSize: 11,
							lineHeight: '14px',
							fontWeight: 700,
							color: DESK.primary,
							whiteSpace: 'nowrap',
							overflow: 'hidden',
							textOverflow: 'ellipsis',
						}}
					>
						{`Referred by ${drName(vm.appt.referral.referring_doctor.name)}`}
					</Box>
				) : null}
				{vm.appt.is_free_followup ? (
					<Box
						component="span"
						title="Free follow-up: no fee to collect"
						sx={{
							fontSize: 11,
							lineHeight: '14px',
							fontWeight: 700,
							color: DESK.success,
							whiteSpace: 'nowrap',
							overflow: 'hidden',
							textOverflow: 'ellipsis',
						}}
					>
						Free follow-up
					</Box>
				) : null}
			</Box>
			<StatusPill label={vm.label} tone={vm.tone} />
				<Box
				sx={{
					...(isOpen
						? { ...mainButtonBoxSx, '& > button, & > a': { ...mainButtonBoxSx['& > button, & > a'], borderColor: DESK.success } }
						: mainButtonBoxSx),
					// Phone: the button gets its own line under the patient (the menu sits at its right).
					flex: { xs: '1 1 calc(100% - 46px)', sm: '0 0 auto' },
					display: { xs: vm.main ? 'block' : 'none', sm: 'block' },
				}}
			>
				{vm.main ? (
					<DeskButton
						label={vm.main.label}
						kind={isOpen || vm.main.secondary ? 'secondary' : 'primary'}
						size="sm"
						onClick={() => {
							if (!busy) actions.runMain(vm, vm.main as NonNullable<typeof vm.main>)
						}}
					/>
				) : null}
			</Box>
				<Box
				sx={{
					width: 36,
					flexShrink: 0,
					display: { xs: items.length > 0 ? 'block' : 'none', sm: 'block' },
					ml: { xs: 'auto', sm: 0 },
				}}
			>
				{items.length > 0 ? <DeskMenu items={items} ariaLabel={`More options for ${vm.name}`} /> : null}
			</Box>
		</Box>
	)
}

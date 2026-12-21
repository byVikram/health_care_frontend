// src/features/schedule/RequestCard.tsx
//
// One booking request in the right column: who and when, the reason the patient gave, a red "may need urgent care" note with a Refer link
// when they marked it severe, and Decline / Accept (the three dots hold Accept, Ask to reschedule, Refer and Decline).
import { Box } from '@mui/material'
import AvatarTile from '../../components/common/Avatar/AvatarTile'
import DeskButton from '../../components/common/Button/DeskButton'
import DeskIcon from '../../components/common/Icon/DeskIcon'
import DeskMenu, { type DeskMenuItem } from '../../components/common/Menu/DeskMenu'
import StatusReasonNote from '../appointments/components/StatusReasonNote'
import { RESCHEDULE_ASK_STATUSES } from '../doctor/appointmentRules'
import { buildS3Url } from '../../utils/s3'
import { drName } from '../../services/referralService'
import { DESK, DESK_ICONS } from '../../styles/deskTokens'
import type { Appointment } from '../../types/appointment'
import { mainButtonBoxSx } from '../doctor/home/homeStyles'
import type { ScheduleActions } from './useScheduleActions'
import { requestWho } from './scheduleView'
import { initialsOf, isUrgentRequest, isVideoMode, reasonOf, slotWhenOf, statusLabelOf } from './scheduleUtils'

interface RequestCardProps {
	appt: Appointment
	actions: ScheduleActions
}

export default function RequestCard({ appt, actions }: RequestCardProps) {
	const flag = isUrgentRequest(appt)
	// "Free follow-up" stays visible for a video visit too: the doctor has no fee to collect either way.
	const videoMode = isVideoMode(appt.appointment_mode)
	const slotNote = appt.is_free_followup
		? videoMode
			? 'Video consult · Free follow-up'
			: 'Free follow-up'
		: videoMode
			? 'Video consult'
			: 'Pay at clinic'
	const busy = actions.busyIds.has(appt.id)
	const reason = reasonOf(appt)
	const status = statusLabelOf(appt).toLowerCase()
	const items: DeskMenuItem[] = [
		{
			key: 'accept',
			label: 'Accept request',
			sub: 'Patient is notified',
			icon: DESK_ICONS.check,
			tileBg: DESK.successSoft,
			tileInk: DESK.success,
			onSelect: () => actions.accept(appt),
		},
		...(RESCHEDULE_ASK_STATUSES.includes(status)
			? [
					{
						key: 'ask',
						label: 'Ask to reschedule',
						sub: 'Patient picks a new slot',
						icon: DESK_ICONS.calendar,
						tileBg: DESK.infoSoft,
						tileInk: DESK.info,
						onSelect: () => actions.askReschedule(appt),
					},
				]
			: []),
		{
			key: 'refer',
			label: 'Refer to another doctor',
			sub: "Share another doctor's profile",
			icon: DESK_ICONS.refer,
			tileBg: DESK.lilacSoft,
			tileInk: DESK.lilac,
			onSelect: () => actions.askRefer(appt),
		},
		{
			key: 'decline',
			label: 'Decline request',
			sub: 'Patient is notified',
			icon: DESK_ICONS.close,
			tileBg: DESK.dangerSoft,
			tileInk: DESK.danger,
			danger: true,
			onSelect: () => actions.askDecline(appt),
		},
	]

	return (
		<Box
			sx={{
				p: '14px',
				borderRadius: '14px',
				border: `1.5px solid ${flag ? DESK.dangerLine : DESK.line}`,
				bgcolor: DESK.raised,
				display: 'flex',
				flexDirection: 'column',
				gap: '10px',
			}}
		>
			<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
				<AvatarTile
					src={buildS3Url(appt.patient?.avatar_s3_key) || undefined}
					alt={appt.patient?.name}
					initials={initialsOf(appt.patient?.name)}
					size={36}
					radius="round"
				/>
				<Box component="span" sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
					<Box component="b" sx={{ fontSize: 14 }}>
						{appt.patient?.name ?? 'Patient'}
					</Box>
					<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
						{requestWho(appt)}
					</Box>
				</Box>
				<DeskMenu items={items} ariaLabel={`More options for ${appt.patient?.name ?? 'this request'}`} bare />
			</Box>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 13, fontWeight: 700 }}>
				<Box component="span" sx={{ display: 'flex', color: DESK.primary }}>
					<DeskIcon d={DESK_ICONS.calendar} size={14} />
				</Box>
				{slotWhenOf(appt)}
				<Box component="span" sx={{ fontWeight: 500, color: DESK.muted }}>
					· {slotNote}
				</Box>
			</Box>
			{appt.referral?.referring_doctor?.name ? (
				<Box
					sx={{
						display: 'flex',
						alignItems: 'flex-start',
						gap: '8px',
						p: '8px 10px',
						borderRadius: '9px',
						bgcolor: DESK.primarySoft,
						color: DESK.ink,
						fontSize: 12,
						lineHeight: '17px',
					}}
				>
					<Box component="span" aria-hidden="true" sx={{ display: 'flex', color: DESK.primary, pt: '1px' }}>
						<DeskIcon d={DESK_ICONS.refer} size={14} />
					</Box>
					<Box component="span" sx={{ minWidth: 0 }}>
						<b>{`Referred by ${drName(appt.referral.referring_doctor.name)}`}</b>
						{appt.referral.notes ? ` · ${appt.referral.notes}` : ''}
					</Box>
				</Box>
			) : null}
			{reason ? (
				<Box component="p" sx={{ m: 0, fontSize: 13, lineHeight: '19px', color: DESK.inkSoft }}>
					<b>Reason · </b>
					{reason}
				</Box>
			) : null}
			{status === 'rescheduled' ? (
				<StatusReasonNote
					status={status}
					title={appt.status_reason_title}
					reason={appt.status_reason}
					compact
				/>
			) : null}
			{flag ? (
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						gap: '8px',
						p: '8px 10px',
						borderRadius: '9px',
						bgcolor: DESK.dangerSoft,
						color: DESK.danger,
						fontSize: 12,
						fontWeight: 700,
					}}
				>
					<Box component="span" sx={{ flexGrow: 1 }}>
						May need urgent in-person care. Consider referring.
					</Box>
					<Box
						component="button"
						type="button"
						onClick={() => actions.askRefer(appt)}
						sx={{
							p: 0,
							border: 0,
							bgcolor: 'transparent',
							color: DESK.danger,
							fontFamily: 'inherit',
							fontSize: 12,
							fontWeight: 800,
							textDecoration: 'underline',
							cursor: 'pointer',
						}}
					>
						Refer
					</Box>
				</Box>
			) : null}
			<Box sx={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
				<Box sx={{ ...mainButtonBoxSx, width: 'min(170px, calc(50% - 4px))' }}>
					<DeskButton
						label="Decline"
						kind="danger"
						size="sm"
						disabled={busy}
						onClick={() => actions.askDecline(appt)}
					/>
				</Box>
				<Box sx={{ ...mainButtonBoxSx, width: 'min(170px, calc(50% - 4px))' }}>
					<DeskButton
						label="Accept"
						kind="primary"
						size="sm"
						onClick={() => {
							if (!busy) actions.accept(appt)
						}}
					/>
				</Box>
			</Box>
		</Box>
	)
}

// src/features/doctor/home/UpNextCard.tsx
//
// "Up next": the one patient to be seen next, as a large card: photo (or initials), name, age and gender, the reason the patient gave,
// the status chip, and a footer with the slot ("Today, 5:30 PM"), the token / "in 12 min" / mode and the actions (the
// one main button that fits: Check in / Start consult / Start video / Open consultation).
// The condition / allergy tags and the call button show when the appointment's patient carries them (phone, chronic_conditions,
// allergies); the call button is greyed out without a number.
import { Box } from '@mui/material'
import AvatarTile from '../../../components/common/Avatar/AvatarTile'
import DeskButton from '../../../components/common/Button/DeskButton'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import { DESK } from '../../../styles/deskTokens'
import { buildS3Url } from '../../../utils/s3'
import { clinicTodayIso } from '../appointmentRules'
import { formatMinutes, formatTime12h, initialsOf, minutesUntilStart, reasonOf } from '../../schedule/scheduleUtils'
import type { ScheduleRowVM } from '../../schedule/scheduleView'
import type { ScheduleActions } from '../../schedule/useScheduleActions'
import { menuItemsOf } from '../../schedule/scheduleMenu'
import DeskMenu from '../../../components/common/Menu/DeskMenu'
import { cardSx, mainButtonBoxSx } from './homeStyles'
import { CallButton, PatientTags } from './homeCommon'

interface Props {
	vm: ScheduleRowVM
	/** "06": the place in today's in-clinic queue; undefined for a video visit. */
	token?: string
	busy: boolean
	onMain: () => void
	/** Clicking the card opens the patient's details. */
	onInfo: () => void
	actions: ScheduleActions
}

/** "in 12 min" while ahead, "1h 30m late" once the slot started; null for another day. */
function whenOf(vm: ScheduleRowVM): string | null {
	const diff = minutesUntilStart(vm.appt)
	if (diff === null) return null
	if (diff > 0) return `in ${formatMinutes(diff)}`
	return vm.state === 'waiting' || vm.state === 'now' ? null : diff === 0 ? 'now' : `${formatMinutes(diff)} late`
}

export default function UpNextCard({ vm, token, busy, onMain, onInfo, actions }: Props) {
	const apt = vm.appt
	const patient = apt.patient
	const reason = reasonOf(apt)
	const meta = [patient?.age ? `${patient.age} yrs` : null, patient?.gender].filter(Boolean).join(' · ')
	const when = whenOf(vm)
	const footSub = [vm.video ? 'Video' : token ? `Token ${token}` : null, when, vm.video ? null : 'In-clinic']
		.filter(Boolean)
		.join(' · ')

	return (
		<Box
			role="button"
			tabIndex={0}
			aria-label={`Open ${vm.name}'s details`}
			onClick={onInfo}
			onKeyDown={(e) => {
				if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
					e.preventDefault()
					onInfo()
				}
			}}
			sx={{
				...cardSx,
				border: `1.5px solid ${DESK.mint}`,
				overflow: 'hidden',
				cursor: 'pointer',
				'&:hover': { boxShadow: '0 2px 10px #12373E14' },
			}}
		>
			<Box sx={{ p: { xs: '14px', md: '16px 18px 14px' }, display: 'flex', gap: { xs: '12px', md: '14px' } }}>
				<Box sx={{ display: { xs: 'none', sm: 'block' } }}>
					<AvatarTile
						src={buildS3Url(patient?.avatar_s3_key)}
						alt={vm.name}
						initials={initialsOf(vm.name)}
						size={52}
						radius={12}
					/>
				</Box>
				<Box sx={{ minWidth: 0, flexGrow: 1 }}>
					<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
						<Box sx={{ flexGrow: 1, minWidth: 0 }}>
							<Box sx={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '4px 12px' }}>
								<Box
									component="h3"
									sx={{ m: 0, fontSize: 18, lineHeight: '24px', fontWeight: 800, color: DESK.ink }}
								>
									{vm.name}
								</Box>
								{meta ? <Box sx={{ fontSize: 13, color: DESK.muted }}>{meta}</Box> : null}
							</Box>
						</Box>
						<Box sx={{ flexShrink: 0 }}>
								<StatusPill label={vm.label} tone={vm.tone} />
							</Box>
					</Box>
					{reason ? (
						<Box
							sx={{
								mt: '6px',
								fontSize: 14,
								lineHeight: '20px',
								color: DESK.ink,
								overflowWrap: 'anywhere',
							}}
						>
							{reason}
						</Box>
					) : null}
					<PatientTags conditions={patient?.chronic_conditions} allergies={patient?.allergies} />
				</Box>
			</Box>
			<Box
				sx={{
					display: 'flex',
					flexWrap: 'wrap',
					alignItems: 'center',
					gap: '10px 16px',
					p: { xs: '12px 14px', md: '12px 18px' },
					bgcolor: '#EEF6F6',
					borderTop: `1px solid ${DESK.lineSoft}`,
				}}
			>
				<Box sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: 180 } }}>
					<Box sx={{ fontSize: 14, fontWeight: 800, color: DESK.ink }}>
						{apt.appointment_date === clinicTodayIso() ? 'Today' : apt.appointment_date},{' '}
						{formatTime12h(apt.start_time)}
					</Box>
					{footSub ? <Box sx={{ fontSize: 12, color: DESK.muted }}>{footSub}</Box> : null}
				</Box>
				<Box
					onClick={(e) => e.stopPropagation()}
					sx={{
						display: 'flex',
						gap: '8px',
						flexWrap: 'wrap',
						alignItems: 'center',
						cursor: 'default',
						width: { xs: '100%', sm: 'auto' },
					}}
				>
					<CallButton phone={patient?.phone} size="md" />
					{vm.main ? (
						<Box sx={mainButtonBoxSx}>
							<DeskButton
								label={vm.main.label}
								kind={vm.main.secondary ? 'secondary' : 'primary'}
								size="md"
								onClick={busy ? undefined : onMain}
							/>
						</Box>
					) : null}
						{vm.main?.kind === 'open' ? (
							<Box sx={{ width: 34, flexShrink: 0 }} />
						) : (
							<DeskMenu items={menuItemsOf(vm, actions)} ariaLabel={`More options for ${vm.name}`} />
						)}
				</Box>
			</Box>
		</Box>
	)
}

// src/features/doctor/home/LaterTodayList.tsx
//
// "Later today": the rest of the patients still to be seen, one row each: time and token, the name with In-clinic / Video, age, gender
// and the reason, the status chip, the call button (greyed out without a phone number) and the one main button (Check in / Start
// consult / Start video).
import { Box } from '@mui/material'
import AvatarTile from '../../../components/common/Avatar/AvatarTile'
import { buildS3Url } from '../../../utils/s3'
import DeskButton from '../../../components/common/Button/DeskButton'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import { DESK } from '../../../styles/deskTokens'
import { formatTime12h } from '../../schedule/scheduleUtils'
import type { RowMain, ScheduleRowVM } from '../../schedule/scheduleView'
import type { ScheduleActions } from '../../schedule/useScheduleActions'
import { menuItemsOf } from '../../schedule/scheduleMenu'
import DeskMenu from '../../../components/common/Menu/DeskMenu'
import { cardSx, mainButtonBoxSx } from './homeStyles'
import { CallButton } from './homeCommon'

interface Props {
	items: ScheduleRowVM[]
	tokenOf: (vm: ScheduleRowVM) => string | undefined
	busyIds: Set<string>
	onMain: (vm: ScheduleRowVM, main: RowMain) => void
	onOpen: (vm: ScheduleRowVM) => void
	actions: ScheduleActions
}

export default function LaterTodayList({ items, tokenOf, busyIds, onMain, onOpen, actions }: Props) {
	return (
		<Box sx={{ ...cardSx, overflow: 'hidden' }}>
			{items.map((vm, index) => {
				const token = tokenOf(vm)
				const p = vm.appt.patient
					const who = [p?.age, p?.gender ? String(p.gender).trim().charAt(0).toUpperCase() : null].filter(Boolean).join(' ')
					const reason = [who, vm.sub].filter(Boolean).join(' · ')
				return (
					<Box
						key={vm.id}
						sx={{
							display: 'flex',
							alignItems: 'center',
							flexWrap: { xs: 'wrap', sm: 'nowrap' },
							gap: '10px 16px',
							p: { xs: '10px 14px', md: '10px 16px' },
							borderTop: index === 0 ? 0 : `1px solid ${DESK.lineSoft}`,
						}}
					>
						<Box sx={{ width: { xs: 64, sm: 76, md: 90 }, flexShrink: 0 }}>
							<Box sx={{ fontSize: 14, fontWeight: 800, color: DESK.ink }}>
								{formatTime12h(vm.appt.start_time)}
							</Box>
							<Box sx={{ fontSize: 11, color: DESK.muted }}>
								{vm.video ? 'Video' : token ? `Token ${token}` : 'In-clinic'}
							</Box>
						</Box>
						<AvatarTile
							src={buildS3Url(vm.appt.patient?.avatar_s3_key) || undefined}
							alt={vm.name}
							initials={vm.initials}
							size={40}
							radius="round"
						/>
						<Box
							component="button"
							type="button"
							onClick={() => onOpen(vm)}
							sx={{
								flex: { xs: '1 1 0', sm: '1 1 160px' },
								minWidth: 0,
								p: 0,
								border: 0,
								bgcolor: 'transparent',
								textAlign: 'left',
								fontFamily: 'inherit',
								cursor: 'pointer',
							}}
						>
							<Box sx={{ fontSize: 14, fontWeight: 800, color: DESK.ink }}>{vm.name}</Box>
							<Box
								sx={{
									fontSize: 12,
									color: DESK.muted,
									overflow: 'hidden',
									textOverflow: 'ellipsis',
									whiteSpace: 'nowrap',
								}}
							>
								<Box
									component="span"
									sx={{ fontWeight: 700, color: vm.video ? DESK.info : DESK.success }}
								>
									{vm.video ? 'Video' : 'In-clinic'}
								</Box>
								{reason ? ` · ${reason}` : ''}
							</Box>
						</Box>
						<StatusPill label={vm.label} tone={vm.tone} />
						<Box sx={{ flexBasis: '100%', height: 0, mt: '-10px', display: { xs: 'block', sm: 'none' } }} />
							<CallButton phone={vm.appt.patient?.phone} size="sm" />
						<Box sx={mainButtonBoxSx}>
							{vm.main ? (
								<DeskButton
									label={vm.main.label}
									kind={vm.main.secondary ? 'secondary' : 'primary'}
									size="sm"
									onClick={() => {
										if (!busyIds.has(vm.id)) onMain(vm, vm.main as RowMain)
									}}
								/>
							) : null}
						</Box>
							{vm.main?.kind === 'open' ? (
							<Box sx={{ width: 34, flexShrink: 0 }} />
						) : (
							<DeskMenu items={menuItemsOf(vm, actions)} ariaLabel={`More options for ${vm.name}`} />
						)}
					</Box>
				)
			})}
		</Box>
	)
}

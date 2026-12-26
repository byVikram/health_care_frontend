// src/features/schedule/scheduleMenu.ts
//
// The entries of an appointment's three-dots menu (Open visit summary, Ask to reschedule, Mark no-show, Cancel appointment), shared by the
// Schedule page and Doctor Dashboard V2. Which ones show is decided by the row view-model.
import type { DeskMenuItem } from '../../components/common/Menu/DeskMenu'
import { DESK, DESK_ICONS } from '../../styles/deskTokens'
import type { ScheduleActions } from './useScheduleActions'
import type { ScheduleRowVM } from './scheduleView'

export function menuItemsOf(vm: ScheduleRowVM, actions: ScheduleActions): DeskMenuItem[] {
	const items: DeskMenuItem[] = []
	const apt = vm.appt
	if (vm.canOpenSummary) {
		items.push({
			key: 'summary',
			label: 'Open visit summary',
			sub: 'Notes, prescription and vitals',
			icon: DESK_ICONS.file,
			tileBg: DESK.primarySoft,
			tileInk: DESK.primary,
			onSelect: () => actions.openSummary(apt),
		})
	}
	if (vm.canAskReschedule) {
		items.push({
			key: 'ask',
			label: 'Ask to reschedule',
			sub: 'Patient picks a new slot',
			icon: DESK_ICONS.calendar,
			tileBg: DESK.infoSoft,
			tileInk: DESK.info,
			onSelect: () => actions.askReschedule(apt),
		})
	}
	if (vm.canMarkNoShow) {
		items.push({
			key: 'noshow',
			label: 'Mark no-show',
			sub: vm.noShowHint,
			icon: DESK_ICONS.clock,
			tileBg: DESK.warningSoft,
			tileInk: DESK.warning,
			dimmed: !vm.noShowOpen,
			onSelect: () => actions.askNoShow(apt),
		})
	}
	if (vm.canCancel) {
		items.push({
			key: 'cancel',
			label: 'Cancel appointment',
			sub: 'Patient is notified',
			icon: DESK_ICONS.close,
			tileBg: DESK.dangerSoft,
			tileInk: DESK.danger,
			danger: true,
			onSelect: () => actions.askCancel(apt),
		})
	}
	return items
}

// src/components/common/Modal/ConfirmModal.tsx
//
// The yes / no question ("Delete this address?", "Replace your booking?"): a DeskDialog with a tile beside the title, the question's
// detail under it and Cancel / confirm buttons. `delete` is the destructive look (red tile, solid red button); `warning`, `info`,
// `success` and `confirm` keep the teal button and differ in the tile.

import DeskDialog from './DeskDialog'
import { DESK_ICONS } from '../../../styles/deskTokens'

type ConfirmVariant = 'delete' | 'warning' | 'success' | 'info' | 'confirm'

interface ConfirmModalProps {
	open: boolean
	onClose: () => void
	onConfirm?: () => void

	title: string
	description?: string

	variant?: ConfirmVariant

	confirmLabel?: string
	cancelLabel?: string

	loading?: boolean
	hideCancelButton?: boolean
}

const VARIANTS: Record<ConfirmVariant, { icon: string; tone: 'danger' | 'warning' | 'primary' }> = {
	delete: { icon: DESK_ICONS.trash, tone: 'danger' },
	warning: { icon: DESK_ICONS.alert, tone: 'warning' },
	success: { icon: DESK_ICONS.check, tone: 'primary' },
	info: { icon: DESK_ICONS.info, tone: 'primary' },
	confirm: { icon: DESK_ICONS.info, tone: 'primary' },
}

export default function ConfirmModal({
	open,
	onClose,
	onConfirm,
	title,
	description,
	variant = 'confirm',
	confirmLabel = 'Confirm',
	cancelLabel = 'Cancel',
	loading = false,
	hideCancelButton = false,
}: ConfirmModalProps) {
	const { icon, tone } = VARIANTS[variant]
	const destructive = variant === 'delete'

	return (
		<DeskDialog
			open={open}
			variant={destructive ? 'destructive' : 'default'}
			danger={destructive}
			icon={icon}
			tone={tone}
			title={title}
			body={description}
			okLabel={confirmLabel}
			cancelLabel={cancelLabel}
			hideCancel={hideCancelButton}
			busy={loading}
			width={440}
			onClose={onClose}
			onOk={() => onConfirm?.()}
		/>
	)
}

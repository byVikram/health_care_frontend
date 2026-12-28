// src/components/common/Modal/DeskDialog.tsx
//
// The confirmation window of the desktop designs: a rounded white card with a title, an optional second line and a close button, a
// body (text and / or the children), and Cancel / OK buttons at the bottom (OK red for a destructive choice).
// `variant="destructive"` is the look of every cancel / decline window: a red warning tile beside the title, a solid red OK button, and the
// two buttons sharing the footer's width under a thin rule.
import { Box, Dialog, Grow, Slide, useMediaQuery } from '@mui/material'
import type { ReactNode } from 'react'
import DeskIcon from '../Icon/DeskIcon'
import DeskButton from '../Button/DeskButton'
import { customScrollbar } from '../../../styles/commonStyles'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'

interface DeskDialogProps {
	open: boolean
	title: string
	sub?: string
	body?: string
	children?: ReactNode
	okLabel: string
	cancelLabel?: string
	/** Hide the Cancel button (a window with a single Done button); the close button at the top still closes it. */
	hideCancel?: boolean
	/** A destructive choice: the OK button is red. */
	danger?: boolean
	/** `destructive` (with `danger`) gives the cancel / decline look described above. */
	variant?: 'default' | 'destructive'
	/** SVG path of the tile beside the title (DESK_ICONS). The destructive look always has a tile (the warning sign unless given one); any other look has one only when this is given. */
	icon?: string
	/** The tile's colour: `danger` red (the destructive look's default), `warning` amber, `success` green, `primary` teal (the default when only `icon` is given). */
	tone?: 'danger' | 'warning' | 'success' | 'primary'
	/** No Cancel / OK row: the body has its own buttons (a form with its own Verify, a list to pick from). */
	hideFooter?: boolean
	/** The window cannot be dismissed (no close button, backdrop or Esc): a step the person has to take. */
	persistent?: boolean
	busy?: boolean
	okDisabled?: boolean
	width?: number
	onClose: () => void
	/** What the Cancel button does when it is not the same as closing ("Send another" next to a dismissable "Message sent"). */
	onCancel?: () => void
	onOk: () => void
}

const TILE_TONES = {
	danger: { bg: DESK.dangerSoft, fg: DESK.danger },
	warning: { bg: DESK.warningSoft, fg: DESK.warning },
	success: { bg: DESK.successSoft, fg: DESK.success },
	primary: { bg: DESK.primarySoft, fg: DESK.primary },
} as const

export default function DeskDialog({
	open,
	title,
	sub,
	body,
	children,
	okLabel,
	cancelLabel = 'Cancel',
	hideCancel = false,
	danger = false,
	variant = 'default',
	icon,
	tone,
	hideFooter = false,
	persistent = false,
	busy = false,
	okDisabled = false,
	width = 500,
	onClose,
	onCancel,
	onOk,
}: DeskDialogProps) {
	const destructive = variant === 'destructive'
	// a window with a tile (every cancel and yes / no question) is a bottom sheet on a phone
	const phone = useMediaQuery('(max-width:599.95px)')
	const tileIcon = icon ?? (destructive ? DESK_ICONS.alert : undefined)
	const sheet = !!tileIcon && phone
	const tileTone = TILE_TONES[tone ?? (destructive ? 'danger' : 'primary')]
	return (
		<Dialog
			open={open}
			onClose={busy || persistent ? undefined : onClose}
			slots={tileIcon ? { transition: sheet ? Slide : Grow } : undefined}
			slotProps={{
				...(sheet
					? { transition: { direction: 'up' as const }, container: { sx: { alignItems: 'flex-end' } } }
					: {}),
				backdrop: { sx: { bgcolor: DESK.scrim } },
				paper: {
					sx: {
						width: sheet ? '100%' : width,
						maxWidth: sheet ? '100%' : 'calc(100vw - 32px)',
						maxHeight: sheet ? '92%' : 'calc(100% - 32px)',
						m: sheet ? 0 : 2,
						p: sheet ? '24px 20px calc(20px + env(safe-area-inset-bottom))' : '24px',
						borderRadius: sheet ? '20px 20px 0 0' : '20px',
						boxShadow: DESK.shadowDialog,
						display: 'flex',
						flexDirection: 'column',
						gap: tileIcon ? '16px' : '18px',
						color: DESK.ink,
						// a tall dialog (the reschedule picker) scrolls with the app's shared thin scrollbar
						...customScrollbar,
						// a tall dialog scrolls; its parts keep their size (and the padding stays) instead of being squeezed into the box
						overflowY: 'auto',
						'& > *': { flexShrink: 0 },
					},
				},
			}}
		>
			<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
				{tileIcon ? (
					<Box
						aria-hidden="true"
						sx={{
							width: 44,
							height: 44,
							flexShrink: 0,
							borderRadius: '12px',
							bgcolor: tileTone.bg,
							color: tileTone.fg,
							display: 'inline-flex',
							alignItems: 'center',
							justifyContent: 'center',
						}}
					>
						<DeskIcon d={tileIcon} size={22} strokeWidth={2.2} />
					</Box>
				) : null}
				<Box sx={{ flexGrow: 1, minWidth: 0 }}>
					<Box component="h2" sx={{ m: 0, fontSize: 20, lineHeight: '26px', fontWeight: 800 }}>
						{title}
					</Box>
					{sub ? (
						<Box component="p" sx={{ m: '4px 0 0', fontSize: 14, lineHeight: '20px', color: DESK.muted }}>
							{sub}
						</Box>
					) : null}
				</Box>
				{persistent ? null : (
					<Box
						component="button"
						type="button"
						onClick={onClose}
						disabled={busy}
						aria-label="Close"
						sx={{
							width: 34,
							height: 34,
							flexShrink: 0,
							borderRadius: '9px',
							border: `1px solid ${DESK.lineStrong}`,
							bgcolor: DESK.raised,
							color: DESK.ink,
							display: 'inline-flex',
							alignItems: 'center',
							justifyContent: 'center',
							cursor: 'pointer',
						}}
					>
						<DeskIcon d={DESK_ICONS.close} size={16} strokeWidth={2.2} />
					</Box>
				)}
			</Box>
			{body ? (
				<Box component="p" sx={{ m: 0, fontSize: 14, lineHeight: '21px', color: DESK.inkSoft }}>
					{body}
				</Box>
			) : null}
			{children}
			{hideFooter ? null : (
				<Box
					sx={{
						display: 'flex',
						justifyContent: 'flex-end',
						alignSelf: 'stretch',
						gap: '12px',
						pt: tileIcon ? '16px' : '4px',
						...(tileIcon ? { borderTop: `1px solid ${DESK.lineSoft}` } : {}),
						// both buttons the same width and filling their slot, so the size and the gap are even
						'& > div': tileIcon ? { flex: 1 } : { width: 140 },
						'& button, & a': { width: '100%' },
					}}
				>
					{hideCancel ? null : (
						<Box>
							<DeskButton
								label={cancelLabel}
								kind="secondary"
								onClick={onCancel ?? onClose}
								disabled={busy}
								autoFocus={danger}
							/>
						</Box>
					)}
					<Box>
						<DeskButton
							label={okLabel}
							kind={danger ? (destructive ? 'destructive' : 'danger') : 'primary'}
							onClick={onOk}
							loading={busy}
							disabled={okDisabled}
						/>
					</Box>
				</Box>
			)}
		</Dialog>
	)
}

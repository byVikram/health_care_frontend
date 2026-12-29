// src/components/common/Modal/ReasonDialog.tsx
//
// "Cancel this booking?" / "Decline this request?": the one cancel window. A DeskDialog with a card for what is being cancelled, a reason to
// pick from a list and, optionally, a note. The reason list is the page's (a patient's reasons are not a doctor's).
// A `danger` dialog (every cancel / decline) gets the destructive look: a red warning tile, the `body` as a notice strip, and a solid red
// confirm button.
//
// Two ways to use it:
//   - the page makes the call itself and passes `busy` (an `onConfirm` that returns nothing), or
//   - `onConfirm` returns the outcome: { ok: true, message? } closes the window (and toasts `message`), { ok: false, error } keeps it open
//     and shows the error inside it. The window shows the spinner while the call runs, so the page needs no busy flag.
import { Box } from '@mui/material'
import { useState, type ChangeEvent } from 'react'
import { toast } from 'react-toastify'
import DeskDialog from './DeskDialog'
import DeskIcon from '../Icon/DeskIcon'
import DeskButton from '../Button/DeskButton'
import DialogNotice from '../DialogNotice/DialogNotice'
import ReasonList from './ReasonList'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'

export type ReasonOutcome = { ok: true; message?: string } | { ok: false; error: string }

interface ReasonDialogProps {
	open: boolean
	title: string
	sub?: string
	/** What is being cancelled: a small card under the title (icon, name, when). */
	summary?: { title: string; detail?: string; icon?: string }
	/** One line of what happens ("Nothing has been charged."), shown in a notice strip above the reasons. */
	body?: string
	reasons: readonly string[]
	/** The label above the list. */
	reasonLabel?: string
	/** The confirm button waits for a reason (a doctor's decline). Default: a reason is optional, as in the app's cancel sheet. */
	reasonRequired?: boolean
	/** "Prefer another time? Reschedule instead": a button under the reasons that closes this and starts the reschedule. */
	onReschedule?: () => void | boolean | Promise<boolean | void>
	/** A short line under the list ("The patient sees this and is shown other doctors."). */
	help?: string
	/** Shows a free-text box with this label. With an "Other ..." reason in the list the box appears once that one is picked. */
	noteLabel?: string
	notePlaceholder?: string
	okLabel: string
	cancelLabel?: string
	danger?: boolean
	busy?: boolean
	onClose: () => void
	/** `reason` is the chosen text; `note` is what was typed in the note box (empty when none). */
	onConfirm: (reason: string, note: string) => void | Promise<ReasonOutcome | void>
}

const labelSx = { fontSize: 14, fontWeight: 800, color: DESK.ink }
const isOther = (reason: string) => /^other\b/i.test(reason)

export default function ReasonDialog({
	open,
	title,
	sub,
	summary,
	body,
	reasons,
	reasonLabel = 'Reason',
	reasonRequired = false,
	onReschedule,
	help,
	noteLabel,
	notePlaceholder,
	okLabel,
	cancelLabel = 'Back',
	danger = false,
	busy = false,
	onClose,
	onConfirm,
}: ReasonDialogProps) {
	const [reason, setReason] = useState('')
	const [note, setNote] = useState('')
	const [working, setWorking] = useState(false)
	const [error, setError] = useState('')

	// the note box waits for "Other ..." when the list has one (it is where the person says what the list did not)
	const showNote = !!noteLabel && (!reasons.some(isOther) || isOther(reason))

	const close = () => {
		setReason('')
		setNote('')
		setError('')
		onClose()
	}

	const confirm = async () => {
		setError('')
		const result = onConfirm(reason, showNote ? note.trim() : '')
		if (!result) return
		setWorking(true)
		try {
			const outcome = await result
			if (!outcome) return
			if (!outcome.ok) {
				setError(outcome.error)
				return
			}
			if (outcome.message) toast.success(outcome.message)
			close()
		} catch {
			setError('Something went wrong. Please try again.')
		} finally {
			setWorking(false)
		}
	}

	// "Reschedule instead": this window stays until the reschedule has started; one that is refused (`false`) leaves it open to cancel
	const reschedule = async (start: () => void | boolean | Promise<boolean | void>) => {
		setWorking(true)
		try {
			if ((await start()) === false) return
			close()
		} finally {
			setWorking(false)
		}
	}

	const waiting = busy || working

	return (
		<DeskDialog
			open={open}
			title={title}
			sub={sub}
			// a danger dialog shows the body as the notice strip below; any other keeps the plain line
			body={danger ? undefined : body}
			okLabel={okLabel}
			cancelLabel={cancelLabel}
			danger={danger}
			variant={danger ? 'destructive' : 'default'}
			busy={waiting}
			okDisabled={reasonRequired && !reason}
			onClose={close}
			onOk={() => void confirm()}
		>
			{summary ? (
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						gap: '12px',
						p: '10px 14px',
						borderRadius: '12px',
						border: `1px solid ${DESK.line}`,
						bgcolor: DESK.page,
					}}
				>
					<Box
						aria-hidden="true"
						sx={{
							width: 36,
							height: 36,
							flexShrink: 0,
							borderRadius: '10px',
							bgcolor: DESK.raised,
							border: `1px solid ${DESK.lineStrong}`,
							color: DESK.primary,
							display: 'inline-flex',
							alignItems: 'center',
							justifyContent: 'center',
						}}
					>
						<DeskIcon d={summary.icon ?? DESK_ICONS.calendar} size={18} strokeWidth={2.2} />
					</Box>
					<Box sx={{ minWidth: 0 }}>
						<Box sx={{ fontSize: 14, fontWeight: 800, color: DESK.ink }}>{summary.title}</Box>
						{summary.detail ? <Box sx={{ fontSize: 13, color: DESK.muted }}>{summary.detail}</Box> : null}
					</Box>
				</Box>
			) : null}
			{danger && body ? <DialogNotice>{body}</DialogNotice> : null}
			<ReasonList
				reasons={reasons}
				value={reason}
				onChange={setReason}
				label={reasonLabel}
				optional={!reasonRequired}
				disabled={waiting}
			/>
			{help ? (
				<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
					{help}
				</Box>
			) : null}
			{showNote ? (
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
					<Box component="span" sx={labelSx}>
						{noteLabel}
					</Box>
					<Box
						component="textarea"
						rows={2}
						autoFocus={isOther(reason)}
						value={note}
						onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setNote(e.target.value)}
						placeholder={notePlaceholder}
						aria-label={noteLabel}
						disabled={waiting}
						sx={{
							boxSizing: 'border-box',
							width: '100%',
							p: '10px 14px',
							borderRadius: '12px',
							border: `1px solid ${DESK.lineStrong}`,
							bgcolor: DESK.page,
							fontFamily: 'inherit',
							fontSize: 14,
							lineHeight: '21px',
							color: DESK.ink,
							resize: 'vertical',
							'&::placeholder': { color: DESK.faint },
							'&:focus': { outline: 'none', borderColor: DESK.primary, bgcolor: DESK.raised },
						}}
					/>
				</Box>
			) : null}
			{onReschedule ? (
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: '12px',
						p: '8px 8px 8px 14px',
						borderRadius: '12px',
						border: `1px dashed ${DESK.lineStrong}`,
						fontSize: 14,
						color: DESK.inkSoft,
					}}
				>
					<Box component="span">Prefer another time?</Box>
					<DeskButton
						label="Reschedule instead"
						kind="secondary"
						size="sm"
						icon={DESK_ICONS.calendar}
						fullWidth={false}
						disabled={waiting}
						onClick={() => void reschedule(onReschedule)}
					/>
				</Box>
			) : null}
			{error ? <DialogNotice tone="danger">{error}</DialogNotice> : null}
		</DeskDialog>
	)
}

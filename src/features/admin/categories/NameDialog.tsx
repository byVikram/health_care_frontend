// Add or edit a category or a sub-category: a name and a short description.
import { useState } from 'react'
import { toast } from 'react-toastify'
import DeskButton from '../../../components/common/Button/DeskButton'
import DeskDialog from '../../../components/common/Modal/DeskDialog'
import { Field, TextInput } from '../shared/fields'

interface Props {
	title: string
	sub?: string
	okLabel: string
	label?: string
	description?: string
	maxDescription: number
	onClose: () => void
	/** Saves; an error has already been said by the request layer. */
	onSave: (input: { label: string; description: string }) => Promise<void>
	/** Offered when the thing may be removed. */
	onDelete?: () => Promise<void>
}

export default function NameDialog(props: Props) {
	const [label, setLabel] = useState(props.label ?? '')
	const [description, setDescription] = useState(props.description ?? '')
	const [busy, setBusy] = useState(false)

	const run = async (action: () => Promise<void>) => {
		setBusy(true)
		try {
			await action()
			props.onClose()
		} catch {
			// the request layer has already said why
		} finally {
			setBusy(false)
		}
	}

	const save = () => {
		if (!label.trim()) {
			toast.warning('Enter a name.')
			return
		}
		void run(() => props.onSave({ label: label.trim(), description: description.trim() }))
	}

	return (
		<DeskDialog
			open
			title={props.title}
			sub={props.sub}
			okLabel={props.okLabel}
			busy={busy}
			onClose={props.onClose}
			onOk={save}
		>
			<Field label="NAME *">
				<TextInput value={label} onChange={setLabel} maxLength={100} autoFocus />
			</Field>
			<Field label="DESCRIPTION" hint={`${description.length}/${props.maxDescription}`}>
				<TextInput value={description} onChange={setDescription} maxLength={props.maxDescription} rows={2} />
			</Field>
			{props.onDelete && (
				<DeskButton label="Delete" kind="secondary" disabled={busy} onClick={() => void run(props.onDelete!)} />
			)}
		</DeskDialog>
	)
}

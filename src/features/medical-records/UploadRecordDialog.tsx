// src/features/medical-records/UploadRecordDialog.tsx
//
// "Upload a record", the design's two steps in one window: first a drop zone (drag a file in, or Choose a file), then "Record details":
// the file, what it is (Prescription / Lab report), the date on it and who it is saved to. The title and "Doctor / lab" boxes of the
// first design are not here: the server names a record by its kind and keeps no doctor for an upload. Only the first step's file is
// checked here (a PDF or a JPG / PNG / WEBP of at most 20 MB); the server checks it again from the file's content, and its reason
// shows under the form when a save fails. The page mounts it fresh for every upload, so it never remembers the last one.
import { Box } from '@mui/material'
import { useRef, useState, type DragEvent } from 'react'
import AppDatePicker from '../../components/common/DatePicker/AppDatePicker'
import DeskIcon from '../../components/common/Icon/DeskIcon'
import DeskDialog from '../../components/common/Modal/DeskDialog'
import PersonSelect, { type PersonSelectOption } from '../../components/common/PersonSelect/PersonSelect'
import PillToggle from '../../components/common/PillToggle/PillToggle'
import { DESK, DESK_ICONS } from '../../styles/deskTokens'
import { fileBadge, fileSizeLabel, isPdfFile, todayIso } from './medicalRecordsView'
import { UPLOAD_ACCEPT, UPLOAD_MAX_BYTES, recordsErrorMessage } from './medicalRecordsService'
import type { RecordKind, UploadDraft } from './medicalRecordsTypes'
import { UPLOAD_KINDS } from './recordVisuals'

interface UploadRecordDialogProps {
	/** Who the record is saved to at first (the person whose records are open). */
	memberId: string
	people: PersonSelectOption[]
	onClose: () => void
	/** Saves the upload; rejects with the reason a failed save shows. */
	onSave: (draft: UploadDraft) => Promise<void>
	onAddPerson: () => void
}

const ACCEPTED = UPLOAD_ACCEPT.split(',')

/** Why a file cannot be uploaded, or '' when it can. */
function problemWith(file: File): string {
	const okType = ACCEPTED.includes(file.type) || isPdfFile(file)
	if (!okType) return 'Choose a PDF, or a JPG, PNG or WEBP photo.'
	if (file.size > UPLOAD_MAX_BYTES) return 'This file is too large. The limit is 20 MB.'
	return ''
}

export default function UploadRecordDialog({
	memberId,
	people,
	onClose,
	onSave,
	onAddPerson,
}: UploadRecordDialogProps) {
	const input = useRef<HTMLInputElement>(null)
	const [file, setFile] = useState<File | null>(null)
	const [dragging, setDragging] = useState(false)
	const [fileError, setFileError] = useState('')
	const [kind, setKind] = useState<RecordKind | undefined>(undefined)
	const [date, setDate] = useState<string | null>(todayIso())
	const [forId, setForId] = useState(memberId)
	const [busy, setBusy] = useState(false)
	const [saveError, setSaveError] = useState('')

	const take = (picked: File | undefined) => {
		if (!picked) return
		const problem = problemWith(picked)
		setFileError(problem)
		if (!problem) {
			setFile(picked)
			setSaveError('')
		}
	}

	const onDrop = (event: DragEvent<HTMLElement>) => {
		event.preventDefault()
		setDragging(false)
		take(event.dataTransfer.files?.[0])
	}

	const save = async () => {
		if (!file || !kind || !date || busy) return
		setBusy(true)
		setSaveError('')
		try {
			await onSave({ memberId: forId, kind, date, file })
		} catch (error) {
			setSaveError(recordsErrorMessage(error))
			setBusy(false)
		}
	}

	const hint = UPLOAD_KINDS.find((entry) => entry.value === kind)?.hint ?? 'Pick one so it’s filed in the right place'
	const person = people.find((entry) => entry.id === forId)
	const picker = (
		<input
			ref={input}
			type="file"
			accept={UPLOAD_ACCEPT}
			hidden
			onChange={(event) => {
				take(event.target.files?.[0])
				// the same file can be chosen again after Replace
				event.target.value = ''
			}}
		/>
	)

	return (
		<>
			{picker}
			<DeskDialog
				icon={DESK_ICONS.upload}
				open
				width={560}
				title={file ? 'Record details' : 'Upload a record'}
				sub={file ? 'Add a few details so it’s easy to find later' : 'Old prescriptions and lab reports'}
				okLabel={file ? 'Save record' : 'Choose a file'}
				okDisabled={file ? !kind || !date : false}
				busy={busy}
				onClose={onClose}
				onOk={() => (file ? void save() : input.current?.click())}
			>
				{file ? (
					<>
						<Box
							sx={{
								display: 'flex',
								alignItems: 'center',
								gap: '10px',
								p: '10px 12px',
								borderRadius: '12px',
								bgcolor: DESK.page,
							}}
						>
							<Box
								component="span"
								aria-hidden="true"
								sx={{
									flexShrink: 0,
									width: 40,
									height: 48,
									borderRadius: '6px',
									bgcolor: DESK.raised,
									border: `1px solid ${DESK.lineStrong}`,
									display: 'flex',
									alignItems: 'flex-end',
									justifyContent: 'center',
									pb: '4px',
									boxSizing: 'border-box',
									fontSize: 9,
									fontWeight: 800,
									color: DESK.primary,
								}}
							>
								{fileBadge(file)}
							</Box>
							<Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
								<Box
									component="b"
									sx={{
										fontSize: 14,
										lineHeight: '19px',
										whiteSpace: 'nowrap',
										overflow: 'hidden',
										textOverflow: 'ellipsis',
									}}
								>
									{file.name}
								</Box>
								<Box component="span" sx={{ fontSize: 12, lineHeight: '16px', color: DESK.muted }}>
									{isPdfFile(file) ? 'PDF' : 'Photo'} · {fileSizeLabel(file.size)}
								</Box>
							</Box>
							<Box
								component="button"
								type="button"
								disabled={busy}
								onClick={() => setFile(null)}
								sx={{
									p: 0,
									border: 0,
									bgcolor: 'transparent',
									color: DESK.primary,
									fontFamily: 'inherit',
									fontSize: 13,
									fontWeight: 800,
									cursor: 'pointer',
								}}
							>
								Replace
							</Box>
						</Box>

						<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
							<Box component="span" sx={{ fontSize: 13, lineHeight: '18px', fontWeight: 800 }}>
								What is it?
							</Box>
							<PillToggle
								value={kind}
								options={UPLOAD_KINDS.map((entry) => ({ value: entry.value, label: entry.label }))}
								onChange={setKind}
								ariaLabel="Record type"
							/>
							<Box component="span" sx={{ fontSize: 12, lineHeight: '16px', color: DESK.muted }}>
								{hint}
							</Box>
						</Box>

						<AppDatePicker
							label="Date on record"
							labelPosition="top"
							value={date}
							onChange={setDate}
							valueFormat="YYYY-MM-DD"
							format="DD MMM YYYY"
							disableFuture
						/>

						<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
							<PersonSelect
								label="Save to"
								people={people}
								value={forId}
								onChange={setForId}
								onAdd={onAddPerson}
							/>
							<Box component="span" sx={{ fontSize: 12, lineHeight: '16px', color: DESK.muted }}>
								It will only appear in{' '}
								{person && person.note !== 'You' ? `${person.name.split(' ')[0]}’s` : 'your'} medical
								records.
							</Box>
						</Box>

						{saveError ? (
							<Box role="alert" sx={{ fontSize: 13, fontWeight: 700, color: DESK.danger }}>
								{saveError}
							</Box>
						) : null}
					</>
				) : (
					<>
						<Box
							onDragOver={(event: DragEvent<HTMLElement>) => {
								event.preventDefault()
								setDragging(true)
							}}
							onDragLeave={() => setDragging(false)}
							onDrop={onDrop}
							sx={{
								height: 200,
								borderRadius: '16px',
								border: `1.5px dashed ${dragging ? DESK.primary : DESK.lineStrong}`,
								bgcolor: dragging ? DESK.primaryTint : '#F9FBFB',
								display: 'flex',
								flexDirection: 'column',
								alignItems: 'center',
								justifyContent: 'center',
								gap: '8px',
							}}
						>
							<Box
								component="span"
								aria-hidden="true"
								sx={{
									width: 52,
									height: 52,
									borderRadius: '14px',
									bgcolor: DESK.primarySoft,
									color: DESK.primary,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
								}}
							>
								<DeskIcon d={DESK_ICONS.upload} size={26} />
							</Box>
							<Box component="b" sx={{ fontSize: 16 }}>
								Drag and drop your file here
							</Box>
							<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
								or use the Choose a file button below
							</Box>
						</Box>
						{fileError ? (
							<Box role="alert" sx={{ fontSize: 13, fontWeight: 700, color: DESK.danger }}>
								{fileError}
							</Box>
						) : null}
						<Box
							sx={{
								display: 'flex',
								gap: '8px',
								p: '10px 12px',
								borderRadius: '10px',
								bgcolor: DESK.page,
								fontSize: 12,
								lineHeight: '17px',
								color: DESK.muted,
							}}
						>
							<Box sx={{ color: DESK.primary, mt: '1px' }}>
								<DeskIcon d={DESK_ICONS.shield} size={16} />
							</Box>
							<span>
								Only you and doctors you consult can see your records. JPG, PNG, WEBP or PDF, up to 20
								MB.
							</span>
						</Box>
					</>
				)}
			</DeskDialog>
		</>
	)
}

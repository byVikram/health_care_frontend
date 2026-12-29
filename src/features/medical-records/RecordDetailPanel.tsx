// src/features/medical-records/RecordDetailPanel.tsx
//
// The side panel of the chosen record: its caption, title and date, a preview of the real file (a photo, a PDF, or a visit's prescription
// image, from a fresh signed link read when the record is chosen) and Download / Open full size. A record the patient uploaded can also
// be deleted (after asking); one from a doctor, a lab or a visit cannot (the server refuses it too). Nothing about the file's contents is
// shown beyond the file itself: the API has no medicines or lab values to read out, and none are made up.
import { Box } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import DeskButton from '../../components/common/Button/DeskButton'
import DeskDialog from '../../components/common/Modal/DeskDialog'
import AppSkeleton from '../../components/common/Skeleton/AppSkeleton'
import { DESK, DESK_ICONS } from '../../styles/deskTokens'
import { captionOf, recordDateLabel } from './medicalRecordsView'
import { recordFile, recordsErrorMessage } from './medicalRecordsService'
import type { MedicalRecord, RecordLink } from './medicalRecordsTypes'

interface RecordDetailPanelProps {
	record: MedicalRecord
	/** Deletes a record the patient uploaded (rejects with the server's reason); the panel asks first. */
	onDelete: (record: MedicalRecord) => Promise<void>
	/** The panel fills its column (the doctor's consultation page) instead of the 420px side panel of the Medical records page. */
	fullWidth?: boolean
}

type Preview =
	| { state: 'loading' }
	| { state: 'error'; message: string }
	| { state: 'none' }
	| { state: 'ready'; link: RecordLink }

const isPdf = (link: RecordLink) => link.contentType === 'application/pdf' || /\.pdf(\?|$)/i.test(link.url)

const fileName = (record: MedicalRecord, link: RecordLink) =>
	`${record.title.replace(/[^\w.-]+/g, '_')}.${isPdf(link) ? 'pdf' : 'jpg'}`

export default function RecordDetailPanel({ record, onDelete, fullWidth = false }: RecordDetailPanelProps) {
	const [preview, setPreview] = useState<Preview>({ state: 'loading' })
	const [reloadKey, setReloadKey] = useState(0)
	const [downloading, setDownloading] = useState(false)
	const [asking, setAsking] = useState(false)
	const [deleting, setDeleting] = useState(false)

	// Only the ids start a new read: a parent that builds `record` again on every render (the consultation and appointment pages) must not
	// make the panel ask for the link, and flash its skeleton, each time.
	const recordId = record.id
	const appointmentId = record.appointmentId

	// A fresh signed link every time a record is chosen (a link lives about 5 minutes); only the newest answer may fill the panel.
	useEffect(() => {
		let active = true
		const load = async () => {
			setPreview({ state: 'loading' })
			try {
				const link = await recordFile({ id: recordId, appointmentId })
				if (active) setPreview(link ? { state: 'ready', link } : { state: 'none' })
			} catch (error) {
				if (active) setPreview({ state: 'error', message: recordsErrorMessage(error) })
			}
		}
		void load()
		return () => {
			active = false
		}
	}, [recordId, appointmentId, reloadKey])

	const download = useCallback(async () => {
		if (preview.state !== 'ready') return
		const { link } = preview
		setDownloading(true)
		try {
			// Read the file and save it under a proper name; where the storage does not allow that, open it in a new tab instead.
			const res = await fetch(link.url)
			if (!res.ok) throw new Error('download failed')
			const href = URL.createObjectURL(await res.blob())
			const anchor = document.createElement('a')
			anchor.href = href
			anchor.download = fileName(record, link)
			anchor.click()
			URL.revokeObjectURL(href)
		} catch {
			window.open(link.url, '_blank', 'noopener,noreferrer')
		} finally {
			setDownloading(false)
		}
	}, [preview, record])

	const confirmDelete = async () => {
		setDeleting(true)
		try {
			await onDelete(record)
			setAsking(false)
			toast.success('Record deleted')
		} catch (error) {
			toast.error(recordsErrorMessage(error))
		} finally {
			setDeleting(false)
		}
	}

	const caption = captionOf(record)
	const title = record.type === 'rx' && record.appointmentId ? `Prescription · ${record.title}` : record.title
	const sub = [record.subtitle, recordDateLabel(record.date)].filter(Boolean).join(' · ')
	const ready = preview.state === 'ready' ? preview.link : null

	return (
		<Box
			component="aside"
			aria-label="Record details"
			sx={{
				flexShrink: 0,
				width: fullWidth ? '100%' : { xs: '100%', lg: 420 },
				minHeight: 0,
				borderRadius: '16px',
				border: `1px solid ${DESK.cardLine}`,
				bgcolor: DESK.raised,
				display: 'flex',
				flexDirection: 'column',
				overflowY: 'auto',
			}}
		>
			<Box
				sx={{
					flexShrink: 0,
					p: '18px 20px 16px',
					borderBottom: `1px solid ${DESK.lineSoft}`,
					display: 'flex',
					flexDirection: 'column',
					gap: '4px',
				}}
			>
				{caption ? (
					<Box
						component="span"
						sx={{
							fontSize: 11,
							lineHeight: '16px',
							fontWeight: 800,
							letterSpacing: '0.06em',
							color: DESK.primary,
						}}
					>
						{caption}
					</Box>
				) : null}
				<Box component="h2" sx={{ m: 0, fontSize: 18, lineHeight: '24px', fontWeight: 800 }}>
					{title}
				</Box>
				<Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: DESK.muted }}>
					{sub}
				</Box>
			</Box>

			<Box
				sx={{
					// never shrinks: a tall preview makes the panel scroll instead of spilling over the title and the buttons
					flexGrow: 1,
					flexShrink: 0,
					minHeight: 360,
					p: '20px',
					bgcolor: DESK.page,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
					gap: '12px',
				}}
			>
				{preview.state === 'loading' ? (
					<AppSkeleton height={380} sx={{ borderRadius: '6px' }} />
				) : preview.state === 'error' ? (
					<>
						<Box component="span" sx={{ fontSize: 14, color: DESK.muted, textAlign: 'center' }}>
							{preview.message}
						</Box>
						<Box sx={{ width: 140 }}>
							<DeskButton
								label="Try again"
								kind="secondary"
								size="md"
								onClick={() => setReloadKey((n) => n + 1)}
							/>
						</Box>
					</>
				) : preview.state === 'none' ? (
					<Box component="span" sx={{ fontSize: 14, color: DESK.muted, textAlign: 'center' }}>
						This record has no file to show yet.
					</Box>
				) : isPdf(preview.link) ? (
					<Box
						component="iframe"
						src={preview.link.url}
						title={`${title}, preview`}
						sx={{
							width: '100%',
							height: 460,
							border: 0,
							borderRadius: '6px',
							bgcolor: DESK.raised,
							boxShadow: '0 8px 24px #12373E24',
						}}
					/>
				) : (
					<Box
						component="img"
						src={preview.link.url}
						alt={`${title}, ${recordDateLabel(record.date)}`}
						sx={{
							maxWidth: '100%',
							maxHeight: 460,
							objectFit: 'contain',
							borderRadius: '6px',
							bgcolor: DESK.raised,
							boxShadow: '0 8px 24px #12373E24',
						}}
					/>
				)}
			</Box>

			<Box
				sx={{
					flexShrink: 0,
					position: 'sticky',
					bottom: 0,
					bgcolor: DESK.raised,
					p: '14px 20px',
					borderTop: `1px solid ${DESK.lineSoft}`,
					display: 'flex',
					flexWrap: 'wrap',
					gap: '8px',
				}}
			>
				<Box sx={{ flexShrink: 0 }}>
					<DeskButton
						label="Download"
						icon={DESK_ICONS.download}
						kind="secondary"
						loading={downloading}
						disabled={!ready}
						onClick={() => void download()}
						fullWidth={false}
					/>
				</Box>
				<Box sx={{ flexGrow: 1 }}>
					<DeskButton label="Open full size" kind="primary" href={ready?.url} external disabled={!ready} />
				</Box>
				{record.type === 'up' ? (
					<Box sx={{ flexShrink: 0 }}>
						<DeskButton
							label="Delete record"
							icon={DESK_ICONS.trash}
							iconOnly
							kind="danger"
							fullWidth={false}
							onClick={() => setAsking(true)}
						/>
					</Box>
				) : null}
			</Box>

			<DeskDialog
				variant="destructive"
				icon={DESK_ICONS.trash}
				open={asking}
				title="Delete this record?"
				sub={[title, recordDateLabel(record.date)].join(' · ')}
				body="The file is removed from your medical records. This cannot be undone."
				okLabel="Delete record"
				cancelLabel="Keep it"
				danger
				busy={deleting}
				onClose={() => setAsking(false)}
				onOk={() => void confirmDelete()}
			/>
		</Box>
	)
}

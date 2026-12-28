// src/features/admin/verification/DocumentsTab.tsx
//
// The applicant's documents: the list, a viewer (zoom and rotate for pictures; a PDF uses the browser's own viewer), what
// the document should match, and the decision on it. A decision is a draft until the application's verdict, and can be
// undone. The profile photo is listed to compare against but is not reviewed on its own (there is no record for that).
import { Box } from '@mui/material'
import { useState } from 'react'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { buildS3Url } from '../../../utils/s3'
import { BUTTON, CAPS, CARD } from './consoleStyles'
import { documentState, RE_UPLOAD_REASONS } from './documentState'
import { ageOf, agoText, dateText } from './verificationFormat'
import type { Application, ApplicationDocument } from './verificationService'

export type DocumentDecision = 'verified' | 'requires_reupload' | 'rejected' | 'pending'

interface DocumentsTabProps {
	application: Application
	/** False once the application is approved. */
	editable: boolean
	busy: boolean
	onDecide: (document: ApplicationDocument, decision: DocumentDecision, tags?: string[]) => void
}

const PHOTO = 'photo'

/** Name and value pairs the document on screen should agree with. */
const shouldMatch = (a: Application, document: ApplicationDocument): [string, string][] => {
	const born = a.date_of_birth ? `${dateText(a.date_of_birth)}` : null
	const pairs: [string, string | null | undefined][] =
		document.document_type === PHOTO
			? [
					['Gender', a.gender],
					['Age', a.date_of_birth ? `${ageOf(a.date_of_birth)} yrs` : null],
				]
			: document.document_type === 'identity'
				? [
						['Name', a.name],
						['Date of birth', born],
						['Gender', a.gender],
					]
				: document.document_type === 'qualification'
					? (() => {
							const degree = a.qualifications.find((q) => q.id === document.document_id)
							return [
								['Name', a.name],
								['Degree', degree?.qualification],
								['College', degree?.institution],
								['Passed', degree?.year_of_passing ? String(degree.year_of_passing) : null],
							]
						})()
					: [
							['Name', a.name],
							['Reg. no.', a.registration_number],
						]
	return pairs.filter((pair): pair is [string, string] => !!pair[1])
}

const iconButton = { ...BUTTON, width: 31, height: 34, p: 0, '&:disabled': { color: DESK.fainter, cursor: 'default' } }

export default function DocumentsTab({ application, editable, busy, onDecide }: DocumentsTabProps) {
	const photo: ApplicationDocument = {
		document_type: PHOTO,
		document_id: null,
		name: 'Profile photo',
		url: application.photo_url,
		file_type: 'image',
		file_name: null,
		uploaded_hours_ago: null,
		status: 'pending',
	}
	const documents = [...application.documents, photo]
	const [index, setIndex] = useState(0)
	const [zoom, setZoom] = useState(1)
	const [turn, setTurn] = useState(0)
	const [asking, setAsking] = useState(false)
	const [reason, setReason] = useState('')
	const current = documents[index] ?? documents[0]
	const url = current.url ? buildS3Url(current.url) : ''
	const verified = application.documents.filter((d) => d.status === 'approved').length

	const chip = (document: ApplicationDocument) =>
		document.document_type === PHOTO && document.url
			? { label: 'Uploaded', bg: DESK.chip, fg: DESK.muted }
			: documentState(document)

	const select = (next: number) => {
		setIndex(next)
		setZoom(1)
		setTurn(0)
		setAsking(false)
		setReason('')
	}

	/** The last decision on this document: who made it and why. */
	const decision = application.history.find(
		(h) => h.action.startsWith(`${current.document_type}_`) && h.document_id === current.document_id
	)
	const reviewer = decision?.by_me ? 'you' : decision?.by
	const tags = decision?.issue_tags.join(', ')
	const statusLine = !current.url
		? 'Not uploaded'
		: current.document_type === PHOTO
			? 'Check: clear face, plain background, matches the ID photo'
			: current.status === 'approved'
				? `Verified${reviewer ? ` by ${reviewer}` : ''}`
				: current.status === 'reupload'
					? `Re-upload asked${tags ? ` · ${tags}` : ''}`
					: current.status === 'rejected'
						? `Rejected${tags ? ` · ${tags}` : ''}`
						: 'Uploaded · check the details match the application'
	const decidable = editable && !!current.url && current.document_type !== PHOTO
	const facts = shouldMatch(application, current)

	return (
		<>
			<Box
				component="nav"
				aria-label="Documents"
				sx={{ ...CARD, p: '12px', display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto' }}
			>
				<Box sx={{ ...CAPS, p: '2px 4px 6px' }}>
					DOCUMENTS · {verified} of {application.documents.length} verified
				</Box>
				{documents.map((document, i) => {
					const state = chip(document)
					const active = i === index
					return (
						<Box
							key={`${document.document_type}-${document.document_id ?? i}`}
							component="button"
							type="button"
							aria-pressed={active}
							onClick={() => select(i)}
							sx={{
								...BUTTON,
								justifyContent: 'flex-start',
								alignItems: 'flex-start',
								textAlign: 'left',
								whiteSpace: 'normal',
								borderRadius: '12px',
								borderColor: active ? DESK.primary : '#E3EAEB',
								bgcolor: active ? DESK.primaryTint : DESK.raised,
								p: '10px',
								gap: '10px',
							}}
						>
							<Box
								sx={{
									width: 32,
									height: 32,
									flexShrink: 0,
									borderRadius: '9px',
									bgcolor: DESK.chip,
									color: DESK.primary,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
								}}
							>
								<DeskIcon d={DESK_ICONS.file} size={16} />
							</Box>
							<Box
								sx={{
									display: 'flex',
									flexDirection: 'column',
									alignItems: 'flex-start',
									gap: '2px',
									minWidth: 0,
								}}
							>
								<Box component="span" sx={{ fontSize: 13, fontWeight: 700, lineHeight: '17px' }}>
									{document.name}
								</Box>
								<Box
									component="span"
									sx={{
										fontSize: 11,
										fontWeight: 700,
										borderRadius: '6px',
										px: '6px',
										lineHeight: '20px',
										bgcolor: state.bg,
										color: state.fg,
									}}
								>
									{state.label}
								</Box>
							</Box>
						</Box>
					)
				})}
			</Box>

			<Box
				component="section"
				sx={{ ...CARD, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
			>
				<Box
					sx={{
						minHeight: 44,
						display: 'flex',
						alignItems: 'center',
						gap: '6px',
						px: '14px',
						py: '5px',
						borderBottom: '1px solid #E3EAEB',
					}}
				>
					<Box
						sx={{
							flex: 1,
							minWidth: 0,
							fontSize: 13,
							color: DESK.muted,
							overflow: 'hidden',
							textOverflow: 'ellipsis',
							whiteSpace: 'nowrap',
						}}
					>
						<Box component="b" sx={{ color: DESK.ink }}>
							{current.file_name ?? current.name}
						</Box>
						{current.uploaded_hours_ago !== null &&
							` · uploaded ${agoText(current.uploaded_hours_ago).toLowerCase()}`}
					</Box>
					<Box
						component="button"
						type="button"
						aria-label="Zoom out"
						disabled={current.file_type !== 'image' || zoom <= 0.6}
						onClick={() => setZoom((z) => Math.max(0.6, Math.round((z - 0.2) * 10) / 10))}
						sx={iconButton}
					>
						<DeskIcon d={DESK_ICONS.zoomOut} size={17} />
					</Box>
					<Box component="span" sx={{ width: 40, textAlign: 'center', fontSize: 12, fontWeight: 700 }}>
						{Math.round(zoom * 100)}%
					</Box>
					<Box
						component="button"
						type="button"
						aria-label="Zoom in"
						disabled={current.file_type !== 'image' || zoom >= 1.6}
						onClick={() => setZoom((z) => Math.min(1.6, Math.round((z + 0.2) * 10) / 10))}
						sx={iconButton}
					>
						<DeskIcon d={DESK_ICONS.zoomIn} size={17} />
					</Box>
					<Box
						component="button"
						type="button"
						aria-label="Rotate"
						disabled={current.file_type !== 'image'}
						onClick={() => setTurn((t) => (t + 90) % 360)}
						sx={iconButton}
					>
						<DeskIcon d={DESK_ICONS.rotate} size={17} />
					</Box>
					<Box
						component="a"
						aria-label="Download"
						href={url || undefined}
						target="_blank"
						rel="noopener noreferrer"
						sx={{ ...iconButton, color: url ? DESK.ink : DESK.fainter }}
					>
						<DeskIcon d={DESK_ICONS.download} size={17} />
					</Box>
				</Box>

				<Box sx={{ flex: 1, minHeight: 160, overflow: 'auto', bgcolor: '#E9EEEF', display: 'flex', p: '24px' }}>
					{!url ? (
						<Box sx={{ m: 'auto', color: DESK.muted, fontSize: 14 }}>This has not been uploaded.</Box>
					) : current.file_type === 'pdf' ? (
						<Box
							component="iframe"
							src={url}
							title={current.name}
							sx={{ width: '100%', height: '100%', minHeight: 160, border: 0, bgcolor: DESK.raised }}
						/>
					) : (
						<Box
							component="img"
							src={url}
							alt={current.name}
							sx={{
								m: 'auto',
								maxWidth: '100%',
								maxHeight: '100%',
								boxShadow: '0 8px 24px #12373E26',
								transform: `scale(${zoom}) rotate(${turn}deg)`,
								transition: 'transform 0.15s ease',
							}}
						/>
					)}
				</Box>

				<Box
					sx={{
						borderTop: '1px solid #E3EAEB',
						p: '12px 16px',
						display: 'flex',
						flexDirection: 'column',
						gap: '10px',
					}}
				>
					{asking && (
						<Box
							sx={{
								bgcolor: '#FDF8EE',
								border: `1px solid ${DESK.warningLine}`,
								borderRadius: '12px',
								p: '12px',
								display: 'flex',
								flexDirection: 'column',
								gap: '8px',
							}}
						>
							<Box component="b" sx={{ fontSize: 13 }}>
								Why should they re-upload?
							</Box>
							<Box
								role="radiogroup"
								aria-label="Reason"
								sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}
							>
								{RE_UPLOAD_REASONS.map((option) => (
									<Box
										key={option}
										component="button"
										type="button"
										role="radio"
										aria-checked={reason === option}
										onClick={() => setReason(option)}
										sx={{
											...BUTTON,
											height: 32,
											px: '10px',
											borderRadius: '8px',
											fontSize: 13,
											fontWeight: 600,
											borderColor: reason === option ? DESK.warning : '#E3D3AE',
											bgcolor: reason === option ? DESK.warningSoft : DESK.raised,
										}}
									>
										{option}
									</Box>
								))}
							</Box>
							<Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
								<Box
									component="button"
									type="button"
									onClick={() => setAsking(false)}
									sx={{
										...BUTTON,
										border: 0,
										bgcolor: 'transparent',
										height: 36,
										px: '12px',
										fontSize: 13,
										fontWeight: 700,
									}}
								>
									Cancel
								</Box>
								<Box
									component="button"
									type="button"
									disabled={!reason || busy}
									onClick={() => {
										setAsking(false)
										onDecide(current, 'requires_reupload', [reason])
										setReason('')
									}}
									sx={{
										...BUTTON,
										border: 0,
										height: 36,
										px: '14px',
										fontSize: 13,
										fontWeight: 700,
										bgcolor: DESK.warning,
										color: DESK.raised,
										'&:disabled': { opacity: 0.5 },
									}}
								>
									Ask re-upload
								</Box>
							</Box>
						</Box>
					)}

					{facts.length > 0 && (
						<Box
							sx={{
								display: 'flex',
								flexWrap: 'wrap',
								alignItems: 'center',
								gap: '6px',
								bgcolor: '#F5F8F8',
								borderRadius: '10px',
								p: '8px 10px',
							}}
						>
							<Box component="span" sx={{ fontSize: 12, fontWeight: 700, color: DESK.muted }}>
								Should match:
							</Box>
							{facts.map(([label, value]) => (
								<Box
									key={label}
									component="span"
									sx={{
										display: 'inline-flex',
										gap: '4px',
										alignItems: 'center',
										height: 26,
										px: '8px',
										borderRadius: '8px',
										bgcolor: DESK.raised,
										border: '1px solid #E3EAEB',
										fontSize: 12,
									}}
								>
									<Box component="span" sx={{ color: DESK.muted }}>
										{label}
									</Box>
									<b>{value}</b>
								</Box>
							))}
						</Box>
					)}

					<Box>
						<Box sx={{ fontSize: 14, fontWeight: 700 }}>{current.name}</Box>
						<Box
							sx={{
								fontSize: 12,
								fontWeight: 600,
								color: current.document_type === PHOTO ? DESK.muted : documentState(current).fg,
							}}
						>
							{statusLine}
						</Box>
					</Box>

					{decidable &&
						(current.status === 'pending' ? (
							<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
								<Box
									component="button"
									type="button"
									disabled={busy}
									onClick={() => onDecide(current, 'rejected', ['Not a valid document'])}
									sx={{
										...BUTTON,
										height: 37,
										fontSize: 13,
										fontWeight: 800,
										color: DESK.danger,
										borderColor: DESK.dangerLine,
									}}
								>
									Reject
								</Box>
								<Box
									component="button"
									type="button"
									disabled={busy}
									aria-expanded={asking}
									onClick={() => setAsking(true)}
									sx={{
										...BUTTON,
										height: 37,
										fontSize: 13,
										fontWeight: 800,
										color: DESK.warning,
										borderColor: DESK.warningLine,
									}}
								>
									Ask re-upload
								</Box>
								<Box
									component="button"
									type="button"
									disabled={busy}
									onClick={() => onDecide(current, 'verified')}
									sx={{
										...BUTTON,
										height: 37,
										fontSize: 13,
										fontWeight: 800,
										bgcolor: DESK.primary,
										borderColor: DESK.primary,
										color: DESK.raised,
									}}
								>
									Verify
								</Box>
							</Box>
						) : (
							<Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
								<Box
									component="span"
									sx={{
										height: 32,
										display: 'inline-flex',
										alignItems: 'center',
										px: '12px',
										borderRadius: '8px',
										fontSize: 13,
										fontWeight: 800,
										bgcolor: documentState(current).bg,
										color: documentState(current).fg,
									}}
								>
									{documentState(current).label}
								</Box>
								<Box
									component="button"
									type="button"
									disabled={busy}
									onClick={() => onDecide(current, 'pending')}
									sx={{
										...BUTTON,
										border: 0,
										bgcolor: 'transparent',
										height: 36,
										px: '10px',
										fontSize: 13,
										fontWeight: 700,
										color: DESK.primary,
									}}
								>
									Undo
								</Box>
							</Box>
						))}
				</Box>
			</Box>
		</>
	)
}

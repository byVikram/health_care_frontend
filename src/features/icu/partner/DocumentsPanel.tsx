// "Registration & documents": the hospital registration and the ICU licence our team checks before families see the hospital.
import { Box } from '@mui/material'
import { useRef, useState } from 'react'
import { toast } from 'react-toastify'
import DeskButton from '../../../components/common/Button/DeskButton'
import {
	icuErrorMessage,
	uploadIcuDocument,
	type IcuDocument,
	type IcuDocumentType,
} from '../../../services/icuService'
import { DESK, DESK_TONES } from '../../../styles/deskTokens'
import { Pill } from '../IcuParts'
import { useIcuHospital } from './useIcuHospital'

const MAX_BYTES = 5 * 1024 * 1024
const ACCEPT = 'application/pdf,image/jpeg,image/png'

const stateOf = (document: IcuDocument) => {
	if (!document.uploaded) return { label: 'Not uploaded', ...DESK_TONES.quiet }
	if (document.status === 'approved') return { label: 'Verified', ...DESK_TONES.ok }
	if (document.status === 'rejected') return { label: 'Rejected', ...DESK_TONES.bad }
	if (document.status === 'reupload') return { label: 'Upload again', ...DESK_TONES.wait }
	return { label: 'Being checked', ...DESK_TONES.move }
}

export default function DocumentsPanel() {
	const { hospital, setHospital } = useIcuHospital()
	const [busy, setBusy] = useState<IcuDocumentType | null>(null)
	const inputRef = useRef<HTMLInputElement>(null)
	const picking = useRef<IcuDocumentType>('hospital_registration')

	const pick = (type: IcuDocumentType) => {
		picking.current = type
		inputRef.current?.click()
	}

	const upload = async (file: File) => {
		if (file.size > MAX_BYTES) {
			toast.error('The file must be 5 MB or smaller.')
			return
		}
		const type = picking.current
		setBusy(type)
		try {
			setHospital(await uploadIcuDocument(type, file))
			toast.success('Document uploaded')
		} catch (e) {
			toast.error(icuErrorMessage(e, 'The document was not uploaded. Please try again.'))
		} finally {
			setBusy(null)
		}
	}

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
			<input
				ref={inputRef}
				type="file"
				hidden
				accept={ACCEPT}
				onChange={(e) => {
					const file = e.target.files?.[0]
					if (file) upload(file)
					e.target.value = ''
				}}
			/>
			{hospital.documents.map((document) => {
				const state = stateOf(document)
				return (
					<Box
						key={document.type}
						sx={{
							display: 'flex',
							flexWrap: 'wrap',
							alignItems: 'center',
							gap: '12px',
							p: '16px',
							border: `1px solid ${DESK.line}`,
							borderRadius: '12px',
						}}
					>
						<Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
							<Box sx={{ fontWeight: 800 }}>{document.name}</Box>
							<Box sx={{ fontSize: 13, color: DESK.muted, wordBreak: 'break-word' }}>
								{document.file_name ?? 'PDF, JPG or PNG, up to 5 MB'}
							</Box>
						</Box>
						<Pill bg={state.bg} fg={state.fg}>
							{state.label}
						</Pill>
						{document.url && (
							<DeskButton label="View" size="sm" fullWidth={false} href={document.url} external />
						)}
						<DeskButton
							label={document.uploaded ? 'Replace' : 'Upload'}
							size="sm"
							fullWidth={false}
							loading={busy === document.type}
							disabled={busy !== null}
							onClick={() => pick(document.type)}
						/>
					</Box>
				)
			})}
		</Box>
	)
}

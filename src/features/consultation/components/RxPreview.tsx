// src/features/consultation/components/RxPreview.tsx
//
// "Preview · check before sending": the prescription card as the patient will receive it, shown before Sign & send. Display only.
// It is the SAME card the backend draws as the stored image (app/utils/prescription_image.py) and the mobile app's Preview: clinic bar,
// doctor and the Rx mark, patient strip, MEDICINES, TESTS ADVISED, CLINICAL NOTES, FOLLOW-UP with the "Digitally signed", footer. A section
// with nothing in it is left out, as on the saved page. Keep them in step when the layout changes; the colours, footer text and validity
// come from the backend settings (see config/prescription.ts). The web has no handwriting pad: the notes are typed or dictated.
import { Box, Typography } from '@mui/material'
import { PRESCRIPTION_COLORS as C, prescriptionFooter, type PrescriptionLook } from '../../../config/prescription'
import {
	composeRxNotes,
	dosePattern,
	durationText,
	splitClinic,
	splitMedicineName,
	type RxMedicine,
	type RxReferral,
	type RxTest,
} from '../consultationRx'

interface Props {
	clinicName: string
	doctorName: string
	qualifications?: string | null
	designation?: string | null
	/** "Vikram K. · 34 yrs, M" */
	patientLine: string
	dateLabel: string
	meds: RxMedicine[]
	tests: RxTest[]
	referral: RxReferral | null
	/** The typed notes. */
	notes: string
	/** "After 1 month · Sat 25 Oct", or "No follow-up". */
	followUp: string
	look: PrescriptionLook
}

const doctorTitle = (name: string) => (/^dr\.?\s/i.test(name.trim()) ? name.trim() : `Dr. ${name.trim()}`)

const rule = { borderTop: `1px solid ${C.border}` } as const
const dashed = { borderTop: `1px dashed ${C.border}` } as const

export default function RxPreview({
	clinicName,
	doctorName,
	qualifications,
	designation,
	patientLine,
	dateLabel,
	meds,
	tests,
	referral,
	notes,
	followUp,
	look,
}: Props) {
	const { clinic, area } = splitClinic(clinicName)
	// The notes as the server gets them: what was typed, then the referral line.
	const notesText = composeRxNotes({ notes, referral })
	const hasMeds = meds.length > 0
	const hasTests = tests.length > 0
	const footer = prescriptionFooter(look)
	const label = {
		fontSize: '10px',
		lineHeight: '13px',
		fontWeight: 800,
		letterSpacing: '0.8px',
		color: look.accentColor,
	} as const

	return (
		<Box>
			<Box sx={{ px: 1.5, py: 1.25, mb: 1.5, borderRadius: '12px', bgcolor: '#E3EFEF' }}>
				<Typography sx={{ fontSize: '13px', fontWeight: 700, color: C.ink }}>
					Preview · check before sending
				</Typography>
			</Box>

			<Box sx={{ borderRadius: '6px', bgcolor: C.paper, overflow: 'hidden', boxShadow: '0 6px 10px #12373E1F' }}>
				<Box
					sx={{
						px: 2,
						py: 1.5,
						bgcolor: look.headerColor,
						display: 'flex',
						justifyContent: 'space-between',
						gap: 1.5,
					}}
				>
					<Typography
						sx={{ fontSize: '13px', fontWeight: 800, letterSpacing: '0.5px', color: '#FFFFFF' }}
						noWrap
					>
						{(clinic || 'KarolaHealth').toUpperCase()}
					</Typography>
					{!!area && (
						<Typography sx={{ fontSize: '11px', color: C.location }} noWrap>
							{area}
						</Typography>
					)}
				</Box>

				<Box sx={{ px: 2, py: 1.75, display: 'flex', justifyContent: 'space-between', gap: 1 }}>
					<Box sx={{ minWidth: 0 }}>
						<Typography sx={{ fontSize: '15px', fontWeight: 800, color: C.ink }}>
							{doctorTitle(doctorName)}
						</Typography>
						{!!qualifications && (
							<Typography sx={{ fontSize: '11px', color: C.muted }}>{qualifications}</Typography>
						)}
						{!!designation && (
							<Typography sx={{ fontSize: '11px', color: C.muted }}>{designation}</Typography>
						)}
					</Box>
					<Typography
						aria-hidden
						sx={{ fontSize: '30px', lineHeight: '34px', fontWeight: 800, color: look.accentColor }}
					>
						R<span style={{ fontSize: 17 }}>x</span>
					</Typography>
				</Box>

				<Box
					sx={{
						px: 2,
						py: 1.25,
						display: 'flex',
						gap: 1.5,
						bgcolor: C.panel,
						...rule,
						borderBottom: `1px solid ${C.border}`,
					}}
				>
					<Box sx={{ flex: 1.4, minWidth: 0 }}>
						<Typography sx={label}>PATIENT</Typography>
						<Typography sx={{ fontSize: '12px', fontWeight: 800, color: C.ink }}>
							{patientLine || '-'}
						</Typography>
					</Box>
					<Box sx={{ flex: 1, minWidth: 0 }}>
						<Typography sx={label}>DATE</Typography>
						<Typography sx={{ fontSize: '12px', fontWeight: 800, color: C.ink }}>{dateLabel}</Typography>
					</Box>
				</Box>

				{hasMeds && (
					<Box sx={{ pt: 1.25, px: 2, pb: 0.5 }}>
						<Typography sx={label}>MEDICINES</Typography>
						{meds.map((m, i) => {
							const { brand, strength } = splitMedicineName(m.name)
							return (
								<Box key={m.id} sx={{ display: 'flex', gap: 0.5, py: 1.1, ...(i > 0 ? dashed : {}) }}>
									<Typography sx={{ width: 20, fontSize: '13px', fontWeight: 800, color: C.muted }}>
										{i + 1}.
									</Typography>
									<Box sx={{ flex: 1, minWidth: 0 }}>
										<Typography sx={{ fontSize: '13px', fontWeight: 800, color: C.ink }}>
											{brand}
											{!!strength && (
												<span style={{ fontWeight: 400, color: C.muted }}> {strength}</span>
											)}
										</Typography>
										<Typography sx={{ fontSize: '11px', color: C.muted }}>{m.food}</Typography>
									</Box>
									<Box sx={{ textAlign: 'right' }}>
										<Typography sx={{ fontSize: '13px', fontWeight: 800, color: C.ink }}>
											{dosePattern(m.doses)}
										</Typography>
										<Typography sx={{ fontSize: '11px', color: C.muted }}>
											{durationText(m.duration)}
										</Typography>
									</Box>
								</Box>
							)
						})}
					</Box>
				)}

				{hasTests && (
					<Box sx={{ px: 2, py: 1.25, ...(hasMeds ? rule : {}) }}>
						<Typography sx={label}>TESTS ADVISED</Typography>
						{tests.map((t, i) => (
							<Box key={t.key} sx={{ display: 'flex', gap: 0.5, py: 0.9, ...(i > 0 ? dashed : {}) }}>
								<Typography sx={{ width: 20, fontSize: '13px', fontWeight: 800, color: C.muted }}>
									{i + 1}.
								</Typography>
								<Typography sx={{ flex: 1, fontSize: '13px', fontWeight: 800, color: C.ink }}>
									{t.name.trim()}
								</Typography>
							</Box>
						))}
					</Box>
				)}

				{!!notesText && (
					<Box sx={{ px: 2, py: 1.25, ...(hasMeds || hasTests ? rule : {}) }}>
						<Typography sx={label}>CLINICAL NOTES</Typography>
						<Typography sx={{ fontSize: '12px', lineHeight: '17px', color: C.ink, whiteSpace: 'pre-wrap' }}>
							{notesText}
						</Typography>
					</Box>
				)}

				<Box
					sx={{
						px: 2,
						py: 1.25,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: 1.5,
						...rule,
					}}
				>
					<Box sx={{ minWidth: 0 }}>
						<Typography sx={label}>FOLLOW-UP</Typography>
						<Typography sx={{ fontSize: '12px', fontWeight: 800, color: C.ink }}>{followUp}</Typography>
					</Box>
					<Typography sx={{ fontSize: '12px', fontWeight: 800, color: look.accentColor }}>
						Digitally signed
					</Typography>
				</Box>

				{!!footer && (
					<Box sx={{ px: 2, py: 1, textAlign: 'center', bgcolor: C.panel, ...rule }}>
						<Typography sx={{ fontSize: '10px', color: C.muted }}>{footer}</Typography>
					</Box>
				)}
			</Box>
		</Box>
	)
}

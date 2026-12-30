// src/features/admin/verification/ApplicantTabs.tsx
//
// The applicant page's other tabs: what they told us (Profile details), the council register check (Registration check)
// and everything done on the application (Verification history).
import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import { toast } from 'react-toastify'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { BUTTON, CAPS, CARD } from './consoleStyles'
import { ageOf, agoText, dateText, historyText, historyTone } from './verificationFormat'
import type { Application } from './verificationService'

type Field = [label: string, value: string | null | undefined, sub?: string | null]

function Fields({ fields }: { fields: Field[] }) {
	return (
		<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: '14px 20px' }}>
			{fields.map(([label, value, sub], i) => (
				<Box key={`${label}-${i}`} sx={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
					<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
						{label}
					</Box>
					<Box component="span" sx={{ fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}>
						{value || '—'}
					</Box>
					{sub && (
						<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
							{sub}
						</Box>
					)}
				</Box>
			))}
		</Box>
	)
}

function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<Box component="section" sx={{ ...CARD, p: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
			<Box component="h2" sx={{ m: 0, ...CAPS }}>
				{title}
			</Box>
			{children}
		</Box>
	)
}

const none = (text: string) => <Box sx={{ fontSize: 14, color: DESK.muted }}>{text}</Box>

export function ProfileTab({ application: a }: { application: Application }) {
	const born = a.date_of_birth ? `${dateText(a.date_of_birth)} · ${ageOf(a.date_of_birth)} yrs` : null
	const qualifications: Field[] = a.qualifications.map((q) => [
		q.qualification ?? 'Qualification',
		q.institution,
		[q.specialization, q.year_of_passing ? `Passed ${q.year_of_passing}` : null].filter(Boolean).join(' · '),
	])
	if (a.speciality) qualifications.push(['Speciality', a.speciality])
	if (a.experience_years !== null) qualifications.push(['Experience', `${a.experience_years} years`])

	if (a.type === 'icu') {
		const hospital = a.work.hospital
		const located = hospital?.latitude != null && hospital.longitude != null
		return (
			<Section title="HOSPITAL">
				<Fields
					fields={[
						['Hospital name', a.name],
						['Hospital type', a.speciality],
						['Address', hospital?.address],
						['City', a.city],
						['Registration number', hospital?.registration_number],
						['Registration expires', hospital?.registration_expires_on],
						['ICU helpdesk', hospital?.helpdesk_number],
						['Alternate number', hospital?.alternate_number],
						['Map location', located ? `${hospital.latitude}, ${hospital.longitude}` : null],
						['Account mobile', a.contact_number],
						['Email', a.email],
					]}
				/>
			</Section>
		)
	}

	return (
		<Box
			sx={{
				display: 'grid',
				gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
				gap: '16px',
				alignItems: 'stretch',
			}}
		>
			<Section title="PERSONAL">
				<Fields
					fields={[
						['Full name', a.name],
						['Gender', a.gender],
						['Date of birth', born],
						['Mobile', a.contact_number],
						['Email', a.email],
						['Languages', a.languages.join(', ')],
						...(a.about ? ([['About', a.about]] as Field[]) : []),
					]}
				/>
			</Section>
			<Section title="QUALIFICATIONS">
				{qualifications.length ? <Fields fields={qualifications} /> : none('None added.')}
			</Section>
			<Section title="REGISTRATION">
				<Fields fields={[['Registration no.', a.registration_number]]} />
			</Section>
			{a.type === 'doctor' ? (
				<Section title="PRACTICE LOCATIONS">
					{a.practice.length === 0 && none('None added.')}
					{a.practice.map((place, i) => (
						<Box key={i}>
							<Box sx={{ fontSize: 12, color: DESK.muted }}>
								{[place.name, place.address].filter(Boolean).join(', ')}
							</Box>
							<Box sx={{ fontSize: 14, fontWeight: 700 }}>
								{[
									place.fee ? `In-clinic ₹${place.fee}` : null,
									place.video_fee ? `Video ₹${place.video_fee}` : null,
								]
									.filter(Boolean)
									.join(' · ') || '—'}
							</Box>
						</Box>
					))}
				</Section>
			) : (
				<Section title="WORK DETAILS">
					<Fields
						fields={[
							['City', a.city],
							['Travels up to', a.work.radius_km ? `${a.work.radius_km} km` : null],
							['Services', a.work.capabilities?.join(', ')],
						]}
					/>
				</Section>
			)}
		</Box>
	)
}

interface RegistrationTabProps {
	application: Application
	editable: boolean
	busy: boolean
	onMatch: (matched: boolean) => void
}

const panel = { ...CARD, p: '20px', display: 'flex', flexDirection: 'column', gap: '16px', alignSelf: 'start' } as const

export function RegistrationTab({ application: a, editable, busy, onMatch }: RegistrationTabProps) {
	const { register } = a
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(register.number ?? '')
			toast.success('Registration number copied')
		} catch {
			toast.error('Could not copy it')
		}
	}

	return (
		<Box component="section" sx={panel}>
			<Box>
				<Box component="h2" sx={{ m: 0, fontSize: 18, fontWeight: 800 }}>
					Match with the council register
				</Box>
				<Box sx={{ fontSize: 14, color: DESK.muted }}>
					Search the council’s public register and confirm these details are an exact match.
				</Box>
			</Box>
			{!register.number ? (
				none('No registration number was given.')
			) : (
				<>
					<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: '12px' }}>
						{[
							['Name on application', a.name],
							['Registration no.', register.number],
						].map(([label, value]) => (
							<Box key={label} sx={{ bgcolor: '#F5F8F8', borderRadius: '12px', p: '12px 14px' }}>
								<Box sx={{ fontSize: 12, color: DESK.muted }}>{label}</Box>
								<Box sx={{ fontSize: 15, fontWeight: 700, overflowWrap: 'anywhere' }}>{value}</Box>
							</Box>
						))}
					</Box>
					<Box>
						<Box
							component="button"
							type="button"
							onClick={() => void copy()}
							sx={{ ...BUTTON, height: 40, px: '16px', fontSize: 14, fontWeight: 700 }}
						>
							Copy registration no.
						</Box>
					</Box>
					<Box
						component="button"
						type="button"
						role="checkbox"
						aria-checked={register.matched}
						disabled={busy || !editable}
						onClick={() => onMatch(!register.matched)}
						sx={{
							...BUTTON,
							justifyContent: 'flex-start',
							textAlign: 'left',
							whiteSpace: 'normal',
							borderRadius: '12px',
							borderColor: register.matched ? DESK.primary : DESK.faint,
							p: '14px',
							gap: '10px',
						}}
					>
						<Box
							sx={{
								width: 22,
								height: 22,
								flexShrink: 0,
								borderRadius: '6px',
								border: `1px solid ${register.matched ? DESK.primary : DESK.faint}`,
								bgcolor: register.matched ? DESK.primary : DESK.raised,
								color: DESK.raised,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
							}}
						>
							{register.matched && <DeskIcon d={DESK_ICONS.check} size={13} strokeWidth={3} />}
						</Box>
						<Box>
							<Box sx={{ fontSize: 14, fontWeight: 700 }}>
								Name and registration no. match the register
							</Box>
							<Box sx={{ fontSize: 13, color: DESK.muted }}>
								{register.matched && register.matched_at
									? `Matched by ${register.matched_by} on ${dateText(register.matched_at)}.`
									: 'This is saved in the verification history with your name.'}
							</Box>
						</Box>
					</Box>
				</>
			)}
		</Box>
	)
}

export function HistoryTab({ application }: { application: Application }) {
	return (
		<Box component="section" sx={{ ...panel, gap: '14px' }}>
			<Box
				sx={{
					display: 'flex',
					flexWrap: 'wrap',
					justifyContent: 'space-between',
					alignItems: 'center',
					gap: '8px',
				}}
			>
				<Box component="h2" sx={{ m: 0, fontSize: 18, fontWeight: 800 }}>
					Verification history
				</Box>
				<Box sx={{ fontSize: 13, color: DESK.muted }}>Everything done on this application, newest first</Box>
			</Box>
			<Box>
				{application.history.map((entry, i) => {
					// for these two the note is part of the sentence above
					const note = ['assigned', 'documents_uploaded'].includes(entry.action) ? null : entry.note
					const detail = [entry.issue_tags.join(', '), note].filter(Boolean).join(' · ')
					const last = i === application.history.length - 1
					return (
						<Box key={entry.id} sx={{ display: 'flex', gap: '14px' }}>
							<Box
								sx={{
									width: 12,
									display: 'flex',
									flexDirection: 'column',
									alignItems: 'center',
									pt: '3px',
								}}
							>
								<Box
									sx={{
										width: 12,
										height: 12,
										flexShrink: 0,
										borderRadius: '999px',
										bgcolor: historyTone(entry.action),
									}}
								/>
								{!last && <Box sx={{ width: 2, flex: 1, bgcolor: '#E3EAEB', my: '4px' }} />}
							</Box>
							<Box sx={{ flex: 1, pb: last ? 0 : '18px' }}>
								<Box sx={{ fontSize: 14 }}>
									<b>{entry.by}</b> {historyText(entry, application.documents)}
								</Box>
								{detail && <Box sx={{ fontSize: 13 }}>{detail}</Box>}
								<Box sx={{ fontSize: 12, color: DESK.muted }}>{agoText(entry.hours_ago)}</Box>
							</Box>
						</Box>
					)
				})}
			</Box>
		</Box>
	)
}

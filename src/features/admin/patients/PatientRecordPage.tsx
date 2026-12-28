// src/features/admin/patients/PatientRecordPage.tsx
import { useLocation, useParams, useSearchParams } from 'react-router-dom'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import { ROUTES } from '../../../constants/routes'
import { monthYear } from '../shared/people/peopleFormat'
import RecordShell from '../shared/people/RecordShell'
import RecordStates from '../shared/people/RecordStates'
import SupportNotes from '../shared/people/SupportNotes'
import { useRecord } from '../shared/people/useRecord'
import PatientActivity from './components/PatientActivity'
import PatientBookings from './components/PatientBookings'
import PatientProfile from './components/PatientProfile'
import { getPatientRecord } from './patientsService'

const TABS = [
	{ value: 'appointments', label: 'Appointments' },
	{ value: 'profile', label: 'Profile & family' },
	{ value: 'notes', label: 'Support notes' },
	{ value: 'activity', label: 'Account activity' },
] as const

type Tab = (typeof TABS)[number]['value']

export default function PatientRecordPage() {
	const { id = '' } = useParams()
	const [params] = useSearchParams()
	const location = useLocation()
	const { record, error, reload } = useRecord(getPatientRecord, id)
	const tab: Tab = TABS.find((t) => t.value === params.get('view'))?.value ?? 'appointments'
	const backTo = `${ROUTES.ADMIN.PATIENTS}${(location.state as { list?: string } | null)?.list ?? ''}`

	if (!record) return <RecordStates error={error} backTo={backTo} />

	const { account } = record
	const since = monthYear(record.joined)

	return (
		<RecordShell
			backTo={backTo}
			name={record.name}
			avatar={record.avatar}
			chips={
				<>
					<StatusPill size="md" tone="quiet" label="Patient" />
					{account.phone && <StatusPill size="md" tone="ok" label="Phone verified" />}
					{account.suspended && <StatusPill size="md" tone="bad" label="Suspended" />}
				</>
			}
			facts={[account.phone, account.email, record.city, since && `Member since ${since}`]}
			tabs={[...TABS]}
			tab={tab}
		>
			{tab === 'appointments' && <PatientBookings patientId={record.id} name={record.name} />}
			{tab === 'profile' && <PatientProfile record={record} onChanged={() => void reload()} />}
			{tab === 'notes' && <SupportNotes userId={account.user_id} />}
			{tab === 'activity' && <PatientActivity patientId={record.id} />}
		</RecordShell>
	)
}

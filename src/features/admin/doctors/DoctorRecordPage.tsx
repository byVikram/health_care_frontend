// src/features/admin/doctors/DoctorRecordPage.tsx
import { useLocation, useParams, useSearchParams } from 'react-router-dom'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import { ROUTES } from '../../../constants/routes'
import AccountActions from '../shared/people/AccountActions'
import { monthYear, percentText, reviewsText } from '../shared/people/peopleFormat'
import { DetailsGrid, DocumentsCard, SectionCard, TwoColumns } from '../shared/people/RecordParts'
import RecordShell from '../shared/people/RecordShell'
import RecordStates from '../shared/people/RecordStates'
import SupportNotes from '../shared/people/SupportNotes'
import { useRecord } from '../shared/people/useRecord'
import DoctorAppointments from './components/DoctorAppointments'
import DoctorPerformance from './components/DoctorPerformance'
import DoctorReviews from './components/DoctorReviews'
import { getDoctorRecord } from './doctorsService'

const TABS = [
	{ value: 'overview', label: 'Overview' },
	{ value: 'appointments', label: 'Appointments' },
	{ value: 'performance', label: 'Performance' },
	{ value: 'reviews', label: 'Reviews' },
	{ value: 'notes', label: 'Support notes' },
] as const

type Tab = (typeof TABS)[number]['value']

export default function DoctorRecordPage() {
	const { id = '' } = useParams()
	const [params] = useSearchParams()
	const location = useLocation()
	const { record, error, reload } = useRecord(getDoctorRecord, id)
	const tab: Tab = TABS.find((t) => t.value === params.get('view'))?.value ?? 'overview'
	const backTo = `${ROUTES.ADMIN.DOCTORS}${(location.state as { list?: string } | null)?.list ?? ''}`

	if (!record) return <RecordStates error={error} backTo={backTo} />

	const { account } = record
	const verified = monthYear(record.verified_on)

	return (
		<RecordShell
			backTo={backTo}
			name={record.name}
			avatar={record.avatar}
			chips={
				<>
					<StatusPill size="md" tone="quiet" label="Doctor" />
					{account.phone && <StatusPill size="md" tone="ok" label="Phone verified" />}
					{account.suspended && <StatusPill size="md" tone="bad" label="Suspended" />}
				</>
			}
			facts={[account.phone, account.email, record.area, verified && `Verified ${verified}`]}
			tabs={[...TABS]}
			tab={tab}
		>
			{tab === 'overview' && (
				<TwoColumns
					side={
						<AccountActions
							kind="doctor"
							name={record.name}
							account={account}
							upcoming={record.upcoming}
							onChanged={() => void reload()}
						/>
					}
				>
					<SectionCard title="Details">
						<DetailsGrid
							items={[
								{
									label: 'Speciality',
									value: [
										record.speciality,
										record.experience_years && `${record.experience_years} yrs`,
									]
										.filter(Boolean)
										.join(' · '),
								},
								{ label: 'Area', value: record.area },
								{ label: 'Phone', value: account.phone },
								{ label: 'Joined', value: monthYear(record.joined) },
								{
									label: 'Rating',
									value:
										record.rating === null
											? 'No reviews'
											: `${record.rating} ★ · ${reviewsText(record.reviews)}`,
								},
								{ label: 'Visits (30 d)', value: String(record.visits) },
								{ label: 'Cancellation rate', value: percentText(record.cancellation_rate) },
								{ label: 'Upcoming consults', value: String(record.upcoming) },
							]}
						/>
					</SectionCard>
					<DocumentsCard documents={record.documents} />
				</TwoColumns>
			)}
			{tab === 'appointments' && <DoctorAppointments doctorId={record.id} />}
			{tab === 'performance' && <DoctorPerformance doctorId={record.id} />}
			{tab === 'reviews' && <DoctorReviews doctorId={record.id} />}
			{tab === 'notes' && <SupportNotes userId={account.user_id} />}
		</RecordShell>
	)
}

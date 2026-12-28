// src/features/admin/providers/ProviderRecordPage.tsx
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
import ProviderPerformance from './components/ProviderPerformance'
import ProviderVisits from './components/ProviderVisits'
import { getProviderRecord } from './providersService'

const TABS = [
	{ value: 'overview', label: 'Overview' },
	{ value: 'appointments', label: 'Appointments' },
	{ value: 'performance', label: 'Performance' },
	{ value: 'notes', label: 'Support notes' },
] as const

type Tab = (typeof TABS)[number]['value']

export default function ProviderRecordPage() {
	const { id = '' } = useParams()
	const [params] = useSearchParams()
	const location = useLocation()
	const { record, error, reload } = useRecord(getProviderRecord, id)
	const tab: Tab = TABS.find((t) => t.value === params.get('view'))?.value ?? 'overview'
	const backTo = `${ROUTES.ADMIN.PROVIDERS}${(location.state as { list?: string } | null)?.list ?? ''}`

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
					<StatusPill size="md" tone="quiet" label={record.speciality || 'Provider'} />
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
							kind="provider"
							name={record.name}
							account={account}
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
								{ label: 'Qualifications', value: record.qualifications },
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
								{ label: 'Upcoming visits', value: String(record.upcoming) },
							]}
						/>
					</SectionCard>
					<DocumentsCard documents={record.documents} />
				</TwoColumns>
			)}
			{tab === 'appointments' && <ProviderVisits providerId={record.id} />}
			{tab === 'performance' && <ProviderPerformance providerId={record.id} />}
			{tab === 'notes' && <SupportNotes userId={account.user_id} />}
		</RecordShell>
	)
}

// src/features/medical-records/MedicalRecordsPage.tsx
//
// The patient's "Medical records" (route ROUTES.MEDICAL_RECORDS), from the desktop design: prescriptions, lab reports and the patient's own
// uploads, for them and their family. A "Records of" person menu and Upload record on top; below, the list (a search box, the All /
// Prescriptions / Lab reports / My uploads tabs with counts, grouped by month) and the chosen record's panel with a real preview of its
// file. It reads the same backend as the mobile app (GET / POST / DELETE /api/patients/records); see useMedicalRecords. A doctor who lands
// here is sent to the Schedule page.
import { Box } from '@mui/material'
import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import DeskButton from '../../components/common/Button/DeskButton'
import DeskIcon from '../../components/common/Icon/DeskIcon'
import PersonFilter from '../../components/common/PersonFilter/PersonFilter'
import SearchField from '../../components/common/SearchField/SearchField'
import SectionLabel from '../../components/common/SectionLabel/SectionLabel'
import AppSkeleton from '../../components/common/Skeleton/AppSkeleton'
import SegmentTabs from '../../components/common/Tabs/SegmentTabs'
import { USER_ROLES } from '../../constants/constants'
import { ROUTES } from '../../constants/routes'
import { useAuth } from '../../hooks/useAuth'
import { useFamilyMembers } from '../../hooks/useFamilyMembers'
import { DESK, DESK_ICONS } from '../../styles/deskTokens'
import RecordDetailPanel from './RecordDetailPanel'
import RecordListItem from './RecordListItem'
import UploadRecordDialog from './UploadRecordDialog'
import { RECORD_TABS, filterRecords, groupByMonth, tabCounts } from './medicalRecordsView'
import type { MedicalRecord, RecordsTab, UploadDraft } from './medicalRecordsTypes'
import { useMedicalRecords } from './useMedicalRecords'

const plural = (n: number) => `${n} ${n === 1 ? 'record' : 'records'}`

const NONE: MedicalRecord[] = []

function PatientRecords() {
	const navigate = useNavigate()
	const { members, loading: loadingMembers, reload: reloadMembers } = useFamilyMembers()
	const { byMember, failed, loading, reload, add, remove } = useMedicalRecords(members)
	const [chosenId, setChosenId] = useState('')
	const [tab, setTab] = useState<RecordsTab>('all')
	const [query, setQuery] = useState('')
	const [selectedId, setSelectedId] = useState('')
	const [uploadKey, setUploadKey] = useState(0)
	const [uploading, setUploading] = useState(false)

	// Whose records are open: the person chosen, else the account holder (the first of the list).
	const person = members.find((member) => member.id === chosenId) ?? members[0]
	const records = person ? (byMember[person.id] ?? NONE) : NONE
	const personFailed = person ? !!failed[person.id] : false
	const hasList = !!person && byMember[person.id] !== undefined

	const counts = useMemo(() => tabCounts(records), [records])
	const shown = useMemo(() => filterRecords(records, tab, query), [records, tab, query])
	const groups = useMemo(() => groupByMonth(shown), [shown])
	// The chosen record, else the first one (the choice is kept while its record is still in the list).
	const selected = shown.find((record) => record.id === selectedId) ?? shown[0] ?? null

	const people = useMemo(
		() =>
			members.map((member) => {
				const n = byMember[member.id]?.length
				return {
					id: member.id,
					name: member.name,
					relationship: member.relationship,
					avatar: member.avatar,
					note:
						n === undefined
							? member.relationship
							: `${member.relationship} · ${n ? plural(n) : 'No records'}`,
				}
			}),
		[members, byMember]
	)
	const uploadPeople = useMemo(
		() =>
			members.map((member) => ({
				id: member.id,
				name: member.name,
				note: member.isSelf ? 'You' : member.relationship,
				avatar: member.avatar,
			})),
		[members]
	)

	const addPerson = () => navigate(`${ROUTES.PORTAL.PROFILE}?tab=family&new=1`)

	const save = async (draft: UploadDraft) => {
		const record = await add(draft)
		setUploading(false)
		// Show the new record: under My uploads, on the person it was saved to.
		setChosenId(draft.memberId)
		setTab('up')
		setQuery('')
		setSelectedId(record.id)
		toast.success('Record saved to My uploads')
	}

	const summary = person
		? `${plural(records.length)} · ${person.name}${person.isSelf ? '' : ` (${person.relationship})`}`
		: ''
	const firstName = person ? person.name.split(/\s+/)[0] : ''
	const q = query.trim()
	const emptyTitle = q ? 'No matches' : 'No records here yet'
	const emptyText = q
		? `Nothing matches “${q}”.`
		: `Prescriptions from visits show up here automatically. You can also upload ${
				person && !person.isSelf ? `${firstName}’s` : 'your'
			} old records.`

	const card = {
		borderRadius: '16px',
		border: `1px solid ${DESK.cardLine}`,
		bgcolor: DESK.raised,
	} as const

	return (
		<Box sx={{ bgcolor: DESK.page, minHeight: 'calc(100vh - 64px)', color: DESK.ink }}>
			<Box
				sx={{
					maxWidth: 1200,
					mx: 'auto',
					px: { xs: '16px', md: '24px', xl: 0 },
					pt: '22px',
					// below lg the panel is the last thing on the page: leave room so the floating Care AI button never covers its buttons
					pb: { xs: '96px', lg: '28px' },
					display: 'flex',
					flexDirection: 'column',
					gap: '16px',
				}}
			>
				<Box
					component="nav"
					aria-label="Breadcrumb"
					sx={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: 13, color: DESK.muted }}
				>
					<Box component={Link} to={ROUTES.ROOT} sx={{ color: DESK.muted, textDecoration: 'none' }}>
						Home
					</Box>
					<DeskIcon d={DESK_ICONS.chevronRight} size={14} />
					<Box component="b" sx={{ color: DESK.ink }}>
						Medical records
					</Box>
				</Box>

				<Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '12px', flexWrap: 'wrap' }}>
					<Box sx={{ flexGrow: 1 }}>
						<Box
							component="h1"
							sx={{ m: 0, fontSize: 26, lineHeight: '32px', fontWeight: 800, letterSpacing: '-0.01em' }}
						>
							Medical records
						</Box>
						<Box component="p" sx={{ m: '4px 0 0', fontSize: 14, color: DESK.muted }}>
							{summary}
						</Box>
					</Box>
					{person ? (
						<PersonFilter
							people={people}
							value={person.id}
							onChange={(next) => {
								setChosenId(next)
								setSelectedId('')
							}}
							label="Records of"
							ariaLabel="Show records of"
							everyone={false}
							onAdd={addPerson}
						/>
					) : null}
					<Box sx={{ flexShrink: 0 }}>
						<DeskButton
							label="Upload record"
							icon={DESK_ICONS.upload}
							kind="primary"
							fullWidth={false}
							disabled={!person}
							onClick={() => {
								setUploadKey((n) => n + 1)
								setUploading(true)
							}}
						/>
					</Box>
				</Box>

				<Box
					sx={{
						display: 'flex',
						flexDirection: { xs: 'column', lg: 'row' },
						gap: '20px',
						alignItems: 'stretch',
						height: { lg: 'calc(100vh - 290px)' },
						minHeight: { lg: 520 },
					}}
				>
					<Box
						component="section"
						aria-label="Records"
						sx={{
							...card,
							flexGrow: 1,
							minWidth: 0,
							minHeight: { xs: 360, lg: 0 },
							display: 'flex',
							flexDirection: 'column',
							overflow: 'hidden',
						}}
					>
						<Box
							sx={{
								p: '14px 16px',
								borderBottom: `1px solid ${DESK.lineSoft}`,
								display: 'flex',
								alignItems: 'center',
								gap: '12px',
								flexWrap: 'wrap',
							}}
						>
							<Box sx={{ flexGrow: 1, minWidth: 200 }}>
								<SearchField
									value={query}
									onChange={(next) => {
										setQuery(next)
										setSelectedId('')
									}}
									placeholder="Search doctor, test or medicine"
									ariaLabel="Search records"
									width="100%"
								/>
							</Box>
							<SegmentTabs
								value={tab}
								options={RECORD_TABS.map((entry) => ({ ...entry, count: counts[entry.value] }))}
								onChange={(next) => {
									setTab(next)
									setSelectedId('')
								}}
								ariaLabel="Record type"
							/>
						</Box>

						<Box sx={{ flexGrow: 1, minHeight: 0, overflowY: 'auto', pb: '12px' }}>
							{loadingMembers || (loading && !hasList) ? (
								<Box sx={{ p: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
									{[0, 1, 2, 3].map((n) => (
										<AppSkeleton key={n} variant="rounded" height={64} />
									))}
								</Box>
							) : !person ? (
								<Box
									sx={{
										m: '40px auto',
										width: 380,
										maxWidth: '100%',
										textAlign: 'center',
										display: 'flex',
										flexDirection: 'column',
										alignItems: 'center',
										gap: '10px',
									}}
								>
									<Box component="b" sx={{ fontSize: 16 }}>
										We could not load your records
									</Box>
									<Box sx={{ width: 140 }}>
										<DeskButton
											label="Try again"
											kind="secondary"
											size="md"
											onClick={() => void reloadMembers()}
										/>
									</Box>
								</Box>
							) : personFailed ? (
								<Box
									sx={{
										m: '40px auto',
										width: 380,
										maxWidth: '100%',
										textAlign: 'center',
										display: 'flex',
										flexDirection: 'column',
										alignItems: 'center',
										gap: '10px',
									}}
								>
									<Box component="b" sx={{ fontSize: 16 }}>
										We could not load {person.isSelf ? 'your' : `${firstName}’s`} records
									</Box>
									<Box sx={{ width: 140 }}>
										<DeskButton
											label="Try again"
											kind="secondary"
											size="md"
											loading={loading}
											onClick={() => void reload(person.id)}
										/>
									</Box>
								</Box>
							) : shown.length === 0 ? (
								<Box
									sx={{
										m: '40px auto',
										width: 380,
										maxWidth: '100%',
										textAlign: 'center',
										display: 'flex',
										flexDirection: 'column',
										alignItems: 'center',
										gap: '6px',
									}}
								>
									<Box
										component="span"
										aria-hidden="true"
										sx={{
											width: 56,
											height: 56,
											borderRadius: '16px',
											bgcolor: DESK.primarySoft,
											color: DESK.primary,
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'center',
											mb: '6px',
										}}
									>
										<DeskIcon d={DESK_ICONS.file} size={26} />
									</Box>
									<Box component="b" sx={{ fontSize: 16 }}>
										{emptyTitle}
									</Box>
									<Box component="span" sx={{ fontSize: 14, lineHeight: '20px', color: DESK.muted }}>
										{emptyText}
									</Box>
									{q ? null : (
										<Box sx={{ mt: '8px', width: 170 }}>
											<DeskButton
												label="Upload a record"
												kind="secondary"
												size="md"
												onClick={() => {
													setUploadKey((n) => n + 1)
													setUploading(true)
												}}
											/>
										</Box>
									)}
								</Box>
							) : (
								groups.map((group) => (
									<Box key={group.label}>
										<Box sx={{ p: '12px 16px 4px' }}>
											<SectionLabel label={group.label} />
										</Box>
										{group.records.map((record, index) => (
											<RecordListItem
												key={record.id}
												record={record}
												selected={selected?.id === record.id}
												last={index === group.records.length - 1}
												onSelect={() => setSelectedId(record.id)}
											/>
										))}
									</Box>
								))
							)}
						</Box>
					</Box>

					{selected && !personFailed ? (
						<RecordDetailPanel key={selected.id} record={selected} onDelete={remove} />
					) : null}
				</Box>
			</Box>

			{uploading && person ? (
				<UploadRecordDialog
					key={uploadKey}
					memberId={person.id}
					people={uploadPeople}
					onClose={() => setUploading(false)}
					onSave={save}
					onAddPerson={addPerson}
				/>
			) : null}
		</Box>
	)
}

export default function MedicalRecordsPage() {
	const { role } = useAuth()
	if (role === USER_ROLES.DOCTOR) return <Navigate to={ROUTES.SCHEDULE} replace />
	return <PatientRecords />
}

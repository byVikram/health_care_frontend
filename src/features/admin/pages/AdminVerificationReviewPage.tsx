// src/features/admin/pages/AdminVerificationReviewPage.tsx
//
// One application: its documents, profile, register check and history, with the verdict beside them.
import { Box } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import AvatarTile from '../../../components/common/Avatar/AvatarTile'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import DeskDialog from '../../../components/common/Modal/DeskDialog'
import ReasonDialog from '../../../components/common/Modal/ReasonDialog'
import UnderlineTabs from '../../../components/common/Tabs/UnderlineTabs'
import { ROUTES } from '../../../constants/routes'
import { ApplicationSkeleton } from '../shared/AdminSkeletons'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { recordSingleDocumentReview, verifyDoctor, verifyProvider, type DoctorVerifyPayload } from '../adminService'
import { HistoryTab, ProfileTab, RegistrationTab } from '../verification/ApplicantTabs'
import { BUTTON, CARD } from '../verification/consoleStyles'
import DecisionPanel from '../verification/DecisionPanel'
import DocumentsTab, { type DocumentDecision } from '../verification/DocumentsTab'
import { APPLICATION_STATUS, initialsOf, waitingText } from '../verification/verificationFormat'
import {
	getApplication,
	setRegisterMatch,
	type Application,
	type ApplicationDocument,
	type ApplicantType,
} from '../verification/verificationService'

type Tab = 'documents' | 'profile' | 'registration' | 'history'

const TABS: { value: Tab; label: string }[] = [
	{ value: 'documents', label: 'Documents' },
	{ value: 'profile', label: 'Profile details' },
	{ value: 'registration', label: 'Registration check' },
	{ value: 'history', label: 'Verification history' },
]

const REJECT_REASONS = [
	'Documents are not valid',
	'Not on the council register',
	'Details don’t match the documents',
	'Other',
] as const

export default function AdminVerificationReviewPage() {
	const { type: typeParam, id = '' } = useParams()
	const type: ApplicantType = typeParam === 'doctor' || typeParam === 'icu' ? typeParam : 'ancillary'
	const navigate = useNavigate()
	const location = useLocation()
	const [application, setApplication] = useState<Application | null>(null)
	const [failed, setFailed] = useState(false)
	const [tab, setTab] = useState<Tab>('documents')
	const [busy, setBusy] = useState(false)
	const [dialog, setDialog] = useState<'approve' | 'reupload' | 'reject' | null>(null)

	const load = useCallback(async () => {
		try {
			setApplication(await getApplication(type, id))
			setFailed(false)
		} catch {
			// the request layer has already said why (for example: not assigned to you)
			setFailed(true)
		}
	}, [type, id])

	useEffect(() => {
		void load()
	}, [load])

	const back = () => {
		const queue = (location.state as { queue?: string } | null)?.queue ?? ''
		navigate(`${ROUTES.ADMIN.VERIFICATIONS}${queue}`)
	}

	const act = async (action: () => Promise<unknown>) => {
		setBusy(true)
		try {
			await action()
			await load()
			return true
		} catch {
			// the request layer shows the server's message
			return false
		} finally {
			setBusy(false)
		}
	}

	const decide = (document: ApplicationDocument, decision: DocumentDecision, tags: string[] = []) =>
		void act(() =>
			recordSingleDocumentReview({
				target_type: type,
				target_id: id,
				document_id: document.document_id,
				document_type: document.document_type,
				status: decision,
				issue_tags: tags,
			})
		)

	const verdict = async (payload: DoctorVerifyPayload, done: string) => {
		setDialog(null)
		const ok = await act(() => (type === 'doctor' ? verifyDoctor(id, payload) : verifyProvider(type, id, payload)))
		if (ok) {
			toast.success(done)
			back()
		}
	}

	/** The re-upload verdict names each document asked for, with the reason already recorded on it. */
	const askReupload = () => {
		if (!application) return
		const asked = application.documents.filter((d) => d.status === 'reupload')
		void verdict(
			{
				is_verified: false,
				document_reviews: asked.map((d) => ({
					document_id: d.document_id,
					document_type: d.document_type,
					status: 'requires_reupload' as const,
					issue_tags:
						application.history.find(
							(h) =>
								h.action === `${d.document_type}_requires_reupload` && h.document_id === d.document_id
						)?.issue_tags ?? [],
				})),
			},
			'Asked for the documents again'
		)
	}

	const backButton = (
		<Box
			component="button"
			type="button"
			aria-label="Back to queue"
			onClick={back}
			sx={{ ...BUTTON, width: 38, height: 38, p: 0, flexShrink: 0 }}
		>
			<DeskIcon d={DESK_ICONS.chevronLeft} size={18} />
		</Box>
	)

	if (!application) {
		return (
			<Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '16px' }}>
				{backButton}
				{failed ? (
					<Box role="alert" sx={{ color: DESK.danger, fontSize: 14 }}>
						Could not open this application.
					</Box>
				) : (
					<Box sx={{ alignSelf: 'stretch' }}>
						<ApplicationSkeleton />
					</Box>
				)}
			</Box>
		)
	}

	const editable = application.status !== 'approved'
	const status = APPLICATION_STATUS[application.status]
	const line = [
		application.role,
		application.speciality,
		application.city,
		application.assigned_to ? `assigned to ${application.assigned_to.name}` : 'unassigned',
	]
		.filter(Boolean)
		.join(' · ')
	const chip = {
		display: 'inline-flex',
		alignItems: 'center',
		height: 24,
		px: '8px',
		borderRadius: '8px',
		fontSize: 12,
		fontWeight: 700,
	}
	const match = (matched: boolean) => void act(() => setRegisterMatch(type, id, matched))
	// the profile is read on its own; the other tabs are where the decision is taken
	const panel = editable && tab !== 'profile'
	const columns = [tab === 'documents' ? '250px minmax(0, 1fr)' : 'minmax(0, 1fr)', panel ? '290px' : '']
		.filter(Boolean)
		.join(' ')

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px', color: DESK.ink }}>
			<Box sx={{ ...CARD, p: '16px 18px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
					{backButton}
					<AvatarTile
						alt={application.name}
						initials={initialsOf(application.name)}
						size={44}
						radius="round"
						bg={DESK.primarySoft}
						ink={DESK.primary}
					/>
					<Box sx={{ flex: 1, minWidth: 240 }}>
						<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
							<Box component="h1" sx={{ m: 0, fontSize: 20, fontWeight: 800 }}>
								{application.name}
							</Box>
							<Box component="span" sx={{ ...chip, bgcolor: status.bg, color: status.fg }}>
								{status.label}
							</Box>
							{editable && (
								<Box component="span" sx={{ ...chip, bgcolor: DESK.chip }}>
									Waiting {waitingText(application.waiting_hours)}
								</Box>
							)}
						</Box>
						<Box sx={{ fontSize: 13, color: DESK.muted }}>{line}</Box>
					</Box>
					{application.email && (
						<Box
							component="a"
							href={`mailto:${application.email}`}
							sx={{ ...BUTTON, height: 38, px: '14px', fontSize: 13, fontWeight: 700 }}
						>
							Email
						</Box>
					)}
				</Box>
				<Box sx={{ borderTop: `1px solid ${DESK.lineSoft}`, '& [role="tablist"]': { borderBottom: 0 } }}>
					<UnderlineTabs accent ariaLabel="Application" value={tab} // a hospital has no council registration to check
						options={type === 'icu' ? TABS.filter((t) => t.value !== 'registration') : TABS} onChange={setTab} />
				</Box>
			</Box>

			<Box
				sx={{
					display: 'grid',
					gap: '16px',
					alignItems: 'stretch',
					gridTemplateColumns: { xs: '1fr', lg: columns },
					// the documents fill the window: the list and the viewer scroll on their own
					gridTemplateRows: { lg: tab === 'documents' ? 'max(620px, calc(100vh - 260px))' : 'auto' },
				}}
			>
				{tab === 'documents' && (
					<DocumentsTab application={application} editable={editable} busy={busy} onDecide={decide} />
				)}
				{tab === 'profile' && <ProfileTab application={application} />}
				{tab === 'registration' && (
					<RegistrationTab application={application} editable={editable} busy={busy} onMatch={match} />
				)}
				{tab === 'history' && <HistoryTab application={application} />}
				{panel && (
					<Box sx={{ minHeight: 0, overflowY: 'auto' }}>
						<DecisionPanel
							application={application}
							busy={busy}
							onMatch={match}
							onApprove={() => setDialog('approve')}
							onAskReupload={() => setDialog('reupload')}
							onReject={() => setDialog('reject')}
						/>
					</Box>
				)}
			</Box>

			<DeskDialog
				open={dialog === 'approve'}
				title={`Approve ${application.name}?`}
				body="The provider goes live and is notified."
				okLabel="Approve"
				busy={busy}
				onClose={() => setDialog(null)}
				onOk={() => void verdict({ is_verified: true }, `${application.name} is approved`)}
			/>
			<DeskDialog
				open={dialog === 'reupload'}
				title="Ask for documents again?"
				body="The provider is told which documents to upload again."
				okLabel="Ask re-upload"
				busy={busy}
				onClose={() => setDialog(null)}
				onOk={askReupload}
			/>
			<ReasonDialog
				open={dialog === 'reject'}
				title="Reject this application?"
				sub={application.name}
				reasons={REJECT_REASONS}
				reasonRequired
				noteLabel="Note (kept in the history)"
				okLabel="Reject"
				cancelLabel="Cancel"
				danger
				busy={busy}
				onClose={() => setDialog(null)}
				onConfirm={(reason, note) =>
					void verdict(
						{ is_verified: false, rejection_reason: note ? `${reason}: ${note}` : reason },
						'Application rejected'
					)
				}
			/>
		</Box>
	)
}

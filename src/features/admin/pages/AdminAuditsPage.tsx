// src/features/admin/pages/AdminAuditsPage.tsx
import { useEffect, useState, useCallback } from 'react'
import {
	Box,
	Tabs,
	Tab,
	Typography,
	Chip,
	Stack,
	CircularProgress,
	Alert,
	IconButton,
	Tooltip,
	Avatar,
} from '@mui/material'
import CleaningServicesIcon from '@mui/icons-material/CleaningServices'
import AssessmentIcon from '@mui/icons-material/Assessment'
import SmartToyIcon from '@mui/icons-material/SmartToy'
import PersonSearchIcon from '@mui/icons-material/PersonSearch'
import RefreshIcon from '@mui/icons-material/Refresh'
import { toast } from 'react-toastify'

// import SectionCard from '../../../components/common/Card/SectionCard'
import AppTable from '../../../components/common/Table/AppTable'
import type { Column } from '../../../components/common/Table/AppTable'
import AppButton from '../../../components/common/Button/AppButton'
import AdminPageHeader from '../../../components/admin/AdminPageHeader'
import { getOperationalLogs, getChatbotSessionLogs, clearChatbotSessionMemory } from '../adminService'
import type { OperationalLogItem, OperationalLogListResult, ChatbotSessionLogItem } from '../adminService'
import { AuditActorCell, AuditFilterBar, AuditSubjectFields } from '../components/AuditLogParts'
import { auditExtraColumns, auditTrailColumns, auditWhenColumn } from '../components/auditLogColumns'
import { DEFAULT_AUDIT_FILTERS, auditFilterParams, auditFiltersAreDefault } from '../components/auditLogFilters'
import type { AuditFilters, AuditSubjectKind } from '../components/auditLogFilters'

const getErrorMessage = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)

type AuditTab = 'audits' | 'trail' | 'chatbot'

const PAGE_SIZE_OPTIONS = [10, 20, 50]

/** The server answers with a page (`items`, `total`) or, on an older backend, a bare list. */
const readPage = (data: OperationalLogListResult | OperationalLogItem[]) => {
	if (Array.isArray(data)) return { items: data, total: data.length }
	return { items: data.items || [], total: data.total ?? (data.items || []).length }
}

export default function AdminAuditsPage() {
	const [activeTab, setActiveTab] = useState<AuditTab>('audits')
	const [loading, setLoading] = useState(true)
	const [chatbotLoading, setChatbotLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)

	// Operational Logs tab: the filters being edited, the ones applied, and the page
	const [operationalLogs, setOperationalLogs] = useState<OperationalLogItem[]>([])
	const [draftFilters, setDraftFilters] = useState<AuditFilters>(DEFAULT_AUDIT_FILTERS)
	const [filters, setFilters] = useState<AuditFilters>(DEFAULT_AUDIT_FILTERS)
	const [page, setPage] = useState(1)
	const [pageSize, setPageSize] = useState(20)
	const [auditTotal, setAuditTotal] = useState(0)

	// Patient audit trail tab: everything recorded about one account or patient profile, newest first
	const [trailKind, setTrailKind] = useState<AuditSubjectKind>('user')
	const [trailId, setTrailId] = useState('')
	const [trailQuery, setTrailQuery] = useState<{ kind: AuditSubjectKind; id: string } | null>(null)
	const [trailRows, setTrailRows] = useState<OperationalLogItem[]>([])
	const [trailPage, setTrailPage] = useState(1)
	const [trailPageSize, setTrailPageSize] = useState(20)
	const [trailTotal, setTrailTotal] = useState(0)
	const [trailLoading, setTrailLoading] = useState(false)
	const [trailError, setTrailError] = useState<string | null>(null)

	const [chatbotLogs, setChatbotLogs] = useState<ChatbotSessionLogItem[]>([])
	const [actionLoadingId, setActionLoadingId] = useState<string | null>(null)

	const fetchAudits = useCallback(async () => {
		setLoading(true)
		setError(null)
		try {
			const res = await getOperationalLogs({ page, pageSize, ...auditFilterParams(filters) })
			if (res.success && res.data) {
				const { items, total } = readPage(res.data)
				setOperationalLogs(items)
				setAuditTotal(total)
			}
		} catch (err: unknown) {
			setError(getErrorMessage(err, 'Failed to fetch audit logs'))
		} finally {
			setLoading(false)
		}
	}, [filters, page, pageSize])

	const fetchChatbot = useCallback(async () => {
		setChatbotLoading(true)
		try {
			const chatbotRes = await getChatbotSessionLogs()
			if (chatbotRes.success) setChatbotLogs(chatbotRes.data || [])
		} catch (err: unknown) {
			setError(getErrorMessage(err, 'Failed to fetch chatbot session logs'))
		} finally {
			setChatbotLoading(false)
		}
	}, [])

	const fetchTrail = useCallback(async () => {
		if (!trailQuery) return
		setTrailLoading(true)
		setTrailError(null)
		try {
			const res = await getOperationalLogs({
				page: trailPage,
				pageSize: trailPageSize,
				// a subject filter switches the "admins' changes only" defaults off, so every kind of row about this person comes back
				subjectUserId: trailQuery.kind === 'user' ? trailQuery.id : undefined,
				subjectPatientId: trailQuery.kind === 'patient' ? trailQuery.id : undefined,
			})
			if (res.success && res.data) {
				const { items, total } = readPage(res.data)
				setTrailRows(items)
				setTrailTotal(total)
			}
		} catch (err: unknown) {
			setTrailError(getErrorMessage(err, 'Failed to fetch the audit trail'))
		} finally {
			setTrailLoading(false)
		}
	}, [trailQuery, trailPage, trailPageSize])

	useEffect(() => {
		fetchAudits()
	}, [fetchAudits])

	useEffect(() => {
		fetchChatbot()
	}, [fetchChatbot])

	useEffect(() => {
		fetchTrail()
	}, [fetchTrail])

	const refresh = () => {
		if (activeTab === 'audits') fetchAudits()
		else if (activeTab === 'trail') fetchTrail()
		else fetchChatbot()
	}

	const applyFilters = () => {
		setPage(1)
		setFilters(draftFilters)
	}

	const resetFilters = () => {
		setPage(1)
		setDraftFilters(DEFAULT_AUDIT_FILTERS)
		setFilters(DEFAULT_AUDIT_FILTERS)
	}

	const searchTrail = () => {
		const id = trailId.trim()
		if (!id) return
		setTrailPage(1)
		setTrailQuery({ kind: trailKind, id })
	}

	const handleClearMemory = async (sessionId: string) => {
		setActionLoadingId(sessionId)
		try {
			const res = await clearChatbotSessionMemory(sessionId)
			if (res.success) {
				toast.success(`Session memory for ${sessionId} cleared successfully.`)
				fetchChatbot()
			}
		} catch (err: unknown) {
			toast.error(getErrorMessage(err, 'Failed to clear session memory.'))
		} finally {
			setActionLoadingId(null)
		}
	}

	const baseAuditColumns: Column<OperationalLogItem>[] = [
		auditWhenColumn,
		{
			field: 'admin_user_id',
			// once other kinds of row can be listed (doctors, patients, the system) the column is no longer only admins
			label: auditFiltersAreDefault(filters) ? 'Admin User' : 'Who',
			render: (_: unknown, row: OperationalLogItem) => <AuditActorCell row={row} />,
		},
		{
			field: 'action',
			label: 'Action',
			render: (_: unknown, row: OperationalLogItem) => (
				<Chip
					label={row.action}
					size="small"
					sx={{
						bgcolor: '#0f172a',
						color: '#2dd4bf',
						fontWeight: 700,
						fontSize: '0.68rem',
						borderRadius: '6px',
						height: 22,
					}}
				/>
			),
		},
		{
			field: 'target_table',
			label: 'Target Resource',
			render: (_: unknown, row: OperationalLogItem) => (
				<Typography
					variant="caption"
					sx={{
						fontFamily: 'monospace',
						color: '#475569',
						bgcolor: '#f8fafc',
						px: 1,
						py: 0.5,
						borderRadius: 1,
						border: '1px solid #e2e8f0',
					}}
				>
					{row.target_table || '—'}
				</Typography>
			),
		},
	]
	// Event, outcome, fields changed and "about whom" only appear once the filters ask for more than the admins' changes
	const auditColumns = auditFiltersAreDefault(filters)
		? baseAuditColumns
		: [...baseAuditColumns, ...auditExtraColumns]

	const chatbotColumns: Column<ChatbotSessionLogItem>[] = [
		{
			field: 'session_id',
			label: 'Session',
			render: (_: unknown, row: ChatbotSessionLogItem) => (
				<Stack direction="row" spacing={1.5} alignItems="center">
					<Avatar sx={{ bgcolor: 'rgba(126,34,206,0.1)', color: '#7e22ce', width: 34, height: 34 }}>
						<SmartToyIcon sx={{ fontSize: 18 }} />
					</Avatar>
					<Box sx={{ minWidth: 0 }}>
						<Typography variant="subtitle2" fontWeight={700} color="#0f172a" noWrap>
							{row.title || 'Chatbot Session'}
						</Typography>
						<Typography
							variant="caption"
							color="text.secondary"
							sx={{ fontFamily: 'monospace', fontSize: 11 }}
						>
							{row.session_id}
						</Typography>
					</Box>
				</Stack>
			),
		},
		{
			field: 'created_at',
			label: 'Started At',
			render: (_: unknown, row: ChatbotSessionLogItem) => (
				<Typography variant="body2" color="text.secondary">
					{row.created_at ? new Date(row.created_at).toLocaleString('en-IN') : '—'}
				</Typography>
			),
		},
		{
			field: 'messages',
			label: 'Messages',
			render: (_: unknown, row: ChatbotSessionLogItem) => (
				<Chip
					label={`${row.messages?.length || 0} msgs`}
					size="small"
					sx={{
						bgcolor: '#f1f5f9',
						color: '#0f172a',
						fontWeight: 700,
						fontSize: '0.68rem',
						borderRadius: '6px',
						height: 22,
					}}
				/>
			),
		},
		{
			field: 'actions',
			label: 'Memory Management',
			align: 'right',
			render: (_: unknown, row: ChatbotSessionLogItem) => {
				const isBusy = actionLoadingId === row.session_id
				return (
					<Stack direction="row" justifyContent="flex-end">
						<AppButton
							label="Clear Memory"
							size="small"
							color="error"
							variant="outlined"
							startIcon={<CleaningServicesIcon sx={{ fontSize: 15 }} />}
							onClick={() => handleClearMemory(row.session_id)}
							disabled={isBusy}
							sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
						/>
					</Stack>
				)
			},
		},
	]

	const headerCount = activeTab === 'audits' ? auditTotal : activeTab === 'trail' ? trailTotal : chatbotLogs.length
	const headerCountLabel = activeTab === 'chatbot' ? 'sessions' : activeTab === 'trail' ? 'events' : 'audit logs'

	return (
		<Box>
			<AdminPageHeader
				title="Audit Trail & Chatbot Logs"
				subtitle="Inspect administrative operational audit logs, everything recorded about a patient or account, and AI chatbot conversational session state memory."
				count={headerCount}
				countLabel={headerCountLabel}
				actions={
					<Tooltip title="Refresh logs">
						<IconButton
							onClick={refresh}
							sx={{
								border: '1px solid #e2e8f0',
								borderRadius: 1.5,
								color: '#64748b',
								'&:hover': { color: '#0f172a' },
							}}
						>
							<RefreshIcon fontSize="small" />
						</IconButton>
					</Tooltip>
				}
			/>

			<Tabs
				value={activeTab}
				onChange={(_, val) => setActiveTab(val)}
				sx={{
					mb: 2.5,
					'& .MuiTab-root': { textTransform: 'none', fontWeight: 700, fontSize: 13.5 },
					'& .Mui-selected': { color: '#0d9488 !important' },
					'& .MuiTabs-indicator': { bgcolor: '#0d9488', height: 3 },
				}}
			>
				<Tab
					value="audits"
					label={`Operational Logs (${auditTotal})`}
					icon={<AssessmentIcon sx={{ fontSize: 16 }} />}
					iconPosition="start"
				/>
				<Tab
					value="trail"
					label="Patient audit trail"
					icon={<PersonSearchIcon sx={{ fontSize: 16 }} />}
					iconPosition="start"
				/>
				<Tab
					value="chatbot"
					label={`Chatbot Sessions (${chatbotLogs.length})`}
					icon={<SmartToyIcon sx={{ fontSize: 16 }} />}
					iconPosition="start"
				/>
			</Tabs>

			{error && (
				<Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
					{error}
				</Alert>
			)}

			{activeTab === 'audits' && (
				<>
					<AuditFilterBar
						value={draftFilters}
						onChange={setDraftFilters}
						onApply={applyFilters}
						onReset={resetFilters}
						disabled={loading}
					/>
					{loading ? (
						<Stack alignItems="center" justifyContent="center" sx={{ py: 8 }}>
							<CircularProgress sx={{ color: '#0d9488' }} />
							<Typography variant="body2" sx={{ color: '#64748b', mt: 2 }}>
								Loading audit trails...
							</Typography>
						</Stack>
					) : (
						<AppTable
							columns={auditColumns}
							rows={operationalLogs}
							emptyMessage="No operational logs available."
							page={page}
							pageSize={pageSize}
							totalRows={auditTotal}
							pageSizeOptions={PAGE_SIZE_OPTIONS}
							onPageChange={setPage}
							onPageSizeChange={(size) => {
								setPageSize(size)
								setPage(1)
							}}
						/>
					)}
				</>
			)}

			{activeTab === 'trail' && (
				<>
					<Stack
						direction="row"
						spacing={1.5}
						useFlexGap
						flexWrap="wrap"
						alignItems="flex-end"
						sx={{ mb: 2.5 }}
					>
						<AuditSubjectFields
							kind={trailKind}
							id={trailId}
							onKindChange={setTrailKind}
							onIdChange={setTrailId}
							onEnter={searchTrail}
							label="Patient or account id"
						/>
						<AppButton
							label="Show trail"
							onClick={searchTrail}
							disabled={!trailId.trim() || trailLoading}
							sx={{ textTransform: 'none', fontWeight: 600 }}
						/>
					</Stack>
					{trailError && (
						<Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
							{trailError}
						</Alert>
					)}
					{!trailQuery ? (
						<Typography variant="body2" sx={{ color: '#64748b' }}>
							Enter an account id or a patient profile id to see everything recorded about that person,
							newest first. Rows show who did it by role and id only, never a name, an email or a value.
						</Typography>
					) : (
						<AppTable
							columns={auditTrailColumns}
							rows={trailRows}
							loading={trailLoading}
							emptyMessage="Nothing is recorded for this id."
							page={trailPage}
							pageSize={trailPageSize}
							totalRows={trailTotal}
							pageSizeOptions={PAGE_SIZE_OPTIONS}
							onPageChange={setTrailPage}
							onPageSizeChange={(size) => {
								setTrailPageSize(size)
								setTrailPage(1)
							}}
						/>
					)}
				</>
			)}

			{activeTab === 'chatbot' &&
				(chatbotLoading ? (
					<Stack alignItems="center" justifyContent="center" sx={{ py: 8 }}>
						<CircularProgress sx={{ color: '#0d9488' }} />
						<Typography variant="body2" sx={{ color: '#64748b', mt: 2 }}>
							Loading chatbot sessions...
						</Typography>
					</Stack>
				) : (
					<AppTable
						columns={chatbotColumns}
						rows={chatbotLogs}
						emptyMessage="No chatbot session logs recorded."
					/>
				))}
		</Box>
	)
}

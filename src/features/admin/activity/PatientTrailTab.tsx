// "Patient audit trail": everything recorded about one account or patient profile, newest first.
import { Alert, Box, Stack, Typography } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import AppButton from '../../../components/common/Button/AppButton'
import AppTable from '../../../components/common/Table/AppTable'
import { getOperationalLogs, type OperationalLogItem } from '../adminService'
import { AuditSubjectFields } from '../components/AuditLogParts'
import { auditTrailColumns } from '../components/auditLogColumns'
import type { AuditSubjectKind } from '../components/auditLogFilters'

export default function PatientTrailTab() {
	const [kind, setKind] = useState<AuditSubjectKind>('user')
	const [id, setId] = useState('')
	const [query, setQuery] = useState<{ kind: AuditSubjectKind; id: string } | null>(null)
	const [rows, setRows] = useState<OperationalLogItem[]>([])
	const [page, setPage] = useState(1)
	const [pageSize, setPageSize] = useState(20)
	const [total, setTotal] = useState(0)
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState<string | null>(null)

	const load = useCallback(async () => {
		if (!query) return
		setLoading(true)
		setError(null)
		try {
			const res = await getOperationalLogs({
				page,
				pageSize,
				// a subject filter switches the "admins' changes only" defaults off, so every kind of row about this person comes back
				subjectUserId: query.kind === 'user' ? query.id : undefined,
				subjectPatientId: query.kind === 'patient' ? query.id : undefined,
			})
			const data = res.data
			const items = Array.isArray(data) ? data : data.items || []
			setRows(items)
			setTotal(Array.isArray(data) ? items.length : (data.total ?? items.length))
		} catch (err: unknown) {
			setError(err instanceof Error ? err.message : 'Failed to fetch the audit trail')
		} finally {
			setLoading(false)
		}
	}, [query, page, pageSize])

	useEffect(() => {
		const first = async () => load()
		void first()
	}, [load])

	const show = () => {
		const trimmed = id.trim()
		if (!trimmed) return
		setPage(1)
		setQuery({ kind, id: trimmed })
	}

	return (
		<Box>
			<Stack direction="row" spacing={1.5} useFlexGap flexWrap="wrap" alignItems="flex-end" sx={{ mb: 2.5 }}>
				<AuditSubjectFields
					kind={kind}
					id={id}
					onKindChange={setKind}
					onIdChange={setId}
					onEnter={show}
					label="Patient or account id"
				/>
				<AppButton
					label="Show trail"
					onClick={show}
					disabled={!id.trim() || loading}
					sx={{ textTransform: 'none', fontWeight: 600 }}
				/>
			</Stack>
			{error && (
				<Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
					{error}
				</Alert>
			)}
			{!query ? (
				<Typography variant="body2" sx={{ color: '#64748b' }}>
					Enter an account id or a patient profile id to see everything recorded about that person, newest
					first. Rows show who did it by role and id only, never a name, an email or a value.
				</Typography>
			) : (
				<AppTable
					columns={auditTrailColumns}
					rows={rows}
					loading={loading}
					emptyMessage="Nothing is recorded for this id."
					page={page}
					pageSize={pageSize}
					totalRows={total}
					pageSizeOptions={[10, 20, 50]}
					onPageChange={setPage}
					onPageSizeChange={(size) => {
						setPageSize(size)
						setPage(1)
					}}
				/>
			)}
		</Box>
	)
}

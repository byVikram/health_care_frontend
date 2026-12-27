// src/features/admin/components/auditLogColumns.tsx
//
// The table columns of the audit screen. A row about a person's data comes back as ids only, so these columns show ids and field
// NAMES, never a name, an email or a value.
import { Stack, Typography } from '@mui/material'

import type { Column } from '../../../components/common/Table/AppTable'
import type { OperationalLogItem } from '../adminService'
import {
	AuditActorCell,
	AuditActionCell,
	AuditEventChip,
	AuditFieldsCell,
	AuditOutcomeChip,
} from './AuditLogParts'

export const auditWhenColumn: Column<OperationalLogItem> = {
	field: 'created_at',
	label: 'Timestamp',
	render: (_: unknown, row: OperationalLogItem) => (
		<Typography variant="body2" fontWeight={600} color="#0f172a">
			{row.created_at ? new Date(row.created_at).toLocaleString('en-IN') : '—'}
		</Typography>
	),
}

/** The columns of the patient audit trail: when, who, what, outcome, fields changed. No name, no email, no values. */
export const auditTrailColumns: Column<OperationalLogItem>[] = [
	auditWhenColumn,
	{
		field: 'actor_role',
		label: 'Who',
		render: (_: unknown, row: OperationalLogItem) => <AuditActorCell row={row} />,
	},
	{
		field: 'action',
		label: 'What',
		render: (_: unknown, row: OperationalLogItem) => (
			<Stack direction="row" spacing={1} alignItems="flex-start">
				<AuditActionCell row={row} />
				<AuditEventChip row={row} />
			</Stack>
		),
	},
	{
		field: 'outcome',
		label: 'Outcome',
		render: (_: unknown, row: OperationalLogItem) => <AuditOutcomeChip row={row} />,
	},
	{
		field: 'changed_fields',
		label: 'Fields changed',
		render: (_: unknown, row: OperationalLogItem) => <AuditFieldsCell row={row} />,
	},
]

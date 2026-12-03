// src/features/admin/components/AuditLogParts.tsx
//
// Pieces of the audit screen shared by its "Operational Logs" and "Patient audit trail" tabs: the filters, and the cells that say WHO
// did something and to WHOM. A row about a person's data (or made by someone who is not an admin) comes back from the server as ids
// only (no name, no email, no values): these cells never look for anything else, so they cannot show a person's details.
import { Avatar, Box, Chip, Stack, Tooltip, Typography } from '@mui/material'

import AppButton from '../../../components/common/Button/AppButton'
import AppInput from '../../../components/common/Input/AppInput'
import AppSelect from '../../../components/common/Select/AppSelect'
import type { OperationalLogItem } from '../adminService'
import type { AuditFilters, AuditSubjectKind } from './auditLogFilters'

const ACTOR_ROLE_OPTIONS = [
	{ value: '', label: 'Admins (default)' },
	{ value: 'all', label: 'Everyone' },
	{ value: 'patient', label: 'Patients' },
	{ value: 'doctor', label: 'Doctors' },
	{ value: 'provider', label: 'Home-care nurses' },
	{ value: 'system', label: 'System' },
	{ value: 'other', label: 'Other roles' },
]
const EVENT_TYPE_OPTIONS = [
	{ value: '', label: 'Changes (default)' },
	{ value: 'access', label: "Reads of someone else's data" },
	{ value: 'all', label: 'Changes and reads' },
]
const OUTCOME_OPTIONS = [
	{ value: '', label: 'Any outcome' },
	{ value: 'ok', label: 'Allowed' },
	{ value: 'denied', label: 'Denied' },
]
const SUBJECT_KIND_OPTIONS = [
	{ value: 'user', label: 'Account id' },
	{ value: 'patient', label: 'Patient profile id' },
]

const ACTOR_ROLE_LABELS: Record<string, string> = {
	patient: 'Patient',
	doctor: 'Doctor',
	provider: 'Home-care nurse',
	admin: 'Admin',
	system: 'System',
	other: 'Other role',
}

interface AuditSubjectFieldsProps {
	kind: AuditSubjectKind
	id: string
	onKindChange: (kind: AuditSubjectKind) => void
	onIdChange: (id: string) => void
	onEnter: () => void
	label: string
}

/** "Whose data": an account id or a patient profile id (public ids, as the server returns them). */
export function AuditSubjectFields({ kind, id, onKindChange, onIdChange, onEnter, label }: AuditSubjectFieldsProps) {
	return (
		<>
			<AppSelect
				label="Id type"
				value={kind}
				options={SUBJECT_KIND_OPTIONS}
				onChange={(e) => onKindChange(e.target.value as AuditSubjectKind)}
				fullWidth={false}
				sx={{ minWidth: 170 }}
			/>
			<AppInput
				label={label}
				placeholder="Public id (starts with letters and numbers, not a name)"
				value={id}
				onChange={(e) => onIdChange(e.target.value)}
				onKeyDown={(e) => {
					if (e.key === 'Enter') onEnter()
				}}
				fullWidth={false}
				sx={{ minWidth: 300 }}
			/>
		</>
	)
}

interface AuditFilterBarProps {
	value: AuditFilters
	onChange: (next: AuditFilters) => void
	onApply: () => void
	onReset: () => void
	disabled?: boolean
}

export function AuditFilterBar({ value, onChange, onApply, onReset, disabled }: AuditFilterBarProps) {
	return (
		<Stack direction="row" spacing={1.5} useFlexGap flexWrap="wrap" alignItems="flex-end" sx={{ mb: 2.5 }}>
			<AppSelect
				label="Who"
				value={value.actorRole}
				options={ACTOR_ROLE_OPTIONS}
				onChange={(e) => onChange({ ...value, actorRole: e.target.value })}
				fullWidth={false}
				sx={{ minWidth: 170 }}
			/>
			<AppSelect
				label="Event"
				value={value.eventType}
				options={EVENT_TYPE_OPTIONS}
				onChange={(e) => onChange({ ...value, eventType: e.target.value })}
				fullWidth={false}
				sx={{ minWidth: 210 }}
			/>
			<AppSelect
				label="Outcome"
				value={value.outcome}
				options={OUTCOME_OPTIONS}
				onChange={(e) => onChange({ ...value, outcome: e.target.value })}
				fullWidth={false}
				sx={{ minWidth: 150 }}
			/>
			<AuditSubjectFields
				kind={value.subjectKind}
				id={value.subjectId}
				onKindChange={(subjectKind) => onChange({ ...value, subjectKind })}
				onIdChange={(subjectId) => onChange({ ...value, subjectId })}
				onEnter={onApply}
				label="Patient or account"
			/>
			<AppButton
				label="Apply"
				onClick={onApply}
				disabled={disabled}
				sx={{ textTransform: 'none', fontWeight: 600 }}
			/>
			<AppButton
				label="Reset"
				variant="outlined"
				onClick={onReset}
				disabled={disabled}
				sx={{ textTransform: 'none', fontWeight: 600 }}
			/>
		</Stack>
	)
}

// ── cells ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const monoSx = { fontFamily: 'monospace', fontSize: 11, color: '#64748b' }

const shortId = (id?: string | null) => (id ? (id.length > 13 ? `${id.slice(0, 8)}…` : id) : '')

const isAdminRow = (row: OperationalLogItem) => !row.actor_role || row.actor_role === 'admin'

/** An admin is staff, so the server keeps their name, role and email on their rows: shown on hover, as the row always read "Admin #n". */
const adminTitle = (row: OperationalLogItem) =>
	[row.admin_name, row.admin_role, row.admin_email].filter(Boolean).join(' · ')

/** The server's label for an action it has no name for is its raw text title-cased ("Patient.Vitals.View"): show that as a sentence. */
const actionText = (row: OperationalLogItem) => {
	if (row.action_label && !row.action_label.includes('.')) return row.action_label
	const text = row.action.replace(/[._]/g, ' ').trim()
	return text.charAt(0).toUpperCase() + text.slice(1)
}

/** "Admin #12" as it always read; an admin row the server returned as ids only has no number, so it shows its public id. */
const adminLabel = (row: OperationalLogItem) => {
	if (row.admin_user_id != null) return `Admin #${row.admin_user_id}`
	if (row.actor_deleted) return 'Admin (deleted account)'
	return row.actor_public_id ? `Admin ${shortId(row.actor_public_id)}` : 'Admin'
}

/** Who did it. An admin's row keeps the look it always had; any other actor is shown by role and public id only. */
export function AuditActorCell({ row }: { row: OperationalLogItem }) {
	if (isAdminRow(row)) {
		return (
			<Stack direction="row" spacing={1} alignItems="center">
				<Avatar
					sx={{ bgcolor: '#0f172a', color: '#ffffff', width: 28, height: 28, fontSize: 11, fontWeight: 800 }}
				>
					A
				</Avatar>
				<Tooltip title={adminTitle(row)} disableHoverListener={!adminTitle(row)}>
					<Typography variant="subtitle2" fontWeight={700} color="#0f172a">
						{adminLabel(row)}
					</Typography>
				</Tooltip>
			</Stack>
		)
	}
	const role = ACTOR_ROLE_LABELS[row.actor_role as string] || String(row.actor_role)
	const detail = row.actor_deleted
		? 'deleted account'
		: row.actor_role === 'system'
			? ''
			: shortId(row.actor_public_id)
	return (
		<Box>
			<Chip
				label={role}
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
			{detail && (
				<Tooltip title={row.actor_public_id || ''} disableHoverListener={!row.actor_public_id}>
					<Typography
						component="div"
						sx={{ ...monoSx, mt: 0.5, fontStyle: row.actor_deleted ? 'italic' : 'normal' }}
					>
						{detail}
					</Typography>
				</Tooltip>
			)}
		</Box>
	)
}

export function AuditActionCell({ row }: { row: OperationalLogItem }) {
	return (
		<Box>
			<Typography variant="body2" fontWeight={700} color="#0f172a">
				{actionText(row)}
			</Typography>
			<Typography component="div" sx={monoSx}>
				{row.action}
			</Typography>
		</Box>
	)
}

export function AuditEventChip({ row }: { row: OperationalLogItem }) {
	const isRead = row.event_type === 'access'
	return (
		<Chip
			label={isRead ? 'Read' : 'Change'}
			size="small"
			sx={{
				bgcolor: isRead ? '#e0f2fe' : '#f1f5f9',
				color: isRead ? '#0369a1' : '#334155',
				fontWeight: 700,
				fontSize: '0.68rem',
				borderRadius: '6px',
				height: 22,
			}}
		/>
	)
}

export function AuditOutcomeChip({ row }: { row: OperationalLogItem }) {
	const denied = row.outcome === 'denied'
	return (
		<Chip
			label={denied ? 'Denied' : 'Allowed'}
			size="small"
			sx={{
				bgcolor: denied ? '#fee2e2' : '#f1f5f9',
				color: denied ? '#b91c1c' : '#475569',
				fontWeight: 700,
				fontSize: '0.68rem',
				borderRadius: '6px',
				height: 22,
			}}
		/>
	)
}

/** The NAMES of the fields that changed (the server never sends their values). */
export function AuditFieldsCell({ row }: { row: OperationalLogItem }) {
	const fields = row.changed_fields || []
	if (fields.length === 0) {
		return (
			<Typography variant="caption" color="text.secondary">
				—
			</Typography>
		)
	}
	const shown = fields.slice(0, 4)
	const rest = fields.length - shown.length
	return (
		<Stack direction="row" useFlexGap flexWrap="wrap" spacing={0.5}>
			{shown.map((name) => (
				<Chip
					key={name}
					label={name}
					size="small"
					sx={{
						bgcolor: '#f8fafc',
						border: '1px solid #e2e8f0',
						fontFamily: 'monospace',
						fontSize: '0.68rem',
						height: 22,
					}}
				/>
			))}
			{rest > 0 && (
				<Tooltip title={fields.slice(4).join(', ')}>
					<Chip label={`+${rest}`} size="small" sx={{ fontSize: '0.68rem', height: 22 }} />
				</Tooltip>
			)}
		</Stack>
	)
}

/** Whose data (public ids only). */
export function AuditSubjectCell({ row }: { row: OperationalLogItem }) {
	if (!row.subject_user_public_id && !row.subject_patient_public_id) {
		return (
			<Typography variant="caption" color="text.secondary">
				—
			</Typography>
		)
	}
	return (
		<Box>
			{row.subject_user_public_id && (
				<Tooltip title={row.subject_user_public_id}>
					<Typography component="div" sx={monoSx}>
						Account {shortId(row.subject_user_public_id)}
					</Typography>
				</Tooltip>
			)}
			{row.subject_patient_public_id && (
				<Tooltip title={row.subject_patient_public_id}>
					<Typography component="div" sx={monoSx}>
						Patient {shortId(row.subject_patient_public_id)}
					</Typography>
				</Tooltip>
			)}
		</Box>
	)
}

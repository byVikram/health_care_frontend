// src/components/common/ProfileShell/ProfileCard.tsx
//
// The white cards of the profile screens: a card with a heading row (title, optional green tag, sub line, an action at the end), the
// "No changes / Save changes" footer, the photo card ("Change photo"), the small tags, the icon buttons of list rows, the info strip
// and the label / value lines of the address and family cards.
import { Box } from '@mui/material'
import type { ChangeEvent, ReactNode } from 'react'
import DeskIcon from '../Icon/DeskIcon'
import DeskButton from '../Button/DeskButton'
import { DESK } from '../../../styles/deskTokens'
import { PROFILE_ICONS } from './profileIcons'
import AvatarTile from '../Avatar/AvatarTile'
import StatusPill from '../StatusPill/StatusPill'
import { initialOf } from './ProfileShell'

interface ProfileCardProps {
	title?: string
	sub?: string
	/** A green tag next to the title ("Verified"). */
	badge?: string
	/** What sits at the end of the heading row (an Add button, an Edit button). */
	action?: ReactNode
	/** Both columns of a two-column screen (default) or just one. */
	span?: 1 | 2
	/** 'dashed' is the "Add ..." tile. */
	tone?: 'default' | 'dashed'
	/** Highlight border (the default address). */
	accent?: boolean
	children?: ReactNode
}

export default function ProfileCard({ title, sub, badge, action, span = 2, tone = 'default', accent = false, children }: ProfileCardProps) {
	return (
		<Box
			component="section"
			sx={{
				gridColumn: { xs: 'span 2', md: `span ${span}` },
				minWidth: 0,
				bgcolor: tone === 'dashed' ? DESK.primaryTint : DESK.raised,
				border: tone === 'dashed' ? `1.5px dashed ${DESK.field}` : `1px solid ${accent ? DESK.primary : DESK.line}`,
				borderRadius: '16px',
				p: '24px',
				display: 'flex',
				flexDirection: 'column',
				gap: '18px',
			}}
		>
			{title || action ? (
				<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
					<Box sx={{ flexGrow: 1, minWidth: 0 }}>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
							<Box component="h2" sx={{ m: 0, fontSize: 16, lineHeight: '22px', fontWeight: 800 }}>
								{title}
							</Box>
							{badge ? <StatusPill tone="ok" label={badge} /> : null}
						</Box>
						{sub ? (
							<Box component="p" sx={{ m: '3px 0 0', fontSize: 13, lineHeight: '18px', color: DESK.muted }}>
								{sub}
							</Box>
						) : null}
					</Box>
					{action}
				</Box>
			) : null}
			{children}
		</Box>
	)
}

/** The two-column grid the cards sit in. */
export function ProfileGrid({ children }: { children: ReactNode }) {
	return (
		<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: '18px', alignItems: 'start' }}>
			{children}
		</Box>
	)
}

/** Fields in a card's two-column form grid; wrap each in FieldCell (`full` takes the whole row). */
export function FieldGrid({ children }: { children: ReactNode }) {
	return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' }, gap: '18px 24px' }}>{children}</Box>
}

export function FieldCell({ full, children }: { full?: boolean; children: ReactNode }) {
	return <Box sx={{ gridColumn: full ? { xs: 'auto', sm: 'span 2' } : 'auto', minWidth: 0 }}>{children}</Box>
}

/** "No changes" / "Save changes" at the bottom of an editable card. */
export function SaveBar({ dirty, saving, onSave, onDiscard, label = 'Save changes' }: { dirty: boolean; saving?: boolean; onSave: () => void; onDiscard?: () => void; label?: string }) {
	return (
		<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', pt: '16px', borderTop: `1px solid ${DESK.lineSoft}` }}>
			<Box component="span" sx={{ fontSize: 13, color: dirty ? DESK.warning : DESK.muted, fontWeight: dirty ? 700 : 500 }}>
				{dirty ? 'Unsaved changes' : 'No changes'}
			</Box>
			<Box sx={{ display: 'flex', gap: '8px' }}>
				{dirty && onDiscard ? <DeskButton label="Discard" kind="secondary" onClick={onDiscard} /> : null}
				<DeskButton label={label} kind="primary" disabled={!dirty} loading={saving} onClick={onSave} />
			</Box>
		</Box>
	)
}

/** The card with the person's photo and "Change photo". */
export function PhotoCard({
	name,
	sub,
	avatar,
	busy,
	onPick,
	onRemove,
	required,
}: {
	name: string
	sub?: string
	avatar?: string
	busy?: boolean
	onPick?: (file: File) => void
	onRemove?: () => void
	/** A photo is compulsory (doctor): hint while there is none. */
	required?: boolean
}) {
	return (
		<ProfileCard>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
				<AvatarTile src={avatar} initials={initialOf(name)} size={72} radius="round" />
				<Box sx={{ flexGrow: 1, minWidth: 0 }}>
					<Box sx={{ fontSize: 18, fontWeight: 800 }}>{name || '—'}</Box>
					{sub ? <Box sx={{ fontSize: 13, color: DESK.muted }}>{sub}</Box> : null}
					{required && !avatar ? <Box sx={{ fontSize: 12, color: DESK.danger, mt: '2px' }}>Profile photo required</Box> : null}
				</Box>
				{onPick ? (
					<Box component="label" sx={{ display: 'inline-flex' }}>
						<Box
							component="input"
							type="file"
							accept="image/jpeg,image/png,image/webp"
							hidden
							disabled={busy}
							onChange={(e: ChangeEvent<HTMLInputElement>) => {
								const f = e.target.files?.[0]
								if (f) onPick(f)
								e.target.value = ''
							}}
						/>
						<Box
							component="span"
							sx={{
								height: 38,
								px: '14px',
								borderRadius: '10px',
								border: `1px solid ${DESK.lineStrong}`,
								bgcolor: DESK.raised,
								fontSize: 14,
								fontWeight: 700,
								display: 'inline-flex',
								alignItems: 'center',
								gap: '6px',
								cursor: busy ? 'default' : 'pointer',
								opacity: busy ? 0.6 : 1,
							}}
						>
							<DeskIcon d={PROFILE_ICONS.camera} size={15} />
							{busy ? 'Saving…' : 'Change photo'}
						</Box>
					</Box>
				) : null}
				{onRemove && avatar ? <DeskButton label="Remove" kind="danger" onClick={onRemove} /> : null}
			</Box>
		</ProfileCard>
	)
}

/** The small icon buttons at the end of a list row (edit, delete). */
export function IconAction({ icon, label, danger, onClick, disabled }: { icon: string; label: string; danger?: boolean; onClick: () => void; disabled?: boolean }) {
	return (
		<Box
			component="button"
			type="button"
			aria-label={label}
			title={label}
			disabled={disabled}
			onClick={onClick}
			sx={{
				width: 32,
				height: 32,
				borderRadius: '8px',
				border: `1px solid ${danger ? DESK.dangerLine : DESK.lineStrong}`,
				bgcolor: danger ? DESK.dangerSoft : DESK.raised,
				color: danger ? DESK.danger : DESK.ink,
				display: 'inline-flex',
				alignItems: 'center',
				justifyContent: 'center',
				cursor: 'pointer',
				'&:disabled': { opacity: 0.5, cursor: 'default' },
			}}
		>
			<DeskIcon d={icon} size={15} />
		</Box>
	)
}

/** A tinted info strip ("Shared with your care team only..."); `wait` is the amber one. */
export function Notice({ tone = 'info', children, action }: { tone?: 'info' | 'wait'; children: ReactNode; action?: ReactNode }) {
	const wait = tone === 'wait'
	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'center',
				gap: '12px',
				p: '12px 16px',
				borderRadius: '12px',
				bgcolor: wait ? DESK.warningSoft : DESK.primaryTint,
				border: `1px solid ${wait ? '#F3DDB4' : DESK.primarySoft}`,
				fontSize: 13,
				color: DESK.ink,
			}}
		>
			<Box sx={{ flexGrow: 1 }}>{children}</Box>
			{action}
		</Box>
	)
}

/** A "label  value" line as used in the address and family cards. */
export function InfoLine({ label, value, danger }: { label: string; value: ReactNode; danger?: boolean }) {
	return (
		<Box sx={{ display: 'flex', gap: '12px', fontSize: 13 }}>
			<Box component="span" sx={{ width: 84, flexShrink: 0, color: DESK.muted }}>
				{label}
			</Box>
			<Box component="span" sx={{ fontWeight: 700, color: danger ? DESK.danger : DESK.ink, minWidth: 0, overflowWrap: 'anywhere' }}>
				{value}
			</Box>
		</Box>
	)
}

/** The dashed "Add ..." tile at the end of a grid of cards (a family member, an address, a clinic). */
export function AddTile({ label, sub, onClick, minHeight = 160 }: { label: string; sub?: string; onClick: () => void; minHeight?: number }) {
	return (
		<Box
			component="button"
			type="button"
			onClick={onClick}
			sx={{
				gridColumn: { xs: 'span 2', md: 'span 1' },
				minHeight,
				p: '24px',
				borderRadius: '16px',
				border: `1.5px dashed ${DESK.field}`,
				bgcolor: DESK.primaryTint,
				color: DESK.ink,
				fontFamily: 'inherit',
				cursor: 'pointer',
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: 'center',
				gap: '8px',
				textAlign: 'center',
				'&:hover': { bgcolor: DESK.primarySoft },
			}}
		>
			<Box sx={{ width: 36, height: 36, borderRadius: '9999px', border: `1px solid ${DESK.lineStrong}`, bgcolor: DESK.raised, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
				<DeskIcon d={PROFILE_ICONS.plus} size={18} />
			</Box>
			<Box component="b" sx={{ fontSize: 15, color: DESK.primary }}>
				{label}
			</Box>
			{sub ? (
				<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
					{sub}
				</Box>
			) : null}
		</Box>
	)
}

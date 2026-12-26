// src/features/admin/components/AddAdminModal.tsx
import { useState } from 'react'
import {
	Dialog,
	DialogTitle,
	DialogContent,
	DialogActions,
	Stack,
	Alert,
	IconButton,
	Box,
	Typography,
} from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import { toast } from 'react-toastify'

import AppButton from '../../../components/common/Button/AppButton'
import AppInput from '../../../components/common/Input/AppInput'
import AppSelect from '../../../components/common/Select/AppSelect'
import { createSubAdmin, CreateSubAdminPayload } from '../adminService'
import { INVITABLE_ADMIN_ROLES, type InvitableAdminRole } from '../../../constants/constants'

interface AddAdminModalProps {
	open: boolean
	onClose: () => void
	onSuccess: () => void
}

export default function AddAdminModal({ open, onClose, onSuccess }: AddAdminModalProps) {
	const [name, setName] = useState('')
	const [email, setEmail] = useState('')
	const [contactNumber, setContactNumber] = useState('')
	const [role, setRole] = useState<InvitableAdminRole>('support_admin')
	const [department, setDepartment] = useState('')

	const [submitting, setSubmitting] = useState(false)
	const [error, setError] = useState<string | null>(null)

	const resetForm = () => {
		setName('')
		setEmail('')
		setContactNumber('')
		setRole('support_admin')
		setDepartment('')
		setError(null)
	}

	const handleClose = () => {
		resetForm()
		onClose()
	}

	const handleSubmit = async () => {
		setError(null)
		if (!name.trim()) {
			setError('Name is required.')
			return
		}
		if (!email.trim()) {
			setError('Email address is required.')
			return
		}
		if (!contactNumber.trim()) {
			setError('Contact number is required.')
			return
		}
		if (!role) {
			setError('Role selection is required.')
			return
		}

		setSubmitting(true)
		try {
			const payload: CreateSubAdminPayload = {
				name: name.trim(),
				email: email.trim().toLowerCase(),
				contact_number: contactNumber.trim(),
				role,
				department: department.trim() || undefined,
			}

			const res = await createSubAdmin(payload)
			if (res.success) {
				toast.success(res.message || 'Sub Admin created successfully!')
				resetForm()
				onSuccess()
				onClose()
			} else {
				setError(res.message || 'Failed to create Sub Admin.')
			}
		} catch (err: unknown) {
			const errMsg = err instanceof Error ? err.message : 'An error occurred while creating Sub Admin.'
			setError(errMsg)
		} finally {
			setSubmitting(false)
		}
	}

	return (
		<Dialog
			open={open}
			onClose={handleClose}
			maxWidth="sm"
			fullWidth
			PaperProps={{
				sx: {
					borderRadius: '20px',
					p: 1,
					boxShadow: '0 24px 64px rgba(0,0,0,0.16)',
				},
			}}
		>
			<DialogTitle sx={{ pb: 0.5, pt: 2, px: 3 }}>
				<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
					<Typography variant="h6" fontWeight={800} color="#0f172a">
						Add New Admin
					</Typography>
					<IconButton size="small" onClick={handleClose} sx={{ color: 'text.secondary' }}>
						<CloseIcon fontSize="small" />
					</IconButton>
				</Box>
				<Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
					They sign in with a code sent to this email or mobile number.
				</Typography>
			</DialogTitle>

			<DialogContent sx={{ px: 3, py: 2 }}>
				<Stack spacing={2.5} sx={{ pt: 1 }}>
					{error && (
						<Alert severity="error" sx={{ borderRadius: 2 }}>
							{error}
						</Alert>
					)}

					<AppInput
						label="Full Name *"
						placeholder="e.g. Sam Support"
						value={name}
						onChange={(e) => setName(e.target.value)}
						disabled={submitting}
					/>

					<AppInput
						label="Email Address *"
						placeholder="e.g. sam.support@healthadmin.com"
						type="email"
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						disabled={submitting}
					/>

					<AppInput
						label="Contact Number *"
						placeholder="e.g. +919999991001"
						value={contactNumber}
						onChange={(e) => setContactNumber(e.target.value)}
						disabled={submitting}
					/>

					<AppSelect
						label="Admin Role *"
						value={role}
						onChange={(e) => setRole(e.target.value as InvitableAdminRole)}
						options={INVITABLE_ADMIN_ROLES}
						disabled={submitting}
					/>

					<AppInput
						label="Department (Optional)"
						placeholder="e.g. Patient support, Operations"
						value={department}
						onChange={(e) => setDepartment(e.target.value)}
						disabled={submitting}
					/>
				</Stack>
			</DialogContent>

			<DialogActions sx={{ px: 3, pb: 2.5, pt: 1, gap: 1 }}>
				<AppButton
					variant="text"
					onClick={handleClose}
					label="Cancel"
					sx={{ color: '#64748b' }}
					disabled={submitting}
				/>
				<AppButton
					variant="contained"
					onClick={handleSubmit}
					label="Create Admin"
					loading={submitting}
					sx={{
						bgcolor: '#2B6F71',
						fontWeight: 700,
						borderRadius: '8px',
						px: 3,
						'&:hover': { bgcolor: '#12373E' },
					}}
				/>
			</DialogActions>
		</Dialog>
	)
}

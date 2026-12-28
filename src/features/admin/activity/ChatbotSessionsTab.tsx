// "Chatbot sessions": the assistant's conversations, and clearing what one remembers.
import { Alert, Avatar, Box, Chip, CircularProgress, Stack, Typography } from '@mui/material'
import CleaningServicesIcon from '@mui/icons-material/CleaningServices'
import SmartToyIcon from '@mui/icons-material/SmartToy'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import AppButton from '../../../components/common/Button/AppButton'
import AppTable from '../../../components/common/Table/AppTable'
import type { Column } from '../../../components/common/Table/AppTable'
import { clearChatbotSessionMemory, getChatbotSessionLogs, type ChatbotSessionLogItem } from '../adminService'

const getErrorMessage = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)

export default function ChatbotSessionsTab() {
	const [chatbotLogs, setChatbotLogs] = useState<ChatbotSessionLogItem[]>([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)
	const [actionLoadingId, setActionLoadingId] = useState<string | null>(null)

	const fetchChatbot = useCallback(async () => {
		setLoading(true)
		try {
			const res = await getChatbotSessionLogs()
			if (res.success) setChatbotLogs(res.data || [])
		} catch (err: unknown) {
			setError(getErrorMessage(err, 'Failed to fetch chatbot session logs'))
		} finally {
			setLoading(false)
		}
	}, [])

	useEffect(() => {
		const first = async () => fetchChatbot()
		void first()
	}, [fetchChatbot])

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

	if (loading) {
		return (
			<Stack alignItems="center" justifyContent="center" sx={{ py: 8 }}>
				<CircularProgress sx={{ color: '#0d9488' }} />
				<Typography variant="body2" sx={{ color: '#64748b', mt: 2 }}>
					Loading chatbot sessions...
				</Typography>
			</Stack>
		)
	}

	return (
		<Box>
			{error && (
				<Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
					{error}
				</Alert>
			)}
			<AppTable columns={chatbotColumns} rows={chatbotLogs} emptyMessage="No chatbot session logs recorded." />
		</Box>
	)
}

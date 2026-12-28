// src/features/admin/posts/PostPreview.tsx
//
// How a post will look to readers, on a phone (the app) or a wide page (the website), before it is saved.
import { Box, Dialog } from '@mui/material'
import { useState } from 'react'
import ArticleBody from '../../../components/common/ArticleBody/ArticleBody'
import SegmentTabs from '../../../components/common/Tabs/SegmentTabs'
import { DESK } from '../../../styles/deskTokens'
import { BUTTON } from '../verification/consoleStyles'

interface PostPreviewProps {
	open: boolean
	onClose: () => void
	title: string
	category: string
	imageUrl: string
	content: string
	/** "By Asha · 3 min read". */
	byline: string
}

export default function PostPreview({ open, onClose, title, category, imageUrl, content, byline }: PostPreviewProps) {
	const [where, setWhere] = useState<'app' | 'website'>('app')
	const phone = where === 'app'

	return (
		<Dialog
			open={open}
			onClose={onClose}
			aria-label="Preview"
			fullWidth
			maxWidth={phone ? 'xs' : 'md'}
			slotProps={{ paper: { sx: { bgcolor: DESK.page, borderRadius: '18px', color: DESK.ink } } }}
		>
			<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: '12px' }}>
				<SegmentTabs
					ariaLabel="Preview as"
					value={where}
					options={[
						{ value: 'app', label: 'App' },
						{ value: 'website', label: 'Website' },
					]}
					onChange={setWhere}
				/>
				<Box component="button" type="button" onClick={onClose} sx={{ ...BUTTON, height: 32, px: '12px' }}>
					Close
				</Box>
			</Box>
			<Box sx={{ overflowY: 'auto', height: '70vh' }}>
				{imageUrl && (
					<Box
						component="img"
						src={imageUrl}
						alt=""
						sx={{ display: 'block', width: '100%', aspectRatio: '16 / 9', objectFit: 'cover' }}
					/>
				)}
				<Box sx={{ p: phone ? '16px' : '28px', overflowWrap: 'anywhere' }}>
					{category && (
						<Box sx={{ fontSize: 12, fontWeight: 800, color: DESK.primary, mb: '8px' }}>{category}</Box>
					)}
					<Box component="h2" sx={{ m: 0, mb: '6px', fontSize: phone ? 20 : 30, fontWeight: 800 }}>
						{title || 'Untitled'}
					</Box>
					<Box sx={{ fontSize: 12, color: DESK.muted, mb: '16px' }}>{byline}</Box>
					<ArticleBody content={content} compact={phone} />
				</Box>
			</Box>
		</Dialog>
	)
}

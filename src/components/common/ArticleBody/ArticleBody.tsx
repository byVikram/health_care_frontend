// src/components/common/ArticleBody/ArticleBody.tsx
//
// The body of a blog or article as readers see it (stored HTML, or markdown, cleaned here before it is drawn). The
// public post page and the admin's preview share it.
import { Box } from '@mui/material'
import { marked } from 'marked'
import { useMemo } from 'react'
import { DESK } from '../../../styles/deskTokens'
import { sanitizeHtml } from '../../../utils/sanitize'

const bodySx = {
	fontSize: { xs: 16, md: 18 },
	lineHeight: { xs: '27px', md: '30px' },
	color: DESK.ink,
	wordBreak: 'break-word',
	'& p, & div': { m: '0 0 18px' },
	'& pre': {
		bgcolor: '#0f172a',
		color: '#e2e8f0',
		p: '16px',
		borderRadius: '12px',
		fontFamily: 'monospace',
		fontSize: 14,
		lineHeight: '22px',
		overflowX: 'auto',
		m: '0 0 18px',
		whiteSpace: 'pre-wrap',
	},
	'& hr': { border: 0, borderTop: `1px solid ${DESK.cardLine}`, m: '24px 0' },
	'& h1, & h2': { fontSize: 24, lineHeight: '32px', fontWeight: 800, m: '28px 0 12px' },
	'& h3, & h4': { fontSize: 20, lineHeight: '28px', fontWeight: 800, m: '24px 0 10px' },
	'& ul, & ol': { pl: '22px', m: '0 0 18px' },
	'& li': { mb: '6px' },
	'& a': { color: DESK.primary, fontWeight: 700 },
	'& img': { maxWidth: '100%', borderRadius: '14px' },
	'& blockquote': {
		m: '0 0 18px',
		p: '12px 18px',
		borderLeft: `4px solid ${DESK.primary}`,
		bgcolor: DESK.primarySoft,
		borderRadius: '0 12px 12px 0',
		color: DESK.inkSoft,
	},
} as const

export default function ArticleBody({ content, compact = false }: { content: string; compact?: boolean }) {
	const html = useMemo(() => {
		const raw = /<[a-z][\s\S]*>/i.test(content) ? content : (marked.parse(content, { async: false }) as string)
		return sanitizeHtml(raw)
	}, [content])

	return (
		<Box
			sx={compact ? { ...bodySx, fontSize: 14, lineHeight: '22px' } : bodySx}
			dangerouslySetInnerHTML={{ __html: html }}
		/>
	)
}

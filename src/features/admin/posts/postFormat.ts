import { DESK } from '../../../styles/deskTokens'
import type { PostStatus, PostType } from './types'

export const TYPE_LABELS: Record<PostType, string> = { article: 'Article', blog: 'Blog', podcast: 'Podcast' }

export const STATUS: Record<PostStatus, { label: string; bg: string; fg: string }> = {
	draft: { label: 'Draft', bg: DESK.chip, fg: DESK.muted },
	published: { label: 'Published', bg: DESK.successSoft, fg: DESK.success },
}

/** The words a reader sees in an editor's HTML. */
export const wordCount = (html: string) => {
	const text = html.replace(/<[^>]*>|&nbsp;/g, ' ').trim()
	return text ? text.split(/\s+/).length : 0
}

export const readMinutes = (words: number) => Math.max(1, Math.round(words / 200))

export const slugFrom = (title: string) =>
	title
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')

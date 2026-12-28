export type PostType = 'article' | 'blog' | 'podcast'
export type PostStatus = 'draft' | 'published'

export interface PostRow {
	id: string
	content_type: PostType
	title: string
	slug: string
	category: string
	status: PostStatus
	is_featured: boolean
	image_url: string | null
	author_name: string
	published_at: string | null
	created_at: string | null
	updated_minutes_ago: number | null
	comments_count?: number
}

/** A doctor who can be named as a post's author. */
export interface AuthorDoctor {
	id: string
	name: string
	speciality: string | null
	avatar_url: string | null
}

export interface Post extends PostRow {
	content: string
	summary: string | null
	doctor: AuthorDoctor | null
	/** The admin who wrote it (`author_name` is the doctor when one is named). */
	written_by: string
}

export interface PostStats {
	published: number
	drafts: number
	published_this_month: number
}

export interface PostOptions {
	categories: string[]
	authors: { id: string; name: string }[]
}

/** What the editor saves. Only the fields sent are changed. */
export interface PostInput {
	content_type?: PostType
	title?: string
	summary?: string
	content?: string
	category?: string
	status?: PostStatus
	image_url?: string
	is_featured?: boolean
	slug?: string
	/** '' takes the doctor off. */
	doctor_id?: string
}

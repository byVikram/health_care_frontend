// src/features/admin/shared/exportCsv.ts
//
// Downloads rows the page already has as a CSV file. Much of the text in an admin list was typed by the public (names,
// comments), so a value a spreadsheet would run as a formula is written as plain text.

export interface CsvColumn<T> {
	header: string
	value: (row: T) => string | number | null | undefined
}

const FORMULA_START = /^[=+\-@\t\r]/

const cell = (value: string | number | null | undefined) => {
	if (value === null || value === undefined) return ''
	const raw = String(value)
	const text = typeof value === 'string' && FORMULA_START.test(raw) ? `'${raw}` : raw
	return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export const toCsv = <T>(columns: CsvColumn<T>[], rows: T[]) =>
	[columns.map((c) => cell(c.header)), ...rows.map((row) => columns.map((c) => cell(c.value(row))))]
		.map((line) => line.join(','))
		.join('\r\n')

export function exportCsv<T>(fileName: string, columns: CsvColumn<T>[], rows: T[]) {
	// The byte order mark makes Excel read the file as UTF-8 (names in Indian scripts).
	const blob = new Blob(['﻿' + toCsv(columns, rows)], { type: 'text/csv;charset=utf-8' })
	const url = URL.createObjectURL(blob)
	const link = document.createElement('a')
	link.href = url
	link.download = fileName.endsWith('.csv') ? fileName : `${fileName}.csv`
	link.click()
	URL.revokeObjectURL(url)
}

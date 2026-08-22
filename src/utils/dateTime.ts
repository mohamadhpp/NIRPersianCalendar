import type { PersianDate, PersianDateTime, PersianDateValue } from '../types'

export type DaysInMonth = (year: number, month: number) => number

const isInteger = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value)

const toLatinDigits = (value: string): string => value
    .replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))

export const parsePersianValue = (value: PersianDateValue | number[] | string | null | undefined): PersianDateValue | null =>
{
    if (value == null || value === '')
        return null

    const parts = Array.isArray(value)
        ? [...value]
        : (toLatinDigits(value).match(/\d+/g) ?? []).map(Number)

    if (parts.length < 3 || parts.length > 6 || !parts.every(isInteger))
        return null

    const [year, month, day, hour, minute, second] = parts
    if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31)
        return null
    if (hour !== undefined && (hour < 0 || hour > 23))
        return null
    if (minute !== undefined && (minute < 0 || minute > 59))
        return null
    if (second !== undefined && (second < 0 || second > 59))
        return null

    if (parts.length === 3)
        return [year, month, day]

    return [year, month, day, hour ?? 0, minute ?? 0, ...(second === undefined ? [] : [second])] as PersianDateTime
}

export const isValidPersianValue = (value: PersianDateValue, daysInMonth: DaysInMonth): boolean =>
    value[2] <= daysInMonth(value[0], value[1])

export const asPersianDate = (value: PersianDateValue): PersianDate => [value[0], value[1], value[2]]

export const withTime = (value: PersianDateValue, hour = 0, minute = 0, second?: number): PersianDateTime => [
    value[0], value[1], value[2], hour, minute, ...(second === undefined ? [] : [second])
] as PersianDateTime

export const comparePersianDates = (left: ArrayLike<number>, right: ArrayLike<number>): number =>
{
    for (let index = 0; index < 3; index++)
    {
        const difference = (left[index] ?? 0) - (right[index] ?? 0)
        if (difference !== 0)
            return difference
    }
    return 0
}

export const clampDay = (date: PersianDate, daysInMonth: DaysInMonth): PersianDate => [
    date[0], date[1], Math.min(Math.max(date[2], 1), daysInMonth(date[0], date[1]))
]

export const getSteppedValues = (maximum: number, step: number): number[] =>
{
    const safeStep = Math.min(Math.max(Math.trunc(step) || 1, 1), maximum + 1)
    const values: number[] = []
    for (let value = 0; value <= maximum; value += safeStep)
        values.push(value)
    return values
}

const pad = (value: number): string => value.toString().padStart(2, '0')

export const formatPersianValue = (value: PersianDateValue, format: string, monthName: (month: number) => string): string =>
{
    const [year, month, day, hour = 0, minute = 0, second = 0] = value
    if (format === 'text')
    {
        const date = `${day} ${monthName(month)} ${year}`
        return value.length > 3 ? `${date}، ${pad(hour)}:${pad(minute)}${value.length > 5 ? `:${pad(second)}` : ''}` : date
    }

    const tokens: Record<string, string> = {
        YYYY: String(year), MM: pad(month), DD: pad(day), HH: pad(hour), mm: pad(minute), ss: pad(second)
    }
    return format.replace(/YYYY|MM|DD|HH|mm|ss/g, token => tokens[token])
}

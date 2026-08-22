import {
    asPersianDate,
    clampDay,
    comparePersianDates,
    formatPersianValue,
    getSteppedValues,
    isValidPersianValue,
    parsePersianValue,
    withTime
} from './dateTime'

const monthDays = (year: number, month: number) => month <= 6 ? 31 : month <= 11 ? 30 : (year === 1403 ? 30 : 29)
const monthName = (month: number) => `ماه ${month}`

describe('dateTime utilities', () =>
{
    it('parses arrays and Persian digit strings', () =>
    {
        expect(parsePersianValue([1405, 5, 31])).toEqual([1405, 5, 31])
        expect(parsePersianValue('۱۴۰۵/۰۵/۳۱ ۰۹:۰۷:۰۲')).toEqual([1405, 5, 31, 9, 7, 2])
        expect(parsePersianValue('not a date')).toBeNull()
        expect(parsePersianValue([1405, 13, 1])).toBeNull()
    })

    it('validates and clamps Jalali month days', () =>
    {
        expect(isValidPersianValue([1404, 12, 30], monthDays)).toBe(false)
        expect(clampDay([1404, 12, 30], monthDays)).toEqual([1404, 12, 29])
    })

    it('keeps date tuples backward compatible when time is added', () =>
    {
        const dateTime = withTime([1405, 1, 2], 14, 30, 5)
        expect(dateTime).toEqual([1405, 1, 2, 14, 30, 5])
        expect(asPersianDate(dateTime)).toEqual([1405, 1, 2])
    })

    it('formats both token and text date-time values', () =>
    {
        expect(formatPersianValue([1405, 2, 3], 'YYYY/MM/DD', monthName)).toBe('1405/02/03')
        expect(formatPersianValue([1405, 2, 3, 9, 7], 'YYYY/MM/DD HH:mm', monthName)).toBe('1405/02/03 09:07')
        expect(formatPersianValue([1405, 2, 3, 9, 7, 2], 'text', monthName)).toBe('3 ماه 2 1405، 09:07:02')
    })

    it('compares only date parts and creates safe stepped values', () =>
    {
        expect(comparePersianDates([1405, 1, 2, 23], [1405, 1, 3, 0])).toBeLessThan(0)
        expect(getSteppedValues(59, 15)).toEqual([0, 15, 30, 45])
        expect(getSteppedValues(23, 0)).toHaveLength(24)
    })
})

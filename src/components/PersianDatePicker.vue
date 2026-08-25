<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { usePersianCalendar } from '../composables'
import type { DatePickerColorScheme, PersianDate, PersianDateValue } from '../types'
import { asPersianDate, clampDay, comparePersianDates, formatPersianValue, getSteppedValues, isValidPersianValue, parsePersianValue, withTime } from '../utils/dateTime'

interface CalendarDay {
    day: number; display: string; title: string; isToday: boolean; isSelected: boolean
    isFriday: boolean; isDisabled: boolean; weekDay: number
    events?: { persianEvents: string[], hijriEvents: string[] }
}
interface Props {
    modelValue?: PersianDateValue | number[] | string | null; placeholder?: string; format?: string
    disabled?: boolean; readonly?: boolean; clearable?: boolean; position?: 'bottom' | 'top' | 'auto'
    from?: PersianDate | number[]; to?: PersianDate | number[]; minYear?: number; maxYear?: number; fontFamily?: string
    defaultDate?: PersianDateValue | number[] | string | null; showTodayButton?: boolean; showCloseButton?: boolean
    showOccasions?: boolean; enableTime?: boolean; enableSeconds?: boolean
    defaultTime?: [hour: number, minute: number, second?: number]
    confirmText?: string; theme?: 'light' | 'dark' | 'auto' | ''
    lightColors?: DatePickerColorScheme; darkColors?: DatePickerColorScheme
}

const defaultLightColors: DatePickerColorScheme = {
    inputBg: '#fff', inputText: '#1f2937', inputBorder: '#d1d5db', inputBorderHover: '#2563eb',
    inputBorderFocus: '#2563eb', inputFocusShadow: 'rgba(37,99,235,.18)', iconColor: '#64748b',
    iconColorHover: '#2563eb', clearColor: '#64748b', clearColorHover: '#dc2626', popupBg: '#fff',
    popupBorder: '#e2e8f0', popupShadow: 'rgba(15,23,42,.18)', navBtnBg: '#f1f5f9',
    navBtnBgHover: '#e2e8f0', navBtnText: '#334155', yearMonthText: '#0f172a', quickBtnBg: '#2563eb',
    quickBtnBgHover: '#1d4ed8', quickBtnText: '#fff', dayNameText: '#64748b', dayNameBg: 'transparent',
    dayBg: 'transparent', dayText: '#1f2937', dayBgHover: '#eff6ff', todayBg: '#dbeafe', todayText: '#1d4ed8',
    selectedBg: '#2563eb', selectedText: '#fff', fridayText: '#dc2626', holidayText: '#dc2626',
    disabledOpacity: .35, eventDotColor: '#f59e0b', footerBorderColor: '#e2e8f0', footerText: '#475569'
}
const defaultDarkColors: DatePickerColorScheme = {
    inputBg: '#0f172a', inputText: '#f8fafc', inputBorder: '#334155', inputBorderHover: '#60a5fa',
    inputBorderFocus: '#60a5fa', inputFocusShadow: 'rgba(96,165,250,.22)', iconColor: '#94a3b8',
    iconColorHover: '#60a5fa', clearColor: '#94a3b8', clearColorHover: '#f87171', popupBg: '#0f172a',
    popupBorder: '#334155', popupShadow: 'rgba(0,0,0,.55)', navBtnBg: '#1e293b', navBtnBgHover: '#334155',
    navBtnText: '#f1f5f9', yearMonthText: '#f8fafc', quickBtnBg: '#3b82f6', quickBtnBgHover: '#2563eb',
    quickBtnText: '#fff', dayNameText: '#94a3b8', dayNameBg: 'transparent', dayBg: 'transparent',
    dayText: '#e2e8f0', dayBgHover: '#1e293b', todayBg: '#1e3a5f', todayText: '#93c5fd',
    selectedBg: '#3b82f6', selectedText: '#fff', fridayText: '#f87171', holidayText: '#f87171',
    disabledOpacity: .35, eventDotColor: '#fbbf24', footerBorderColor: '#334155', footerText: '#cbd5e1'
}

const props = withDefaults(defineProps<Props>(), {
    modelValue: null, placeholder: 'تاریخ را انتخاب کنید', format: '', disabled: false, readonly: true,
    clearable: true, position: 'auto', fontFamily: 'Tahoma, sans-serif', defaultDate: null,
    showTodayButton: true, showCloseButton: true, showOccasions: true, enableTime: false,
    enableSeconds: false, defaultTime: () => [0, 0, 0],
    confirmText: 'تأیید', theme: 'light'
})
const emit = defineEmits<{
    (e: 'update:modelValue', value: PersianDateValue | null): void
    (e: 'change', value: PersianDateValue | null): void
    (e: 'open'): void; (e: 'close'): void
}>()
const { today, persianMonthName, dayCountInMonth, dayIndexOfWeek, gregorianToJalali, getDayEvents } = usePersianCalendar()

const isOpen = ref(false)
const currentYear = ref(today.value[0])
const currentMonth = ref(today.value[1])
const selectedValue = ref<PersianDateValue | null>(null)
const draftDate = ref<PersianDate>([...today.value] as PersianDate)
const draftHour = ref(0); const draftMinute = ref(0); const draftSecond = ref(0)
const viewMode = ref<'calendar' | 'month' | 'year'>('calendar')
const yearPageStart = ref(today.value[0] - today.value[0] % 12)
const wrapperRef = ref<HTMLElement | null>(null); const inputRef = ref<HTMLInputElement | null>(null)
const popupRef = ref<HTMLElement | null>(null); const popupPosition = ref<'bottom' | 'top'>('bottom')
const systemTheme = ref<'light' | 'dark'>('light')
const dayNames = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج']

const effectiveMinYear = computed(() => Math.max(1, props.minYear ?? props.from?.[0] ?? today.value[0] - 100))
const effectiveMaxYear = computed(() => Math.max(effectiveMinYear.value, props.maxYear ?? props.to?.[0] ?? today.value[0] + 100))
const years = computed(() => Array.from({ length: 12 }, (_, index) => yearPageStart.value + index))
const hourValues = Array.from({ length: 24 }, (_, hour) => hour)
const minuteValues = getSteppedValues(59, 1)
const secondValues = getSteppedValues(59, 1)
const effectiveFormat = computed(() => props.format || (props.enableTime ? `YYYY/MM/DD HH:mm${props.enableSeconds ? ':ss' : ''}` : 'YYYY/MM/DD'))

const detectSystemTheme = () => {
    if (typeof window === 'undefined') return
    const root = document.documentElement
    systemTheme.value = root.classList.contains('dark') || (!root.classList.contains('light') && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'
}
const currentTheme = computed(() => !props.theme || props.theme === 'auto' ? systemTheme.value : props.theme)
const currentColors = computed(() => ({ ...(currentTheme.value === 'light' ? defaultLightColors : defaultDarkColors), ...(currentTheme.value === 'light' ? props.lightColors : props.darkColors) }))
const getCSSVariables = computed(() => {
    const c = currentColors.value
    return {
        '--input-bg': c.inputBg, '--input-text': c.inputText, '--input-border': c.inputBorder,
        '--input-border-hover': c.inputBorderHover, '--input-border-focus': c.inputBorderFocus,
        '--input-focus-shadow': c.inputFocusShadow, '--icon-color': c.iconColor, '--icon-color-hover': c.iconColorHover,
        '--clear-color': c.clearColor, '--clear-color-hover': c.clearColorHover, '--popup-bg': c.popupBg,
        '--popup-border': c.popupBorder, '--popup-shadow': c.popupShadow, '--nav-btn-bg': c.navBtnBg,
        '--nav-btn-bg-hover': c.navBtnBgHover, '--nav-btn-text': c.navBtnText, '--year-month-text': c.yearMonthText,
        '--quick-btn-bg': c.quickBtnBg, '--quick-btn-bg-hover': c.quickBtnBgHover, '--quick-btn-text': c.quickBtnText,
        '--day-name-text': c.dayNameText, '--day-name-bg': c.dayNameBg, '--day-bg': c.dayBg,
        '--day-text': c.dayText, '--day-bg-hover': c.dayBgHover, '--today-bg': c.todayBg, '--today-text': c.todayText,
        '--selected-bg': c.selectedBg, '--selected-text': c.selectedText, '--friday-text': c.fridayText,
        '--holiday-text': c.holidayText, '--disabled-opacity': c.disabledOpacity, '--event-dot-color': c.eventDotColor,
        '--footer-border-color': c.footerBorderColor, '--footer-text': c.footerText
    }
})

const normalizeValue = (value: Props['modelValue']): PersianDateValue | null => {
    const parsed = parsePersianValue(value)
    return parsed && isValidPersianValue(parsed, dayCountInMonth) ? parsed : null
}
const valuesAreEqual = (left: PersianDateValue | null, right: PersianDateValue | null): boolean =>
    left === right || (!!left && !!right && left.length === right.length && left.every((part, index) => part === right[index]))
const snapToStep = (value: number, step: number, maximum: number): number => {
    const values = getSteppedValues(maximum, step)
    return values.reduce((closest, option) => Math.abs(option - value) < Math.abs(closest - value) ? option : closest, values[0])
}
const syncDraft = (value: PersianDateValue | null) => {
    const base = value ?? ([...today.value] as PersianDate)
    draftDate.value = asPersianDate(base); currentYear.value = base[0]; currentMonth.value = base[1]
    draftHour.value = base[3] ?? props.defaultTime[0] ?? 0
    draftMinute.value = snapToStep(base[4] ?? props.defaultTime[1] ?? 0, 1, 59)
    draftSecond.value = snapToStep(base[5] ?? props.defaultTime[2] ?? 0, 1, 59)
}
watch(() => props.modelValue, value => {
    const normalizedValue = normalizeValue(value)
    if (valuesAreEqual(selectedValue.value, normalizedValue)) return

    selectedValue.value = normalizedValue
    if (!isOpen.value) syncDraft(normalizedValue)
}, { immediate: true, deep: true })

const displayValue = computed(() => selectedValue.value ? formatPersianValue(selectedValue.value, effectiveFormat.value, persianMonthName) : '')
const formattedSelectedDate = computed(() => selectedValue.value ? formatPersianValue(selectedValue.value, 'text', persianMonthName) : '')
const checkIfDisabled = (year: number, month: number, day: number): boolean => {
    const date: PersianDate = [year, month, day]
    return !!(props.from && comparePersianDates(date, props.from) < 0) || !!(props.to && comparePersianDates(date, props.to) > 0)
}
const isMonthDisabled = (year: number, month: number): boolean => {
    if (year < effectiveMinYear.value || year > effectiveMaxYear.value) return true
    const first: PersianDate = [year, month, 1]; const last: PersianDate = [year, month, dayCountInMonth(year, month)]
    return !!(props.from && comparePersianDates(last, props.from) < 0) || !!(props.to && comparePersianDates(first, props.to) > 0)
}
const calendarDays = computed((): CalendarDay[] => {
    const start = dayIndexOfWeek(currentYear.value, currentMonth.value, 1); const count = dayCountInMonth(currentYear.value, currentMonth.value)
    return Array.from({ length: 42 }, (_, index) => {
        const day = index - start + 1
        if (day < 1 || day > count) return { day: 0, display: '', title: '', isToday: false, isSelected: false, isFriday: false, isDisabled: true, weekDay: index % 7 }
        const date: PersianDate = [currentYear.value, currentMonth.value, day]
        return {
            day, display: String(day), title: `${day} ${persianMonthName(currentMonth.value)} ${currentYear.value}`,
            isToday: comparePersianDates(date, today.value) === 0, isSelected: comparePersianDates(date, draftDate.value) === 0,
            isFriday: index % 7 === 6, isDisabled: checkIfDisabled(...date), weekDay: index % 7,
            events: props.showOccasions ? getDayEvents(...date) : undefined
        }
    })
})
const getDayClasses = (day: CalendarDay) => ({ 'calendar-day': true, today: day.isToday, selected: day.isSelected, friday: day.isFriday, disabled: day.isDisabled, empty: day.day === 0, 'has-event': !!day.events && (day.events.persianEvents.length > 0 || day.events.hijriEvents.length > 0) })
const getDayTooltip = (day: CalendarDay): string => !day.events ? day.title : [day.title, ...day.events.persianEvents, ...day.events.hijriEvents].filter(Boolean).join('\n')

const commit = (value: PersianDateValue | null) => {
    selectedValue.value = value ? [...value] as PersianDateValue : null
    emit('update:modelValue', selectedValue.value); emit('change', selectedValue.value)
}
const selectDate = (day: CalendarDay) => {
    if (day.isDisabled || day.day === 0) return
    draftDate.value = [currentYear.value, currentMonth.value, day.day]
    if (!props.enableTime) { commit([...draftDate.value]); closePopup() }
}
const confirmSelection = () => {
    const value = props.enableTime ? withTime(draftDate.value, draftHour.value, draftMinute.value, props.enableSeconds ? draftSecond.value : undefined) : [...draftDate.value] as PersianDate
    commit(value); closePopup()
}
const selectToday = () => {
    draftDate.value = [...today.value] as PersianDate; currentYear.value = today.value[0]; currentMonth.value = today.value[1]; viewMode.value = 'calendar'
    if (!props.enableTime) confirmSelection()
}
const clearDate = () => commit(null)
const setMonthYear = (year: number, month: number) => {
    if (isMonthDisabled(year, month)) return
    currentYear.value = year; currentMonth.value = month
    draftDate.value = clampDay([year, month, draftDate.value[2]], dayCountInMonth); viewMode.value = 'calendar'
}
const changeMonth = (delta: number) => {
    const absolute = currentYear.value * 12 + currentMonth.value - 1 + delta
    setMonthYear(Math.floor(absolute / 12), ((absolute % 12) + 12) % 12 + 1)
}
const handleNextMonth = () => changeMonth(1); const handlePrevMonth = () => changeMonth(-1)
const handleNextYear = () => setMonthYear(currentYear.value + 1, currentMonth.value)
const handlePrevYear = () => setMonthYear(currentYear.value - 1, currentMonth.value)
const openMonthPicker = () => { viewMode.value = viewMode.value === 'month' ? 'calendar' : 'month' }
const openYearPicker = () => { yearPageStart.value = currentYear.value - currentYear.value % 12; viewMode.value = viewMode.value === 'year' ? 'calendar' : 'year' }
const selectYear = (year: number) => {
    if (year < effectiveMinYear.value || year > effectiveMaxYear.value) return
    currentYear.value = year; draftDate.value = clampDay([year, currentMonth.value, draftDate.value[2]], dayCountInMonth); viewMode.value = 'month'
}
const changeYearPage = (delta: number) => { yearPageStart.value = Math.min(Math.max(yearPageStart.value + delta * 12, effectiveMinYear.value - 11), effectiveMaxYear.value) }

const calculatePopupPosition = () => {
    if (!wrapperRef.value) return
    if (props.position !== 'auto') popupPosition.value = props.position
    else { const rect = wrapperRef.value.getBoundingClientRect(); popupPosition.value = window.innerHeight - rect.bottom < 430 && rect.top > window.innerHeight - rect.bottom ? 'top' : 'bottom' }
}
const openPopup = () => {
    if (props.disabled || isOpen.value) return
    syncDraft(selectedValue.value); viewMode.value = 'calendar'; isOpen.value = true; emit('open')
    nextTick(() => { calculatePopupPosition(); popupRef.value?.focus() })
}
const closePopup = () => { if (isOpen.value) { isOpen.value = false; viewMode.value = 'calendar'; emit('close') } }
const togglePopup = () => isOpen.value ? closePopup() : openPopup()
const handleInputClick = () => { if (!props.disabled) togglePopup() }
const handleInputChange = (event: Event) => {
    if (props.readonly) return
    const input = event.target as HTMLInputElement
    const parsed = normalizeValue(input.value)
    if (parsed) { commit(parsed); syncDraft(parsed) }
    else input.value = displayValue.value
}
const handleClickOutside = (event: MouseEvent) => { if (wrapperRef.value && !wrapperRef.value.contains(event.target as Node)) closePopup() }
const focusDay = (day: number) => nextTick(() => popupRef.value?.querySelector<HTMLButtonElement>(`[data-day="${day}"]`)?.focus())
const handleDayKeydown = (event: KeyboardEvent, day: CalendarDay) => {
    const delta = event.key === 'ArrowLeft' ? 1 : event.key === 'ArrowRight' ? -1 : event.key === 'ArrowDown' ? 7 : event.key === 'ArrowUp' ? -7 : 0
    if (!delta) return
    event.preventDefault(); let target = day.day + delta
    if (target < 1) { handlePrevMonth(); target = dayCountInMonth(currentYear.value, currentMonth.value) }
    else if (target > dayCountInMonth(currentYear.value, currentMonth.value)) { handleNextMonth(); target = 1 }
    focusDay(target)
}
type TimeUnit = 'hour' | 'minute' | 'second'
const getTimeOptions = (unit: TimeUnit): number[] => unit === 'hour' ? hourValues : unit === 'minute' ? minuteValues : secondValues
const getTimeValue = (unit: TimeUnit): number => unit === 'hour' ? draftHour.value : unit === 'minute' ? draftMinute.value : draftSecond.value
const setTimeValue = (unit: TimeUnit, value: number) => {
    if (unit === 'hour') draftHour.value = value
    else if (unit === 'minute') draftMinute.value = value
    else draftSecond.value = value
}
const changeTime = (unit: TimeUnit, direction: number) => {
    const options = getTimeOptions(unit)
    const currentIndex = Math.max(0, options.indexOf(getTimeValue(unit)))
    const nextIndex = (currentIndex + direction + options.length) % options.length
    setTimeValue(unit, options[nextIndex])
}
const handleTimeWheel = (event: WheelEvent, unit: TimeUnit) => {
    if (event.deltaY === 0) return
    changeTime(unit, event.deltaY > 0 ? 1 : -1)
}
const getVisibleTimeValues = (unit: TimeUnit) => {
    const options = getTimeOptions(unit)
    const currentIndex = Math.max(0, options.indexOf(getTimeValue(unit)))
    return [-1, 0, 1].map(offset => ({
        value: options[(currentIndex + offset + options.length) % options.length],
        current: offset === 0
    }))
}
const setDate = (date: PersianDateValue | number[] | string | null) => { const value = normalizeValue(date as Props['modelValue']); commit(value); syncDraft(value) }
const setDateFromGregorian = (date: number[] | string) => { const parts = Array.isArray(date) ? date : (date.match(/\d+/g) ?? []).map(Number); if (parts.length >= 3) setDate(gregorianToJalali(parts[0], parts[1], parts[2]) as PersianDate) }
const getSelectedDate = (): PersianDateValue | null => selectedValue.value ? [...selectedValue.value] as PersianDateValue : null

onMounted(() => {
    if (!selectedValue.value) {
        const defaultValue = normalizeValue(props.defaultDate)
        if (defaultValue) { selectedValue.value = defaultValue; syncDraft(defaultValue) }
    }
    detectSystemTheme(); window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener('change', detectSystemTheme)
    document.addEventListener('click', handleClickOutside); window.addEventListener('resize', calculatePopupPosition); window.addEventListener('scroll', calculatePopupPosition, true)
})
onUnmounted(() => {
    window.matchMedia?.('(prefers-color-scheme: dark)').removeEventListener('change', detectSystemTheme)
    document.removeEventListener('click', handleClickOutside); window.removeEventListener('resize', calculatePopupPosition); window.removeEventListener('scroll', calculatePopupPosition, true)
})
defineExpose({ setDate, setDateFromGregorian, getSelectedDate, selectToday, confirmSelection, clearDate, openPopup, closePopup })
</script>

<template>
    <div ref="wrapperRef" class="persian-datepicker-wrapper" dir="rtl" :style="{ fontFamily, ...getCSSVariables }" :class="[`theme-${currentTheme}`]">
        <slot name="input" :displayValue="displayValue" :togglePopup="togglePopup" :clearDate="clearDate" :isOpen="isOpen">
            <div class="datepicker-input-container">
                <slot name="input-field" :displayValue="displayValue" :togglePopup="togglePopup">
                    <input ref="inputRef" class="datepicker-input" type="text" :value="displayValue" :placeholder="placeholder" :disabled="disabled" :readonly="readonly" :aria-expanded="isOpen" aria-haspopup="dialog" @click="handleInputClick" @change="handleInputChange" @keydown.down.prevent="openPopup" />
                </slot>
                <slot name="icon" :togglePopup="togglePopup">
                    <button class="datepicker-icon" type="button" aria-label="باز کردن تقویم" :disabled="disabled" @click.stop="togglePopup"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg></button>
                </slot>
                <slot name="clear-button" :clearDate="clearDate" :displayValue="displayValue"><button v-if="clearable && displayValue" class="datepicker-clear" type="button" aria-label="پاک کردن تاریخ" @click.stop="clearDate">×</button></slot>
            </div>
        </slot>
        <Transition name="datepicker-fade">
            <slot v-if="isOpen" name="popup" :closePopup="closePopup" :selectToday="selectToday" :calendarDays="calendarDays" :selectDate="selectDate" :currentYear="currentYear" :currentMonth="currentMonth" :formattedSelectedDate="formattedSelectedDate">
                <div v-if="isOpen" ref="popupRef" class="datepicker-popup" :class="`position-${popupPosition}`" role="dialog" aria-label="انتخاب تاریخ شمسی" tabindex="-1" @click.stop @keydown.esc.stop="closePopup">
                    <slot name="popup-header" :currentYear="currentYear" :currentMonth="currentMonth" :handleNextYear="handleNextYear" :handlePrevYear="handlePrevYear" :handleNextMonth="handleNextMonth" :handlePrevMonth="handlePrevMonth" :persianMonthName="persianMonthName">
                        <div class="datepicker-header">
                            <button class="nav-btn" type="button" aria-label="ماه بعد" :disabled="isMonthDisabled(currentMonth === 12 ? currentYear + 1 : currentYear, currentMonth === 12 ? 1 : currentMonth + 1)" @click="handleNextMonth"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg></button>
                            <div class="datepicker-period">
                                <slot name="month-selector" :currentMonth="currentMonth" :monthName="persianMonthName(currentMonth)" :handleNextMonth="handleNextMonth" :handlePrevMonth="handlePrevMonth"><button class="period-btn month-display" type="button" :aria-expanded="viewMode === 'month'" @click="openMonthPicker">{{ persianMonthName(currentMonth) }}</button></slot>
                                <slot name="year-selector" :currentYear="currentYear" :handleNextYear="handleNextYear" :handlePrevYear="handlePrevYear"><button class="period-btn year-display" type="button" :aria-expanded="viewMode === 'year'" @click="openYearPicker">{{ currentYear }}</button></slot>
                            </div>
                            <button class="nav-btn" type="button" aria-label="ماه قبل" :disabled="isMonthDisabled(currentMonth === 1 ? currentYear - 1 : currentYear, currentMonth === 1 ? 12 : currentMonth - 1)" @click="handlePrevMonth"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg></button>
                        </div>
                    </slot>
                    <div v-if="viewMode === 'month'" class="selector-panel" role="grid" aria-label="انتخاب ماه">
                        <button v-for="month in 12" :key="month" class="selector-option" :class="{ active: month === currentMonth }" type="button" :disabled="isMonthDisabled(currentYear, month)" @click="setMonthYear(currentYear, month)">{{ persianMonthName(month) }}</button>
                    </div>
                    <div v-else-if="viewMode === 'year'" class="selector-panel year-panel" aria-label="انتخاب سال">
                        <div class="year-pager"><button class="nav-btn" type="button" aria-label="سال‌های بعد" :disabled="yearPageStart + 12 > effectiveMaxYear" @click="changeYearPage(1)">‹</button><span>{{ yearPageStart }}–{{ yearPageStart + 11 }}</span><button class="nav-btn" type="button" aria-label="سال‌های قبل" :disabled="yearPageStart <= effectiveMinYear" @click="changeYearPage(-1)">›</button></div>
                        <div class="year-grid"><button v-for="year in years" :key="year" class="selector-option" :class="{ active: year === currentYear }" type="button" :disabled="year < effectiveMinYear || year > effectiveMaxYear" @click="selectYear(year)">{{ year }}</button></div>
                    </div>
                    <template v-else>
                        <slot name="quick-actions" :selectToday="selectToday" :closePopup="closePopup"><div v-if="showTodayButton || showCloseButton" class="datepicker-quick-actions"><slot name="today-button" :selectToday="selectToday"><button v-if="showTodayButton" class="text-btn" type="button" @click="selectToday">امروز</button></slot><slot name="close-button" :closePopup="closePopup"><button v-if="showCloseButton" class="text-btn" type="button" @click="closePopup">بستن</button></slot></div></slot>
                        <slot name="day-names" :dayNames="dayNames"><div class="datepicker-days-header"><div v-for="(day, index) in dayNames" :key="index" class="day-name">{{ day }}</div></div></slot>
                        <slot name="calendar-grid" :calendarDays="calendarDays" :selectDate="selectDate" :getDayClasses="getDayClasses">
                            <div class="datepicker-days" role="grid" aria-label="روزهای ماه"><template v-for="(day, index) in calendarDays" :key="index"><span v-if="day.day === 0" class="calendar-day empty" aria-hidden="true"/><button v-else :data-day="day.day" :class="getDayClasses(day)" type="button" :disabled="day.isDisabled" :title="showOccasions ? getDayTooltip(day) : day.title" :aria-label="day.title" :aria-selected="day.isSelected" @click="selectDate(day)" @keydown="handleDayKeydown($event, day)"><slot name="day-cell" :day="day" :index="index"><span>{{ day.display }}</span></slot></button></template></div>
                        </slot>
                        <slot v-if="enableTime" name="time-picker" :hour="draftHour" :minute="draftMinute" :second="draftSecond">
                            <fieldset class="time-picker" dir="ltr"><legend class="sr-only">زمان</legend>
                                <div class="time-wheel-field"><span class="time-wheel-label">ساعت</span><div class="time-wheel-column" role="spinbutton" tabindex="0" aria-label="ساعت" aria-valuemin="0" aria-valuemax="23" :aria-valuenow="draftHour" @wheel.prevent="handleTimeWheel($event, 'hour')" @keydown.up.prevent="changeTime('hour', -1)" @keydown.down.prevent="changeTime('hour', 1)"><span v-for="item in getVisibleTimeValues('hour')" :key="item.value" :class="{ current: item.current }">{{ String(item.value).padStart(2, '0') }}</span></div></div>
                                <span class="time-separator" aria-hidden="true">:</span>
                                <div class="time-wheel-field"><span class="time-wheel-label">دقیقه</span><div class="time-wheel-column" role="spinbutton" tabindex="0" aria-label="دقیقه" aria-valuemin="0" aria-valuemax="59" :aria-valuenow="draftMinute" @wheel.prevent="handleTimeWheel($event, 'minute')" @keydown.up.prevent="changeTime('minute', -1)" @keydown.down.prevent="changeTime('minute', 1)"><span v-for="item in getVisibleTimeValues('minute')" :key="item.value" :class="{ current: item.current }">{{ String(item.value).padStart(2, '0') }}</span></div></div>
                                <template v-if="enableSeconds"><span class="time-separator" aria-hidden="true">:</span><div class="time-wheel-field"><span class="time-wheel-label">ثانیه</span><div class="time-wheel-column" role="spinbutton" tabindex="0" aria-label="ثانیه" aria-valuemin="0" aria-valuemax="59" :aria-valuenow="draftSecond" @wheel.prevent="handleTimeWheel($event, 'second')" @keydown.up.prevent="changeTime('second', -1)" @keydown.down.prevent="changeTime('second', 1)"><span v-for="item in getVisibleTimeValues('second')" :key="item.value" :class="{ current: item.current }">{{ String(item.value).padStart(2, '0') }}</span></div></div></template>
                            </fieldset>
                            <button class="confirm-btn" type="button" @click="confirmSelection">{{ confirmText }}</button>
                        </slot>
                        <slot name="popup-footer" :selectedDate="selectedValue" :formattedSelectedDate="formattedSelectedDate"><div v-if="selectedValue" class="datepicker-footer"><slot name="selected-date-text" :formattedDate="formattedSelectedDate"><span>{{ formattedSelectedDate }}</span></slot></div></slot>
                    </template>
                </div>
            </slot>
        </Transition>
    </div>
</template>

<style scoped>
@import "../styles/datepicker.css";
</style>

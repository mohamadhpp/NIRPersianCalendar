<script setup lang="ts">

import { ref, computed, onMounted } from 'vue';
import { usePersianCalendar } from '../composables';
import type { CalendarColorScheme, DateSelection, PersianDate } from '../types';
import { clampDay, comparePersianDates, parsePersianValue } from '../utils/dateTime';

interface CalendarDay
{
    day: number
    display: string
    title: string
    isToday: boolean
    isSelected: boolean
    isFriday: boolean
    isHoliday: boolean
    isDisabled: boolean
    weekDay: number
    events?: { persianEvents: string[], hijriEvents: string[] }
}

interface ColorScheme extends CalendarColorScheme {
    background?: string
    text?: string
    navButton?: string
    navButtonHover?: string
    dayNameBg?: string
    dayNameText?: string
    dayBg?: string
    dayText?: string
    dayHover?: string
    todayBg?: string
    todayText?: string
    selectedBg?: string
    selectedText?: string
    fridayBg?: string
    fridayText?: string
    infoBg?: string
    infoText?: string
    border?: string
    disabledOpacity?: number
}

interface Props
{
    from?: PersianDate | number[]
    to?: PersianDate | number[]
    minYear?: number
    maxYear?: number
    showInfo?: boolean
    showEvents?: boolean
    fontFamily?: string
    defaultDate?: PersianDate | number[] | string | null
    showOccasions?: boolean
    theme?: 'light' | 'dark' | 'auto'
    lightColors?: ColorScheme
    darkColors?: ColorScheme
}

const defaultLightColors: ColorScheme = {
    background: '#f5f5f5',
    text: '#333',
    navButton: '#cccccc',
    navButtonHover: '#b8b8b8',
    dayNameBg: '#e0e0e0',
    dayNameText: '#333',
    dayBg: '#ffffff',
    dayText: '#333',
    dayHover: '#e8e8e8',
    todayBg: 'rgba(76, 79, 255, 0.53)',
    todayText: '#ffffff',
    selectedBg: 'rgba(117, 206, 72, 0.49)',
    selectedText: '#ffffff',
    fridayBg: 'rgba(255, 52, 52, 0.55)',
    fridayText: '#ffffff',
    infoBg: '#ffffff',
    infoText: '#333',
    border: '#ccc',
    disabledOpacity: 0.3
}

const defaultDarkColors: ColorScheme = {
    background: '#2c3e50',
    text: '#ecf0f1',
    navButton: '#34495e',
    navButtonHover: '#1a252f',
    dayNameBg: '#34495e',
    dayNameText: '#ecf0f1',
    dayBg: '#34495e',
    dayText: '#ecf0f1',
    dayHover: '#1a252f',
    todayBg: 'rgba(52, 152, 219, 0.6)',
    todayText: '#ffffff',
    selectedBg: 'rgba(46, 204, 113, 0.6)',
    selectedText: '#ffffff',
    fridayBg: 'rgba(231, 76, 60, 0.6)',
    fridayText: '#ffffff',
    infoBg: '#34495e',
    infoText: '#ecf0f1',
    border: '#2c3e50',
    disabledOpacity: 0.3
}

const props = withDefaults(defineProps<Props>(),
{
    showInfo: true,
    showEvents: true,
    fontFamily: 'Tahoma, sans-serif',
    defaultDate: null,
    showOccasions: true,
    theme: 'light'
})

const emit = defineEmits<
{
    (e: 'select-date', date: DateSelection): void
    (e: 'update-today'): void
}>()

const
{
    today,
    selectedDay: composableSelectedDay,
    persianMonthName,
    getTodayEvents,
    getSelectedDayPersianInfo,
    getSelectedDayHijriInfo,
    getSelectedDayGregorianInfo,
    dayCountInMonth,
    dayIndexOfWeek,
    gregorianToJalali,
    getDayEvents
} = usePersianCalendar()

const selectedDay = ref<PersianDate>([...composableSelectedDay.value] as PersianDate)
const currentEvents = ref(getTodayEvents())
const selectorView = ref<'calendar' | 'month' | 'year'>('calendar')
const yearPageStart = ref(selectedDay.value[0] - selectedDay.value[0] % 12)

const dayNames = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه']

const effectiveMinYear = computed(() => Math.max(1, props.minYear ?? props.from?.[0] ?? today.value[0] - 100))
const effectiveMaxYear = computed(() => Math.max(effectiveMinYear.value, props.maxYear ?? props.to?.[0] ?? today.value[0] + 100))
const selectorYears = computed(() => Array.from({ length: 12 }, (_, index) => yearPageStart.value + index))

const systemTheme = ref<'light' | 'dark'>('light');

const detectSystemTheme = () =>
{
    if (typeof window !== 'undefined' && window.matchMedia)
    {
        systemTheme.value = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
}

const currentTheme = computed(() =>
{
    if (props.theme === 'auto')
        return systemTheme.value;
    return props.theme;
});

const currentColors = computed((): ColorScheme => {
    const isLight = currentTheme.value === 'light'
    const defaultColors = isLight ? defaultLightColors : defaultDarkColors
    const customColors = isLight ? props.lightColors : props.darkColors

    return {
        ...defaultColors,
        ...customColors
    }
})

const getCSSVariables = computed(() => {
    const colors = currentColors.value
    return {
        '--bg-color': colors.background,
        '--text-color': colors.text,
        '--nav-btn-color': colors.navButton,
        '--nav-btn-hover': colors.navButtonHover,
        '--day-name-bg': colors.dayNameBg,
        '--day-name-text': colors.dayNameText,
        '--day-bg': colors.dayBg,
        '--day-text': colors.dayText,
        '--day-hover': colors.dayHover,
        '--today-bg': colors.todayBg,
        '--today-text': colors.todayText,
        '--selected-bg': colors.selectedBg,
        '--selected-text': colors.selectedText,
        '--friday-bg': colors.fridayBg,
        '--friday-text': colors.fridayText,
        '--info-bg': colors.infoBg,
        '--info-text': colors.infoText,
        '--border-color': colors.border,
        '--disabled-opacity': colors.disabledOpacity
    }
})

const initializeDate = () =>
{
    const value = parsePersianValue(props.defaultDate)
    if (value)
        selectedDay.value = clampDay([value[0], value[1], value[2]], dayCountInMonth)
}

const calendarDays = computed((): CalendarDay[] =>
{
    const year = selectedDay.value[0]
    const month = selectedDay.value[1]
    const dayOfWeek = dayIndexOfWeek(year, month, 1)
    const daysCount = dayCountInMonth(year, month)
    const days: CalendarDay[] = []

    let cellCounter = 1

    for (let i = 0; i < 42; i++)
    {
        if (i >= dayOfWeek && cellCounter <= daysCount)
        {
            const isToday = today.value[0] === year &&
            today.value[1] === month &&
            today.value[2] === cellCounter

            const isSelected = selectedDay.value[2] === cellCounter
            const weekDay = (i % 7)
            const isFriday = weekDay === 6
            const isDisabled = checkIfDisabled(year, month, cellCounter)

            const events = props.showOccasions ? getDayEvents(year, month, cellCounter) : undefined

            days.push({
                day: cellCounter,
                display: cellCounter.toString(),
                title: `${dayNames[weekDay]} ${cellCounter} ${persianMonthName(month)} ${year}`,
                isToday,
                isSelected,
                isFriday,
                isHoliday: false,
                isDisabled,
                weekDay,
                events
            })
            cellCounter++
        }
        else
        {
            days.push({
                day: 0,
                display: '',
                title: '',
                isToday: false,
                isSelected: false,
                isFriday: false,
                isHoliday: false,
                isDisabled: true,
                weekDay: i % 7
            })
        }
    }

    return days
})

const checkIfDisabled = (year: number, month: number, day: number): boolean =>
{
    if (props.from)
    {
        const [fromY, fromM, fromD] = props.from;
        if (year < fromY || (year === fromY && month < fromM) || (year === fromY && month === fromM && day < fromD))
        {
            return true;
        }
    }

    if (props.to)
    {
        const [toY, toM, toD] = props.to;
        if (year > toY || (year === toY && month > toM) || (year === toY && month === toM && day > toD))
        {
            return true;
        }
    }

    return false;
}

const getDayClasses = (day: CalendarDay) =>
{
    return {
        'calendar-day': true,
        'today': day.isToday,
        'selected': day.isSelected,
        'friday': day.isFriday,
        'holiday': day.isHoliday,
        'disabled': day.isDisabled,
        'has-event': day.events && (day.events.persianEvents.length > 0 || day.events.hijriEvents.length > 0)
    }
}

const getDayTooltip = (day: CalendarDay): string =>
{
    if (!day.events || day.day === 0)
        return day.title;

    const events: string[] = [day.title];

    if (day.events.persianEvents.length > 0)
    {
        events.push('', '🎉 رویدادهای ایرانی:');
        events.push(...day.events.persianEvents);
    }

    if (day.events.hijriEvents.length > 0)
    {
        events.push('', '🌙 رویدادهای اسلامی:');
        events.push(...day.events.hijriEvents);
    }

    return events.join('\n');
}

const selectDay = (day: CalendarDay) =>
{
    if (day.isDisabled)
        return

    selectedDay.value[2] = day.day
    syncComposableDate()
    currentEvents.value = getDayEvents(selectedDay.value[0], selectedDay.value[1], selectedDay.value[2])

    emit('select-date',
    {
        date: [...selectedDay.value],
        events: currentEvents.value
    })
}

const handleNextMonth = () =>
{
    changeMonth(1)
}

const handlePrevMonth = () =>
{
    changeMonth(-1)
}

const handleNextYear = () =>
{
    setMonthYear(selectedDay.value[0] + 1, selectedDay.value[1])
}

const handlePrevYear = () =>
{
    setMonthYear(selectedDay.value[0] - 1, selectedDay.value[1])
}

const syncComposableDate = () =>
{
    composableSelectedDay.value[0] = selectedDay.value[0]
    composableSelectedDay.value[1] = selectedDay.value[1]
    composableSelectedDay.value[2] = selectedDay.value[2]
}

const isMonthDisabled = (year: number, month: number): boolean =>
{
    if (year < effectiveMinYear.value || year > effectiveMaxYear.value) return true
    const first: PersianDate = [year, month, 1]
    const last: PersianDate = [year, month, dayCountInMonth(year, month)]
    return !!(props.from && comparePersianDates(last, props.from) < 0)
        || !!(props.to && comparePersianDates(first, props.to) > 0)
}

const setMonthYear = (year: number, month: number) =>
{
    if (isMonthDisabled(year, month)) return
    selectedDay.value = clampDay([year, month, selectedDay.value[2]], dayCountInMonth)
    syncComposableDate()
    currentEvents.value = getDayEvents(...selectedDay.value as PersianDate)
    selectorView.value = 'calendar'
}

const changeMonth = (delta: number) =>
{
    const absolute = selectedDay.value[0] * 12 + selectedDay.value[1] - 1 + delta
    setMonthYear(Math.floor(absolute / 12), ((absolute % 12) + 12) % 12 + 1)
}

const openMonthSelector = () => { selectorView.value = selectorView.value === 'month' ? 'calendar' : 'month' }
const openYearSelector = () =>
{
    yearPageStart.value = selectedDay.value[0] - selectedDay.value[0] % 12
    selectorView.value = selectorView.value === 'year' ? 'calendar' : 'year'
}
const selectYear = (year: number) =>
{
    if (year < effectiveMinYear.value || year > effectiveMaxYear.value) return
    selectedDay.value = clampDay([year, selectedDay.value[1], selectedDay.value[2]], dayCountInMonth)
    syncComposableDate()
    selectorView.value = 'month'
}
const changeYearPage = (delta: number) =>
{
    yearPageStart.value = Math.min(Math.max(yearPageStart.value + delta * 12, effectiveMinYear.value - 11), effectiveMaxYear.value)
}

const setDate = (date: number[] | string | null) =>
{
    if (!date)
    {
        selectedDay.value = [...today.value] as PersianDate;
        syncComposableDate()
        currentEvents.value = getTodayEvents()
        return;
    }

    const parsed = parsePersianValue(date)
    if (parsed)
        selectedDay.value = clampDay([parsed[0], parsed[1], parsed[2]], dayCountInMonth)
    syncComposableDate()
    currentEvents.value = getDayEvents(...selectedDay.value as PersianDate)
}

const setDateFromGregorian = (gregorianDate: number[] | string) =>
{
    let gYear: number, gMonth: number, gDay: number;

    if (Array.isArray(gregorianDate))
    {
        [gYear, gMonth, gDay] = gregorianDate;
    }
    else
    {
        const parts = gregorianDate.split(/[\/\-]/).map(Number);
        if (parts.length !== 3) return;
        [gYear, gMonth, gDay] = parts;
    }

    const jalaliDate = gregorianToJalali(gYear, gMonth, gDay);
    setDate(jalaliDate);
}

const getSelectedDate = (): number[] =>
{
    return [...selectedDay.value];
}

const goToToday = () =>
{
    selectedDay.value = [...today.value] as PersianDate;
    syncComposableDate()
    currentEvents.value = getTodayEvents();
}

defineExpose({
    setDate,
    setDateFromGregorian,
    getSelectedDate,
    goToToday
})

onMounted(() =>
{
    initializeDate();
    detectSystemTheme();

    if (typeof window !== 'undefined' && window.matchMedia)
    {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        mediaQuery.addEventListener('change', detectSystemTheme);
    }

    if (!props.defaultDate)
    {
        selectedDay.value = [...today.value] as PersianDate;
    }
    syncComposableDate()
    currentEvents.value = getDayEvents(...selectedDay.value)
})

</script>


<template>

    <div
        class="persian-calendar"
        :style="{ fontFamily: fontFamily, ...getCSSVariables }"
        :class="[`theme-${currentTheme}`]"
    >
        <slot
            name="header"
            :selectedDay="selectedDay"
            :persianMonthName="persianMonthName"
            :handleNextYear="handleNextYear"
            :handlePrevYear="handlePrevYear"
            :handleNextMonth="handleNextMonth"
            :handlePrevMonth="handlePrevMonth"
        >
            <div class="calendar-header">
                <button class="nav-btn icon-btn" type="button" aria-label="ماه بعد"
                        :disabled="isMonthDisabled(selectedDay[1] === 12 ? selectedDay[0] + 1 : selectedDay[0], selectedDay[1] === 12 ? 1 : selectedDay[1] + 1)"
                        @click="handleNextMonth">‹</button>
                <div class="calendar-period">
                    <slot name="month-selector" :month="selectedDay[1]" :monthName="persianMonthName(selectedDay[1])" :handleNextMonth="handleNextMonth" :handlePrevMonth="handlePrevMonth">
                        <button class="period-btn month-display" type="button" :aria-expanded="selectorView === 'month'" @click="openMonthSelector">
                            <slot name="month-display" :month="selectedDay[1]" :monthName="persianMonthName(selectedDay[1])">{{ persianMonthName(selectedDay[1]) }}</slot>
                        </button>
                    </slot>
                    <slot name="year-selector" :year="selectedDay[0]" :handleNextYear="handleNextYear" :handlePrevYear="handlePrevYear">
                        <button class="period-btn year-display" type="button" :aria-expanded="selectorView === 'year'" @click="openYearSelector">
                            <slot name="year-display" :year="selectedDay[0]">{{ selectedDay[0] }}</slot>
                        </button>
                    </slot>
                </div>
                <button class="nav-btn icon-btn" type="button" aria-label="ماه قبل"
                        :disabled="isMonthDisabled(selectedDay[1] === 1 ? selectedDay[0] - 1 : selectedDay[0], selectedDay[1] === 1 ? 12 : selectedDay[1] - 1)"
                        @click="handlePrevMonth">›</button>
            </div>
        </slot>

        <div v-if="selectorView === 'month'" class="calendar-selector-grid" aria-label="انتخاب ماه">
            <button v-for="month in 12" :key="month" class="selector-option" :class="{ active: month === selectedDay[1] }"
                    type="button" :disabled="isMonthDisabled(selectedDay[0], month)" @click="setMonthYear(selectedDay[0], month)">{{ persianMonthName(month) }}</button>
        </div>
        <div v-else-if="selectorView === 'year'" class="calendar-year-selector" aria-label="انتخاب سال">
            <div class="year-pager">
                <button class="nav-btn icon-btn" type="button" :disabled="yearPageStart + 12 > effectiveMaxYear" @click="changeYearPage(1)">‹</button>
                <span>{{ yearPageStart }}–{{ yearPageStart + 11 }}</span>
                <button class="nav-btn icon-btn" type="button" :disabled="yearPageStart <= effectiveMinYear" @click="changeYearPage(-1)">›</button>
            </div>
            <div class="calendar-selector-grid">
                <button v-for="year in selectorYears" :key="year" class="selector-option" :class="{ active: year === selectedDay[0] }"
                        type="button" :disabled="year < effectiveMinYear || year > effectiveMaxYear" @click="selectYear(year)">{{ year }}</button>
            </div>
        </div>

        <slot v-if="selectorView === 'calendar'" name="day-names" :dayNames="dayNames">
            <div class="day-names">
                <div v-for="(day, index) in dayNames" :key="day" class="day-name">
                    <slot name="day-name" :day="day" :index="index">
                        {{ day }}
                    </slot>
                </div>
            </div>
        </slot>

        <slot v-if="selectorView === 'calendar'"
            name="calendar-grid"
            :calendarDays="calendarDays"
            :selectDay="selectDay"
            :getDayClasses="getDayClasses"
        >
            <div class="calendar-days">
                <button
                    v-for="(day, index) in calendarDays"
                    :key="index"
                    :class="getDayClasses(day)"
                    :title="showOccasions ? getDayTooltip(day) : day.title"
                    :disabled="day.isDisabled"
                    type="button"
                    :aria-label="day.title"
                    :aria-selected="day.isSelected"
                    @click="selectDay(day)"
                >
                    <slot
                        name="day-cell"
                        :day="day"
                        :index="index"
                    >
                        <span>
                            {{ day.display }}
                        </span>
                    </slot>
                </button>
            </div>
        </slot>

        <slot
            name="day-info"
            v-if="showInfo"
            :persianInfo="getSelectedDayPersianInfo()"
            :hijriInfo="getSelectedDayHijriInfo()"
            :gregorianInfo="getSelectedDayGregorianInfo()"
            :selectedDay="selectedDay"
        >
            <div class="day-info">
                <slot name="persian-info" :info="getSelectedDayPersianInfo()">
                    <p>
                        {{ getSelectedDayPersianInfo() }}
                    </p>
                </slot>

                <slot name="hijri-info" :info="getSelectedDayHijriInfo()">
                    <p>
                        {{ getSelectedDayHijriInfo() }}
                    </p>
                </slot>

                <slot name="gregorian-info" :info="getSelectedDayGregorianInfo()">
                    <p>
                        {{ getSelectedDayGregorianInfo() }}
                    </p>
                </slot>
            </div>
        </slot>

        <slot
            name="events"
            v-if="showEvents"
            :events="currentEvents"
        >
            <div class="day-events">
                <slot
                    name="persian-events"
                    :events="currentEvents.persianEvents"
                >
                    <div v-if="currentEvents.persianEvents.length" class="event-group">
                        <span v-for="(event, i) in currentEvents.persianEvents" :key="i">
                            <slot name="persian-event" :event="event" :index="i">
                                {{ event }}
                            </slot>
                        </span>
                    </div>
                </slot>

                <slot name="hijri-events"
                      :events="currentEvents.hijriEvents"
                >
                    <div v-if="currentEvents.hijriEvents.length"
                         class="event-group"
                    >
                        <span v-for="(event, i) in currentEvents.hijriEvents"
                              :key="i"
                        >
                            <slot name="hijri-event"
                                  :event="event"
                                  :index="i"
                            >
                                {{ event }}
                            </slot>
                        </span>
                    </div>
                </slot>
            </div>
        </slot>

        <slot name="footer"
              :selectedDay="selectedDay"
              :currentEvents="currentEvents"
        ></slot>
    </div>

</template>

<style scoped>

@import "../styles/calendar.css";

</style>

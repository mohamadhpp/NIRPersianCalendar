export type PersianDate = [year: number, month: number, day: number]

export type PersianDateTime =
    | [year: number, month: number, day: number, hour: number, minute: number]
    | [year: number, month: number, day: number, hour: number, minute: number, second: number]

export type PersianDateValue = PersianDate | PersianDateTime

export interface CalendarEvents
{
    persianEvents: string[]
    hijriEvents: string[]
    officialWorldEvents: string[]
    unofficialWorldEvents: string[]
}

export interface DateSelection
{
    date: PersianDate
    events: CalendarEvents
}

export interface CalendarColorScheme
{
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

export interface DatePickerColorScheme
{
    inputBg?: string
    inputText?: string
    inputBorder?: string
    inputBorderHover?: string
    inputBorderFocus?: string
    inputFocusShadow?: string
    iconColor?: string
    iconColorHover?: string
    clearColor?: string
    clearColorHover?: string
    popupBg?: string
    popupBorder?: string
    popupShadow?: string
    navBtnBg?: string
    navBtnBgHover?: string
    navBtnText?: string
    yearMonthText?: string
    quickBtnBg?: string
    quickBtnBgHover?: string
    quickBtnText?: string
    dayNameText?: string
    dayNameBg?: string
    dayBg?: string
    dayText?: string
    dayBgHover?: string
    todayBg?: string
    todayText?: string
    selectedBg?: string
    selectedText?: string
    fridayText?: string
    holidayText?: string
    disabledOpacity?: number
    eventDotColor?: string
    footerBorderColor?: string
    footerText?: string
}

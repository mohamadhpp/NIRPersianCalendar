import { mount } from '@vue/test-utils'
import PersianCalendar from './PersianCalendar.vue'

describe('PersianCalendar', () =>
{
    it('opens the fast month selector and selects a month', async () =>
    {
        const wrapper = mount(PersianCalendar, { props: { defaultDate: [1405, 2, 3], showInfo: false, showEvents: false, showOccasions: false } })
        await wrapper.get('.month-display').trigger('click')
        expect(wrapper.findAll('.calendar-selector-grid .selector-option')).toHaveLength(12)
        await wrapper.findAll('.calendar-selector-grid .selector-option')[8].trigger('click')
        expect(wrapper.get('.month-display').text()).toContain('آذر')
    })

    it('emits a typed date selection from button-based day cells', async () =>
    {
        const wrapper = mount(PersianCalendar, { props: { defaultDate: [1405, 2, 3], showInfo: false, showEvents: false, showOccasions: false } })
        const day = wrapper.findAll('button.calendar-day').find(button => button.text().trim() === '10')
        expect(day).toBeTruthy()
        await day!.trigger('click')
        expect(wrapper.emitted('select-date')?.at(-1)?.[0]).toMatchObject({ date: [1405, 2, 10] })
    })
})

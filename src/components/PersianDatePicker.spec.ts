import { mount } from '@vue/test-utils'
import PersianDatePicker from './PersianDatePicker.vue'

const open = async (wrapper: ReturnType<typeof mount>) =>
{
    await wrapper.get('input').trigger('click')
}

describe('PersianDatePicker', () =>
{
    it('keeps date-only selection immediate and backward compatible', async () =>
    {
        const wrapper = mount(PersianDatePicker, { props: { modelValue: [1405, 2, 3], showOccasions: false } })
        await open(wrapper)
        await wrapper.get('button[data-day="10"]').trigger('click')

        expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([[1405, 2, 10]])
        expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    })

    it('offers direct month and year selection', async () =>
    {
        const wrapper = mount(PersianDatePicker, { props: { modelValue: [1405, 2, 3], minYear: 1400, maxYear: 1410, showOccasions: false } })
        await open(wrapper)
        await wrapper.get('.month-display').trigger('click')
        expect(wrapper.findAll('.selector-panel .selector-option')).toHaveLength(12)
        await wrapper.findAll('.selector-panel .selector-option')[6].trigger('click')
        expect(wrapper.get('.month-display').text()).toBe('مهر')

        await wrapper.get('.year-display').trigger('click')
        const year1406 = wrapper.findAll('.year-grid .selector-option').find(button => button.text() === '1406')
        expect(year1406).toBeTruthy()
        await year1406!.trigger('click')
        expect(wrapper.find('.selector-panel').exists()).toBe(true)
    })

    it('commits time only after confirmation', async () =>
    {
        const wrapper = mount(PersianDatePicker, {
            props: { modelValue: [1405, 2, 3, 9, 15], enableTime: true, showOccasions: false }
        })
        await open(wrapper)
        await wrapper.get('button[data-day="8"]').trigger('click')
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()

        expect(wrapper.find('.time-picker select').exists()).toBe(false)
        const wheels = wrapper.findAll('.time-wheel-column')
        await wheels[0].trigger('wheel', { deltaY: 100 })
        await wheels[1].trigger('wheel', { deltaY: 100 })
        await wrapper.get('.confirm-btn').trigger('click')

        expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([[1405, 2, 8, 10, 16]])
        expect(wrapper.get('input').element.value).toBe('1405/02/08 10:16')
    })

    it('closes with Escape and exposes accessible controls', async () =>
    {
        const wrapper = mount(PersianDatePicker, { props: { modelValue: [1405, 1, 1], showOccasions: false } })
        await open(wrapper)
        expect(wrapper.get('[role="dialog"]').attributes('aria-label')).toBe('انتخاب تاریخ شمسی')
        await wrapper.get('[role="dialog"]').trigger('keydown', { key: 'Escape' })
        expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    })

    it('accepts typed input when readonly is disabled', async () =>
    {
        const wrapper = mount(PersianDatePicker, { props: { modelValue: null, readonly: false, showOccasions: false } })
        const input = wrapper.get('input')
        await input.setValue('۱۴۰۵/۰۶/۱۲')
        await input.trigger('change')
        expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([[1405, 6, 12]])
    })

    it('synchronizes controlled values without emitting them back to the parent', async () =>
    {
        const wrapper = mount(PersianDatePicker, {
            props: { modelValue: [1403, 2, 1], showOccasions: false }
        })

        await wrapper.setProps({ modelValue: [1403, 2, 1] })
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
        expect(wrapper.get('input').element.value).toBe('1403/02/01')

        await wrapper.setProps({ modelValue: '1404/11/09' })
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
        expect(wrapper.get('input').element.value).toBe('1404/11/09')
    })
})

import './dom-shim'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import SearchableSelect, { type SearchableSelectOption } from '../SearchableSelect.vue'

const sampleOptions: SearchableSelectOption[] = [
  {
    value: 1,
    label: 'Jhonny Chamba',
    subtitle: 'RUC/C.I.: 1725620247',
    meta: 'Consumidor Final • jhonny@deskounta.com',
    avatarText: 'JC',
  },
  {
    value: 2,
    label: 'Importadora Andina',
    subtitle: 'RUC: 1790011223001',
    meta: 'Empresa',
    avatarText: 'IA',
  },
  {
    value: 3,
    label: 'Opción Deshabilitada',
    disabled: true,
  },
]

describe('SearchableSelect', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.useRealTimers()
  })

  it('filtra opciones localmente y emite update:modelValue y change al seleccionar', async () => {
    const wrapper = mount(SearchableSelect, {
      attachTo: document.body,
      props: {
        modelValue: '',
        options: sampleOptions,
        placeholder: 'Seleccionar cliente...',
      },
    })

    await wrapper.find('[role="combobox"]').trigger('click')
    await nextTick()

    const searchInput = wrapper.find('input[role="combobox"]')
    expect(searchInput.exists()).toBe(true)
    await searchInput.setValue('Andina')
    await nextTick()

    const opts = document.body.querySelectorAll('[role="option"]')
    expect(opts.length).toBe(1)
    expect(opts[0]!.textContent).toContain('Importadora Andina')

    await (opts[0] as HTMLElement).click()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([2])
    expect(wrapper.emitted('change')?.[0]).toEqual([2])
    wrapper.unmount()
  })

  it('soporta navegación por teclado (ArrowDown, Enter y Escape)', async () => {
    const wrapper = mount(SearchableSelect, {
      attachTo: document.body,
      props: {
        modelValue: '',
        options: sampleOptions,
      },
    })

    const trigger = wrapper.find('[role="combobox"]')
    await trigger.trigger('keydown', { key: 'ArrowDown' })
    await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).not.toBeNull()

    await wrapper.find('div.relative').trigger('keydown', { key: 'ArrowDown' })
    await wrapper.find('div.relative').trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([2])

    // Reabrir y cerrar con Escape
    await wrapper.find('[role="combobox"]').trigger('click')
    await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).not.toBeNull()
    await wrapper.find('div.relative').trigger('keydown', { key: 'Escape' })
    await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).toBeNull()
    wrapper.unmount()
  })

  it('permite limpiar selección con allowClear y no selecciona opciones disabled', async () => {
    const wrapper = mount(SearchableSelect, {
      attachTo: document.body,
      props: {
        modelValue: 1,
        options: sampleOptions,
        allowClear: true,
      },
    })

    await wrapper.find('[aria-label="Limpiar selección"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([''])

    await wrapper.find('[role="combobox"]').trigger('click')
    await nextTick()
    const opts = document.body.querySelectorAll('[role="option"]')
    await (opts[2] as HTMLElement).click()
    // No debe emitir un nuevo valor para la opción deshabilitada
    expect(wrapper.emitted('update:modelValue')?.length).toBe(1)
    wrapper.unmount()
  })

  it('oculta campo de búsqueda cuando searchable=false y muestra error cuando existe', async () => {
    const wrapper = mount(SearchableSelect, {
      attachTo: document.body,
      props: {
        id: 'iva-select',
        modelValue: 1,
        options: sampleOptions,
        searchable: false,
        error: 'Campo obligatorio',
      },
    })

    expect(wrapper.find('#iva-select').exists()).toBe(true)
    expect(wrapper.text()).toContain('Campo obligatorio')

    await wrapper.find('#iva-select').trigger('click')
    await nextTick()
    expect(wrapper.find('input[role="combobox"]').exists()).toBe(false)
    expect(document.body.querySelectorAll('[role="option"]').length).toBe(3)
    wrapper.unmount()
  })

  it('cierra al hacer clic fuera y soporta búsqueda remota con fetchOptions', async () => {
    vi.useFakeTimers()
    const fetchOptions = vi.fn().mockResolvedValue([
      { value: 99, label: 'Cliente Remoto' },
    ])

    const wrapper = mount(SearchableSelect, {
      attachTo: document.body,
      props: {
        modelValue: '',
        fetchOptions,
      },
    })

    await wrapper.find('[role="combobox"]').trigger('click')
    await nextTick()
    expect(fetchOptions).toHaveBeenCalledWith('')

    const searchInput = wrapper.find('input[role="combobox"]')
    await searchInput.setValue('Remoto')
    vi.advanceTimersByTime(260)
    await nextTick()
    await nextTick()

    expect(fetchOptions).toHaveBeenCalledWith('Remoto')
    expect(document.body.textContent).toContain('Cliente Remoto')

    // Clic fuera cierra el panel
    document.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await nextTick()
    expect(document.body.querySelector('[role="listbox"]')).toBeNull()
    wrapper.unmount()
  })

  it('renderiza slots #header-action, #option y #footer', async () => {
    const wrapper = mount(SearchableSelect, {
      attachTo: document.body,
      props: {
        modelValue: '',
        options: sampleOptions,
      },
      slots: {
        'header-action': '<button type="button" data-test="hdr-btn">+ Nuevo</button>',
        option: '<template #option="{ option }"><span data-test="custom-opt">{{ option.label }}!</span></template>',
        footer: '<button type="button" data-test="ftr-btn">+ Crear</button>',
      },
    })

    await wrapper.find('[role="combobox"]').trigger('click')
    await nextTick()
    await wrapper.find('input[role="combobox"]').setValue('Jhonny')
    await nextTick()

    expect(document.body.querySelector('[data-test="hdr-btn"]')?.textContent).toBe('+ Nuevo')
    expect(document.body.querySelector('[data-test="custom-opt"]')?.textContent).toBe('Jhonny Chamba!')
    expect(document.body.querySelector('[data-test="ftr-btn"]')?.textContent).toBe('+ Crear')
    wrapper.unmount()
  })
})

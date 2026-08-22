import { fileURLToPath } from 'node:url'
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
    alias: {
        'vue-persian-calendar-datepicker': fileURLToPath(new URL('../src/index.ts', import.meta.url))
    },
    devtools: { enabled: false },
    vite: {
        optimizeDeps: {
            exclude: ['vue-persian-calendar-datepicker']
        }
    }
})

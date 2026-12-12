import { createI18n } from 'vue-i18n'
import translations from '@/locales/translations.json'
import translationsEn from '@/locales/translations_en.json'
import { LANGUAGE } from '@/constants/enums.js'
import { LOCALE_STORAGE_KEY } from '@/constants/constants.js'

const savedLocale = localStorage.getItem(LOCALE_STORAGE_KEY)

export const i18n = createI18n({
  legacy: false,
  locale: Object.values(LANGUAGE).includes(savedLocale) ? savedLocale : LANGUAGE.EST,
  fallbackLocale: LANGUAGE.ENG,
  messages: {
    [LANGUAGE.EST]: translations.ee,
    [LANGUAGE.ENG]: translationsEn.en,
  },
})

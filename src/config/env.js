const parsePort = (value, fallback) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const parsePositiveNumber = (value, fallback) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const parseProtocol = (value, fallback) => (value === 'http' || value === 'https' ? value : fallback)

export const DEV_SERVER_PORT = parsePort(import.meta.env.VITE_DEV_SERVER_PORT, 8080)
export const API_PROTOCOL = parseProtocol(import.meta.env.VITE_API_PROTOCOL, 'http')
export const API_HOST = import.meta.env.VITE_API_HOST || '127.0.0.1'
export const API_PORT = parsePort(import.meta.env.VITE_API_PORT, 8000)

export const SESSION_LENGTH_MINUTES = parsePositiveNumber(import.meta.env.VITE_SESSION_LENGTH_MIN, 15)
export const SESSION_REMINDER_BEFORE_END_MINUTES = parsePositiveNumber(import.meta.env.VITE_SESSION_LENGTH_REMINDER_BEFORE_END_MIN, 1)

export const ASSET_MANUAL_REFRESH_MINUTES = parsePositiveNumber(import.meta.env.VITE_ASSET_MANUAL_REFRESH_TIME, 15)
export const FEAR_AND_GREED_INDEX_REFRESH_MINUTES = parsePositiveNumber(import.meta.env.VITE_FEAR_AND_GREED_INDEX_REFRESH_TIME, 10)

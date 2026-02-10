export const normalize = (value) =>
  value.toLowerCase().replace(/[^a-z]/g, '')

export const getBasename = (value) => value.split('/').pop() || value

export const getQueryParts = (value) =>
  value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)

export const sanitizeAgQuery = (value) =>
  value.replace(/[^a-z0-9 ]/gi, '').replace(/\s+/g, ' ').trim()

export const getSearchTerm = (value) => {
  const parts = value.split(',')
  const lastPart = parts[parts.length - 1] ?? ''
  return lastPart.trim()
}

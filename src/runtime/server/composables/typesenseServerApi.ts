import { createError } from 'h3'
import { createTypesenseClients } from '../../utils/clients'

export const useTypesenseServerApi = (url?: string, apiKey?: string) => {
  if (!url || !apiKey) {
    throw createError({
      statusCode: 500,
      message: 'Typesense is not configured: set typesense.url and typesense.apiKey (NUXT_TYPESENSE_URL / NUXT_TYPESENSE_API_KEY).',
    })
  }
  return createTypesenseClients(url, apiKey)
}

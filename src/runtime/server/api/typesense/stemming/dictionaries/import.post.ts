import { readBody } from 'h3'
import { defineTypesenseHandler } from '../../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { stemmingApi }) => {
  const importDictionary = await readBody<{ id?: string, body?: string }>(event)
  return await stemmingApi.importStemmingDictionary({
    id: String(importDictionary?.id || ''),
    body: importDictionary?.body ?? '',
  })
})

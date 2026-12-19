import { defineTypesenseHandler } from '../../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { stemmingApi }) => {
  return await stemmingApi.listStemmingDictionaries()
})

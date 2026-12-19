import { defineTypesenseHandler } from '../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { debugApi }) => {
  return await debugApi.debug()
})

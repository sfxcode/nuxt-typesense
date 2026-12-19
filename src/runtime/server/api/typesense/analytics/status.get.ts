import { defineTypesenseHandler } from '../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { analyticsApi }) => {
  return await analyticsApi.getAnalyticsStatus()
})

import { defineTypesenseHandler } from '../../../composables/typesenseHandler'
import { readModelBody } from '../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event, { analyticsApi }) => {
  const analyticsEvent = await readModelBody(event)
  return await analyticsApi.createAnalyticsEvent({ analyticsEvent })
})

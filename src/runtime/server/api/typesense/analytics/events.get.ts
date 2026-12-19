import { getQuery } from 'h3'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { analyticsApi }) => {
  const query = getQuery(event)
  return await analyticsApi.getAnalyticsEvents({
    userId: String(query.userId || query.user_id || ''),
    name: String(query.name || ''),
    n: Number(query.n || 10),
  })
})

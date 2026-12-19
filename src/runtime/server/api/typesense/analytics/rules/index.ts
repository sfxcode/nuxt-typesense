import { createError, getMethod } from 'h3'
import { defineTypesenseHandler } from '../../../../composables/typesenseHandler'
import { readModelBody } from '../../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event, { analyticsApi }) => {
  switch (getMethod(event)) {
    case 'GET':
      return await analyticsApi.retrieveAnalyticsRules({})
    case 'POST': {
      const createAnalyticsRuleRequest = await readModelBody(event)
      return await analyticsApi.createAnalyticsRule({ createAnalyticsRuleRequest })
    }
    default:
      throw createError({ statusCode: 405, message: 'Method not allowed' })
  }
})

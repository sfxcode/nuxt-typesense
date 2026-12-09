import { useRuntimeConfig } from '#imports'
import { createError, getMethod } from 'h3'
import { useTypesenseServerApi } from '../../../../composables/typesenseServerApi'
import { defineTypesenseHandler } from '../../../../composables/typesenseHandler'
import { readModelBody } from '../../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const { analyticsApi } = useTypesenseServerApi(config.typesense.url, config.typesense.apiKey)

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

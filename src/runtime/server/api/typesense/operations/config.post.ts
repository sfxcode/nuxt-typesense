import { useRuntimeConfig } from '#imports'
import { createError, readBody } from 'h3'
import { useTypesenseServerApi } from '../../../composables/typesenseServerApi'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const { operationsApi } = useTypesenseServerApi(config.typesense.url, config.typesense.apiKey)

  // Typesense names the key `log-slow-requests-time-ms`; the generated model reads `logSlowRequestsTimeMs`
  const body = await readBody<Record<string, number | undefined>>(event)
  const logSlowRequestsTimeMs = body?.logSlowRequestsTimeMs ?? body?.log_slow_requests_time_ms ?? body?.['log-slow-requests-time-ms']
  if (typeof logSlowRequestsTimeMs !== 'number')
    throw createError({ statusCode: 400, message: 'log-slow-requests-time-ms (a number of milliseconds, -1 to disable) is required' })
  const toggleSlowRequestLogRequest = { logSlowRequestsTimeMs }
  return await operationsApi.toggleSlowRequestLog({ toggleSlowRequestLogRequest })
})

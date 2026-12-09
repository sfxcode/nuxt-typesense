import { createError, defineEventHandler, getHeader, isError } from 'h3'
import type { EventHandler, EventHandlerRequest, EventHandlerResponse, H3Event } from 'h3'
import { useRuntimeConfig } from '#imports'
import { useNitroApp } from 'nitropack/runtime'
import { describeTypesenseError } from '../../utils/typesenseErrors'

/** Constant-time string comparison, so the token cannot be guessed by timing responses. */
function safeEqual(a: string, b: string) {
  let diff = a.length ^ b.length
  for (let i = 0; i < Math.max(a.length, b.length); i++)
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0)
  return diff === 0
}

/**
 * Guards every proxy route: checks the optional `typesense.proxyToken` bearer token, then runs the
 * `typesense:authorize` Nitro hook. A hook rejects a request by throwing, e.g. `throw createError({ statusCode: 401 })`.
 */
async function authorize(event: H3Event) {
  const token = useRuntimeConfig(event).typesense?.proxyToken
  if (token) {
    const provided = (getHeader(event, 'authorization') || '').replace(/^Bearer\s+/i, '')
    if (!safeEqual(provided, token))
      throw createError({ statusCode: 401, message: 'Unauthorized' })
  }
  // custom hook name: not part of Nitro's typed hook map
  const callHook = useNitroApp().hooks.callHook as unknown as (name: string, ...args: unknown[]) => Promise<void>
  await callHook('typesense:authorize', event)
}

/** Wraps a handler so requests are authorized and errors from the Typesense client become proper HTTP errors. */
export function defineTypesenseHandler<T extends EventHandlerRequest, D extends EventHandlerResponse>(handler: EventHandler<T, D>) {
  return defineEventHandler<T>(async (event) => {
    try {
      await authorize(event)
      return await handler(event)
    }
    catch (error) {
      if (isError(error))
        throw error
      const info = await describeTypesenseError(error)
      if (info.statusCode >= 500 && info.statusCode !== 502)
        console.error('[nuxt-typesense]', info.cause)
      throw createError(info)
    }
  })
}

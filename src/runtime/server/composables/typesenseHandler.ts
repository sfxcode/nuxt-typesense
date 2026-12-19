import { createError, defineEventHandler, getHeader, isError } from 'h3'
import type { EventHandlerRequest, EventHandlerResponse, H3Event } from 'h3'
import { useRuntimeConfig } from '#imports'
import { useNitroApp } from 'nitropack/runtime'
import { useTypesenseServerApi } from './typesenseServerApi'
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
/** Route metadata passed to `typesense:authorize` hooks as the second argument. */
export interface TypesenseAuthorizeContext {
  /** Matched route pattern, e.g. `/api/typesense/collections/:collectionName`. */
  route: string
  method: string
  params: Record<string, string>
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value)
  }
  catch {
    return value
  }
}

async function authorize(event: H3Event) {
  const token = useRuntimeConfig(event).typesense?.proxyToken
  if (token) {
    const provided = (getHeader(event, 'authorization') || '').replace(/^Bearer\s+/i, '')
    if (!safeEqual(provided, token))
      throw createError({ statusCode: 401, message: 'Unauthorized' })
  }
  // `.` and `..` would let a path parameter climb out of its Typesense endpoint
  const params = (event.context?.params || {}) as Record<string, string>
  for (const value of Object.values(params)) {
    const decoded = safeDecode(String(value))
    if (decoded === '.' || decoded === '..')
      throw createError({ statusCode: 400, message: 'Invalid path parameter' })
  }
  const context: TypesenseAuthorizeContext = {
    route: (event.context?.matchedRoute as { path?: string } | undefined)?.path ?? event.path,
    method: event.method,
    params,
  }
  // custom hook name: not part of Nitro's typed hook map
  const callHook = useNitroApp().hooks.callHook as unknown as (name: string, ...args: unknown[]) => Promise<void>
  await callHook('typesense:authorize', event, context)
}

export type TypesenseClients = ReturnType<typeof useTypesenseServerApi>

type TypesenseHandler<T extends EventHandlerRequest, D extends EventHandlerResponse> = (event: H3Event<T>, api: TypesenseClients) => D | Promise<D>

/**
 * Wraps a handler so requests are authorized and errors from the Typesense client become proper HTTP errors.
 * A handler that declares a second argument receives the Typesense clients built from the runtime config:
 * `defineTypesenseHandler((event, { collectionsApi }) => ...)`.
 */
export function defineTypesenseHandler<T extends EventHandlerRequest, D extends EventHandlerResponse>(handler: TypesenseHandler<T, D>) {
  return defineEventHandler<T>(async (event) => {
    try {
      await authorize(event)
      const fn = handler as TypesenseHandler<T, D>
      if (fn.length < 2)
        return await fn(event, undefined as never)
      const { url, apiKey } = useRuntimeConfig(event).typesense ?? {}
      return await fn(event, useTypesenseServerApi(url, apiKey))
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

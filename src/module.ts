import { addImports, addImportsDir, addServerImportsDir, addServerHandler, createResolver, defineNuxtModule, useLogger } from '@nuxt/kit'
import { join } from 'node:path'
import defu from 'defu'
import { name, version } from '../package.json'
import type { ModuleOptions } from './options'
import { validateTypesenseConfig } from './options'
import { buildOpenApiDocument } from './openapi'
import { verifyClientKey } from './keyCheck'
import type { TypesenseRoute } from './routes'
import { filterTypesenseRoutes, typesenseServerRoutes, unmatchedExcludes } from './routes'

declare module 'nuxt/schema' {
  interface RuntimeConfig {
    typesense: { url: string, apiKey: string, proxyToken?: string, scopedKeyParent?: string, snapshotPath?: string }
  }
  interface PublicRuntimeConfig {
    typesense: { url: string, apiKey: string, clientMode: boolean }
  }
}

declare module 'nitropack/types' {
  interface NitroRuntimeHooks {
    /** Runs before every proxy route. Throw (for example `createError({ statusCode: 401 })`) to reject the request. */
    'typesense:authorize': (
      event: Parameters<NitroRuntimeHooks['request']>[0],
      context: { route: string, method: string, params: Record<string, string> },
    ) => void | Promise<void>
  }
}

export * from './types'
export * from './runtime/api/models'
export type { ModuleOptions }
export { typesenseServerRoutes }

const logger = useLogger('nuxt-typesense')

function registerTypesenseRoutes(routes: TypesenseRoute[], resolver: ReturnType<typeof createResolver>) {
  routes.forEach(({ route, method, handler }) => {
    addServerHandler({
      route,
      ...(method && { method }),
      handler: resolver.resolve(handler),
    })
  })
}

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: name,
    version: version,
    configKey: 'typesense',
    compatibility: { nuxt: '>=4.0.0' },
  },
  async setup(options, nuxt) {
    const { warnings, errors } = validateTypesenseConfig(options)

    warnings.forEach(message => logger.warn(message))
    if (errors.length)
      throw new Error(`[nuxt-typesense] ${errors.join(' ')}`)

    if (options.clientMode && options.validateClientKey !== false && options.url && options.apiKey) {
      // only dev restarts reuse a recent clean result; builds always probe
      const probe = await verifyClientKey(options.url, options.apiKey, {
        cacheFile: nuxt.options.dev ? join(nuxt.options.buildDir, 'cache', 'nuxt-typesense-key-check.json') : undefined,
      })
      probe.warnings.forEach(message => logger.warn(message))
      if (probe.errors.length)
        throw new Error(`[nuxt-typesense] ${probe.errors.join(' ')}`)
    }

    if (options.clientMode) {
      nuxt.options.runtimeConfig.public.typesense = defu(nuxt.options.runtimeConfig.public.typesense,
        {
          // '' (not undefined) so NUXT_PUBLIC_TYPESENSE_URL / _API_KEY can set them at runtime
          url: options.url ?? '',
          apiKey: options.apiKey ?? '',
          clientMode: options.clientMode,
        },
      )
    }
    else {
      nuxt.options.runtimeConfig.typesense = defu(nuxt.options.runtimeConfig.typesense,
        {
          // '' (not undefined) so NUXT_TYPESENSE_URL / NUXT_TYPESENSE_API_KEY can set them at runtime
          url: options.url ?? '',
          apiKey: options.apiKey ?? '',
          scopedKeyParent: options.scopedKeyParent ?? '',
          // always present, so NUXT_TYPESENSE_PROXY_TOKEN can set it at runtime even when the option is not
          proxyToken: options.proxyToken ?? '',
          // private: only the configured directory is ever used for snapshots, never a caller-supplied path
          snapshotPath: options.snapshotPath ?? '',
        },
      )
    }

    const resolver = createResolver(import.meta.url)

    if (options.clientMode)
      addImportsDir(resolver.resolve('./runtime/composables'))
    else {
      addImports({ name: 'useTypesenseProxy', from: resolver.resolve('./runtime/composables/typesenseProxy') })
      addServerImportsDir(resolver.resolve('./runtime/server/composables'))
    }

    // Client mode has no server-side config (the proxy would have no url/apiKey), so don't register routes that cannot work.
    if (options.clientMode) {
      logger.info('Client mode: proxy routes are not registered')
      return
    }

    unmatchedExcludes(typesenseServerRoutes, options.routes?.exclude)
      .forEach(prefix => logger.warn(`routes.exclude \`${prefix}\` matches no proxy route; check for a typo.`))

    const hasProxyToken = !!(options.proxyToken || process.env.NUXT_TYPESENSE_PROXY_TOKEN)
    const readOnly = !!options.routes?.readOnly
    let routeOptions = options.routes
    if (!readOnly && !hasProxyToken) {
      if (options.unsafeAllowPublic) {
        logger.warn('`unsafeAllowPublic` is enabled without a `proxyToken`: all proxy routes use the server API key and are public unless a `typesense:authorize` hook rejects requests.')
      }
      else {
        routeOptions = { ...options.routes, readOnly: true }
        logger.warn('No `proxyToken` and `routes.readOnly` is off: registering only the read-only proxy routes, so write and admin routes are not exposed. '
          + 'Set `proxyToken` (or NUXT_TYPESENSE_PROXY_TOKEN) to register all routes, or set `unsafeAllowPublic: true` if a `typesense:authorize` hook protects them.')
      }
    }

    const routes = filterTypesenseRoutes(typesenseServerRoutes, routeOptions)
    registerTypesenseRoutes(routes, resolver)

    if (options.openAPI) {
      const { path = '/api/typesense/openapi.json', ...info } = options.openAPI === true ? {} : options.openAPI
      const document = buildOpenApiDocument(routes, { version, secured: !!(options.proxyToken || process.env.NUXT_TYPESENSE_PROXY_TOKEN), ...info })

      nuxt.hook('nitro:config', (nitroConfig) => {
        nitroConfig.virtual ||= {}
        nitroConfig.virtual['#typesense/openapi'] = () => `export default ${JSON.stringify(document)}`
      })
      addServerHandler({ route: path, method: 'get', handler: resolver.resolve('./runtime/server/openapi.get') })
    }

    logger.success('Typesense routes registered')
  },
})

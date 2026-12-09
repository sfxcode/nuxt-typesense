import { addImportsDir, addServerImportsDir, addServerHandler, createResolver, defineNuxtModule, useLogger } from '@nuxt/kit'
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
    typesense: { url: string, apiKey: string, proxyToken?: string }
  }
  interface PublicRuntimeConfig {
    typesense: { url: string, apiKey: string, clientMode: boolean }
  }
}

declare module 'nitropack/types' {
  interface NitroRuntimeHooks {
    /** Runs before every proxy route. Throw (for example `createError({ statusCode: 401 })`) to reject the request. */
    'typesense:authorize': (event: Parameters<NitroRuntimeHooks['request']>[0]) => void | Promise<void>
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
          url: options.url,
          apiKey: options.apiKey,
          clientMode: options.clientMode,
        },
      )
    }
    else {
      nuxt.options.runtimeConfig.typesense = defu(nuxt.options.runtimeConfig.typesense,
        {
          url: options.url,
          apiKey: options.apiKey,
          // always present, so NUXT_TYPESENSE_PROXY_TOKEN can set it at runtime even when the option is not
          proxyToken: options.proxyToken ?? '',
        },
      )
    }

    const resolver = createResolver(import.meta.url)

    if (options.clientMode)
      addImportsDir(resolver.resolve('./runtime/composables'))
    else {
      addServerImportsDir(resolver.resolve('./runtime/server/composables'))
    }

    // Client mode has no server-side config (the proxy would have no url/apiKey), so don't register routes that cannot work.
    if (options.clientMode) {
      logger.info('Client mode: proxy routes are not registered')
      return
    }

    unmatchedExcludes(typesenseServerRoutes, options.routes?.exclude)
      .forEach(prefix => logger.warn(`routes.exclude \`${prefix}\` matches no proxy route; check for a typo.`))

    const routes = filterTypesenseRoutes(typesenseServerRoutes, options.routes)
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

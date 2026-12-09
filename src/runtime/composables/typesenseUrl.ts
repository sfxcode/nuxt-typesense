import { useRuntimeConfig } from '#app'

export const useTypesenseUrl = (): string => {
  const url = useRuntimeConfig().public.typesense?.url
  if (!url)
    throw new Error('[nuxt-typesense] No Typesense url: enable `clientMode` and set `typesense.url` (NUXT_PUBLIC_TYPESENSE_URL) to use the browser composables.')
  return url
}

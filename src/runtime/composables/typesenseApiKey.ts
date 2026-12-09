import { useRuntimeConfig } from '#app'

export const useTypesenseApiKey = (): string => {
  const apiKey = useRuntimeConfig().public.typesense?.apiKey
  if (!apiKey)
    throw new Error('[nuxt-typesense] No Typesense api key: enable `clientMode` and set a search-only `typesense.apiKey` (NUXT_PUBLIC_TYPESENSE_API_KEY) to use the browser composables.')
  return apiKey
}

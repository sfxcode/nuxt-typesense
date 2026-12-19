import { toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { useAsyncData } from '#app'
import type { SearchParameters } from '../api/models'
import { searchCacheKey } from '../utils/search'
import { useTypesenseDocuments } from './typesenseDocuments'
import type { TypedSearchResult } from './typesenseDocuments'

/**
 * SSR-friendly reactive search built on `useAsyncData`: runs on the server, hydrates on the client and
 * re-runs whenever the collection or parameters change.
 *
 * @example
 * const q = ref('')
 * const { data, status } = useTypesenseSearch<Product>('products', () => ({ q: q.value || '*', queryBy: 'name' }))
 */
export function useTypesenseSearch<T = Record<string, unknown>>(
  collection: MaybeRefOrGetter<string>,
  parameters: MaybeRefOrGetter<SearchParameters>,
  options: { immediate?: boolean, key?: string } = {},
) {
  const { searchDocuments } = useTypesenseDocuments()

  // a reactive key makes Nuxt refetch whenever the collection or parameters change
  return useAsyncData<TypedSearchResult<T>>(
    () => options.key ?? searchCacheKey(toValue(collection), toValue(parameters)),
    () => searchDocuments<T>(toValue(collection), toValue(parameters)),
    {
      immediate: options.immediate,
      // a custom key is static, so watch the inputs explicitly (the default key already changes with them)
      ...(options.key && { watch: [() => toValue(collection), () => toValue(parameters)] }),
    },
  )
}

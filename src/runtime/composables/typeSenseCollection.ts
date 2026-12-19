import type { TypesenseCollectionInfo } from '../model/TypesenseCollectionInfo'

export const collectionsUnsupportedMessage = '[nuxt-typesense] useTypesenseCollections is not supported in client mode: it needs GET /collections, which a search-only key cannot call '
  + '(and the build-time key check rejects keys that can). Use server mode and call GET /api/typesense/collections instead.'

/**
 * @deprecated Not usable: composables are only registered in client mode, where a search-only key cannot list collections.
 * It throws a descriptive error; use the server route `GET /api/typesense/collections` instead.
 */
export const useTypesenseCollections = (): { collectionInfos: () => Promise<TypesenseCollectionInfo[]> } => {
  throw new Error(collectionsUnsupportedMessage)
}

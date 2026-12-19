import type { SearchParameters, SearchResult, SearchResultHit, MultiSearchParameters, MultiSearchSearchesParameter } from '../api/models'
import type { VectorQueryOptions } from '../utils/search'
import { conversationalSearchParameters, normalizeMultiSearchSearches, normalizeSearchParameters, semanticSearchParameters, vectorSearchParameters } from '../utils/search'
import { useTypesenseApi } from './typesenseApi'

/** A search result whose hit documents are typed as `T`. */
export type TypedSearchResult<T> = Omit<SearchResult, 'hits'> & {
  hits?: Array<Omit<SearchResultHit, 'document'> & { document: T }>
}

export const useTypesenseDocuments = () => {
  const { documentsApi } = useTypesenseApi()

  /** @deprecated `T` is the whole result and is only cast, not checked. Use `searchDocuments<T>`, where `T` is the document type. */
  async function searchCollection<T = object>(collectionName: string, searchParameters: SearchParameters) {
    return await documentsApi.searchCollection({
      collectionName,
      searchParameters: normalizeSearchParameters(searchParameters),
    }) as Promise<T>
  }

  /** Like `searchCollection`, but typed: `T` is the document type and the result is a `TypedSearchResult<T>`. */
  async function searchDocuments<T = Record<string, unknown>>(collectionName: string, searchParameters: SearchParameters) {
    return await documentsApi.searchCollection({ collectionName, searchParameters: normalizeSearchParameters(searchParameters) }) as unknown as TypedSearchResult<T>
  }

  /** Nearest-neighbour search on a vector field. */
  function vectorSearch<T = Record<string, unknown>>(collectionName: string, field: string, vector: number[], options?: VectorQueryOptions, extra?: Partial<SearchParameters>) {
    return searchDocuments<T>(collectionName, vectorSearchParameters(field, vector, options, extra))
  }

  /** Semantic search (Typesense embeds `q`); include text fields in `queryBy` for hybrid search. */
  function semanticSearch<T = Record<string, unknown>>(collectionName: string, q: string, queryBy: string | string[], extra?: Partial<SearchParameters>) {
    return searchDocuments<T>(collectionName, semanticSearchParameters(q, queryBy, extra))
  }

  /** Conversational search (RAG) with a configured conversation model. */
  function conversationalSearch<T = Record<string, unknown>>(collectionName: string, q: string, queryBy: string | string[], conversation: { modelId: string, conversationId?: string }, extra?: Partial<SearchParameters>) {
    return searchDocuments<T>(collectionName, conversationalSearchParameters(q, queryBy, conversation, extra))
  }

  async function multiSearch(multiSearchParameters: MultiSearchParameters, searches?: MultiSearchSearchesParameter) {
    return await documentsApi.multiSearch({
      multiSearchParameters: normalizeSearchParameters(multiSearchParameters),
      multiSearchSearchesParameter: normalizeMultiSearchSearches(searches),
    })
  }

  return {
    searchCollection,
    searchDocuments,
    vectorSearch,
    semanticSearch,
    conversationalSearch,
    multiSearch,
  }
}

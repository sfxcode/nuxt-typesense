import { createError, getRouterParam, readBody } from 'h3'
import type { SearchParameters } from '../../../../../api/models'
import { defineTypesenseHandler } from '../../../../composables/typesenseHandler'
import { buildScopedKey } from '../../../../../utils/scopedKey'

/**
 * @deprecated The parent key travels in the URL (and ends up in logs). Build scoped keys on the server with
 * `generateScopedKey(event, params)`, which reads the parent key from private runtime config.
 */
export default defineTypesenseHandler(async (event) => {
  const keyIdParam = getRouterParam(event, 'key')
  if (!keyIdParam) {
    throw createError({
      statusCode: 400,
      message: 'Key ID is required',
    })
  }

  const searchParameters = await readBody<Partial<SearchParameters>>(event)
  // snake_case: Typesense ignores camelCase keys such as `filterBy`, which would leave the key unrestricted
  return buildScopedKey(keyIdParam, searchParameters ?? {})
})

import { createError } from 'h3'
import type { H3Event } from 'h3'
import { useRuntimeConfig } from '#imports'
import type { SearchParameters } from '../../api/models'
import { buildScopedKey } from '../../utils/scopedKey'

/**
 * Builds a scoped search key on the server from the parent search key in private runtime config
 * (`typesense.scopedKeyParent` / `NUXT_TYPESENSE_SCOPED_KEY_PARENT`), so the parent key never travels in a URL.
 * Call it from your own route after you authenticated the user and decided the restrictions,
 * for example `generateScopedKey(event, { filterBy: `tenant_id:=${user.tenantId}`, expiresAt })`.
 * Both camelCase and snake_case parameter names work.
 */
export function generateScopedKey(event: H3Event, params: Partial<SearchParameters> & { expires_at?: number } = {}) {
  const parentKey = useRuntimeConfig(event).typesense?.scopedKeyParent
  if (!parentKey) {
    throw createError({
      statusCode: 500,
      message: 'Scoped keys are not configured: set typesense.scopedKeyParent (NUXT_TYPESENSE_SCOPED_KEY_PARENT) to a search key.',
    })
  }
  return buildScopedKey(parentKey, params)
}

import { useRuntimeConfig } from '#imports'
import { createError } from 'h3'
import { useTypesenseServerApi } from '../../../composables/typesenseServerApi'
import { defineTypesenseHandler } from '../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const { operationsApi } = useTypesenseServerApi(config.typesense.url, config.typesense.apiKey)

  // the target directory is server configuration only; a request body must never choose where Typesense writes
  const snapshotPath = config.typesense.snapshotPath
  if (!snapshotPath)
    throw createError({ statusCode: 400, message: 'Snapshots are disabled: set the `snapshotPath` module option (or NUXT_TYPESENSE_SNAPSHOT_PATH).' })

  return await operationsApi.takeSnapshot({ snapshotPath })
})

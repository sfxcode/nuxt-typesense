import { defineTypesenseHandler } from '../../../composables/typesenseHandler'

export default defineTypesenseHandler(async (event, { stopwordsApi }) => {
  return await stopwordsApi.retrieveStopwordsSets()
})

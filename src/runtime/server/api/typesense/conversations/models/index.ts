import { createError, getMethod } from 'h3'
import { defineTypesenseHandler } from '../../../../composables/typesenseHandler'
import { readModelBody } from '../../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event, { conversationsApi }) => {
  switch (getMethod(event)) {
    case 'GET':
      return await conversationsApi.retrieveAllConversationModels()
    case 'POST': {
      const conversationModelCreateSchema = await readModelBody(event)
      return await conversationsApi.createConversationModel({ conversationModelCreateSchema })
    }
    default:
      throw createError({ statusCode: 405, message: 'Method not allowed' })
  }
})

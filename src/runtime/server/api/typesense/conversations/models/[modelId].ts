import { createError, getMethod, getRouterParam } from 'h3'
import { defineTypesenseHandler } from '../../../../composables/typesenseHandler'
import { readModelBody } from '../../../../composables/typesenseBody'

export default defineTypesenseHandler(async (event, { conversationsApi }) => {
  const modelId = getRouterParam(event, 'modelId')
  if (!modelId) {
    throw createError({ statusCode: 400, message: 'Model ID is required' })
  }

  switch (getMethod(event)) {
    case 'GET':
      return await conversationsApi.retrieveConversationModel({ modelId })
    case 'PUT': {
      const conversationModelUpdateSchema = await readModelBody(event)
      return await conversationsApi.updateConversationModel({ modelId, conversationModelUpdateSchema })
    }
    case 'DELETE':
      return await conversationsApi.deleteConversationModel({ modelId })
    default:
      throw createError({ statusCode: 405, message: 'Method not allowed' })
  }
})

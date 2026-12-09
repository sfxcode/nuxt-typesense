// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- the virtual module is declared next to this file
/// <reference path="./openapi-virtual.d.ts" />
import { defineTypesenseHandler } from './composables/typesenseHandler'
import document from '#typesense/openapi'

// goes through defineTypesenseHandler so proxyToken and the typesense:authorize hook protect it like the other routes
export default defineTypesenseHandler(() => document)

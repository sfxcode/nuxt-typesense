
# FieldEmbedModelConfigServiceAccount

GCP service account credentials, used instead of `access_token`, `refresh_token`, `client_id` and `client_secret`. 

## Properties

Name | Type
------------ | -------------
`clientEmail` | string
`privateKey` | string
`tokenUri` | string

## Example

```typescript
import type { FieldEmbedModelConfigServiceAccount } from ''

// TODO: Update the object below with actual values
const example = {
  "clientEmail": null,
  "privateKey": null,
  "tokenUri": null,
} satisfies FieldEmbedModelConfigServiceAccount

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as FieldEmbedModelConfigServiceAccount
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)



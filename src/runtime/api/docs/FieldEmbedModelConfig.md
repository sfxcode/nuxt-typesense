
# FieldEmbedModelConfig


## Properties

Name | Type
------------ | -------------
`modelName` | string
`apiKey` | string
`url` | string
`accessToken` | string
`refreshToken` | string
`clientId` | string
`clientSecret` | string
`projectId` | string
`region` | string
`serviceAccount` | [FieldEmbedModelConfigServiceAccount](FieldEmbedModelConfigServiceAccount.md)
`documentTask` | string
`queryTask` | string
`indexingPrefix` | string
`queryPrefix` | string

## Example

```typescript
import type { FieldEmbedModelConfig } from ''

// TODO: Update the object below with actual values
const example = {
  "modelName": null,
  "apiKey": null,
  "url": null,
  "accessToken": null,
  "refreshToken": null,
  "clientId": null,
  "clientSecret": null,
  "projectId": null,
  "region": null,
  "serviceAccount": null,
  "documentTask": null,
  "queryTask": null,
  "indexingPrefix": null,
  "queryPrefix": null,
} satisfies FieldEmbedModelConfig

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as FieldEmbedModelConfig
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)



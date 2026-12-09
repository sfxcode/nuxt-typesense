
# CurationRule


## Properties

Name | Type
------------ | -------------
`tags` | Array&lt;string&gt;
`query` | string
`match` | string
`filterBy` | string
`synonyms` | boolean
`stem` | boolean
`stemmingDictionary` | string

## Example

```typescript
import type { CurationRule } from ''

// TODO: Update the object below with actual values
const example = {
  "tags": null,
  "query": null,
  "match": null,
  "filterBy": null,
  "synonyms": null,
  "stem": null,
  "stemmingDictionary": null,
} satisfies CurationRule

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as CurationRule
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)



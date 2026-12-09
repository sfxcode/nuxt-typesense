
# CurationItemCreateSchemaDiversity

Diversifies the top hits of search queries that match the curation rule, by penalising hits similar to those ranked above them. An empty object turns diversification off. The search param `diversity_lambda` tunes it. 

## Properties

Name | Type
------------ | -------------
`similarityMetric` | [Array&lt;CurationItemCreateSchemaDiversitySimilarityMetricInner&gt;](CurationItemCreateSchemaDiversitySimilarityMetricInner.md)

## Example

```typescript
import type { CurationItemCreateSchemaDiversity } from ''

// TODO: Update the object below with actual values
const example = {
  "similarityMetric": null,
} satisfies CurationItemCreateSchemaDiversity

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as CurationItemCreateSchemaDiversity
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)



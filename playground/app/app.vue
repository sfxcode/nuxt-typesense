<script setup lang="ts">
const route = useRoute()
const titles: Record<string, string> = {
  '/': 'Overview',
  '/search': 'Product search',
  '/presets': 'Search presets',
  '/tuning': 'Synonyms and stopwords',
  '/curation': 'Curation',
  '/collections': 'Collections',
  '/aliases': 'Aliases',
  '/stemming': 'Stemming',
  '/analytics': 'Analytics',
  '/keys': 'API keys',
  '/models': 'AI models',
  '/operations': 'Operations',
  '/info': 'Info and configuration',
  '/openapi': 'OpenAPI',
  '/examples': 'Examples',
}

useHead({
  title: () => titles[route.path] ?? 'Playground',
  titleTemplate: '%s - Nuxt Typesense',
  htmlAttrs: {
    class: 'bg-white',
  },
  link: [{ rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' }],
})
</script>

<template>
  <UApp>
    <NuxtLayout>
      <UMain class="relative">
        <NuxtPage />
      </UMain>
    </NuxtLayout>
  </UApp>
</template>

<script setup lang="ts">
const { header } = useAppConfig()
const title = header.title
</script>

<template>
  <UHeader>
    <template #left>
      <NuxtLink
        to="/"
        class="flex items-center gap-2 text-primary font-bold"
      >
        <img
          src="/logo.svg"
          alt=""
          class="size-7"
        >
        {{ title }}
      </NuxtLink>
    </template>

    <template #right>
      <ColorModeButton />

      <UButton
        to="https://github.com/sfxcode/nuxt-typesense"
        target="_blank"
        icon="i-simple-icons-github"
        aria-label="GitHub"
        color="neutral"
        variant="ghost"
      />
    </template>
  </UHeader>
</template>

<style scoped>

</style>

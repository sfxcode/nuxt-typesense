<script setup>
// The test-data panel writes collections, which the read-only public demo does not register.
const { publicDemo } = useRuntimeConfig().public
</script>

<template>
  <div class="space-y-4 mt-4">
    <TypesenseNavigation />

    <div
      class="grid-cols-1 md:grid-cols-2 gap-4 grid"
    >
      <TypesenseStatus />
      <TypesenseTestData v-if="!publicDemo" />
    </div>
  </div>
</template>

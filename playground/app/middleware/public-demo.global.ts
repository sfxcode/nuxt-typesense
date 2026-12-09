// On the public demo only pages that work with the read-only key are reachable.
const publicPaths = ['/', '/search', '/collections', '/examples']

export default defineNuxtRouteMiddleware((to) => {
  // API routes that are not registered on the demo should answer 404, not redirect to the home page
  if (to.path.startsWith('/api/'))
    return
  if (useRuntimeConfig().public.publicDemo && !publicPaths.includes(to.path))
    return navigateTo('/', { redirectCode: 302 })
})

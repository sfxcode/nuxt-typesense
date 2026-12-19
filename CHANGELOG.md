
## v2.0.1

[compare changes](https://github.com/sfxcode/nuxt-typesense/compare/v2.0.0...v2.0.1)

### 🩹 Fixes

- **playground:** Hide demo pages that need removed read routes ([8ad1248](https://github.com/sfxcode/nuxt-typesense/commit/8ad1248))

### 💅 Refactors

- **server:** Inject clients into route handlers ([167fd23](https://github.com/sfxcode/nuxt-typesense/commit/167fd23))

### ✅ Tests

- Cover browser composables ([a54dce2](https://github.com/sfxcode/nuxt-typesense/commit/a54dce2))

### 🤖 CI

- Bump github actions to node 24 versions ([6fb7138](https://github.com/sfxcode/nuxt-typesense/commit/6fb7138))
- Pin github actions by commit sha ([131f1bb](https://github.com/sfxcode/nuxt-typesense/commit/131f1bb))
- Add dependabot for github actions ([8790675](https://github.com/sfxcode/nuxt-typesense/commit/8790675))
- Add dependabot for npm dependencies ([c175705](https://github.com/sfxcode/nuxt-typesense/commit/c175705))
- Group npm dependabot updates ([2f83599](https://github.com/sfxcode/nuxt-typesense/commit/2f83599))

### ❤️ Contributors

- Sfxcode ([@sfxcode](https://github.com/sfxcode))

## v2.0.0

[compare changes](https://github.com/sfxcode/nuxt-typesense/compare/v1.5.0...v2.0.0)

### 🚀 Enhancements

- **security:** ⚠️  Secure proxy routes by default and fix snapshot path ([985252f](https://github.com/sfxcode/nuxt-typesense/commit/985252f))
- Add proxy composable, hook route metadata and minor hardening ([597ff45](https://github.com/sfxcode/nuxt-typesense/commit/597ff45))
- ⚠️  Prepare v2 by removing legacy routes and tightening readOnly ([ba5cdf5](https://github.com/sfxcode/nuxt-typesense/commit/ba5cdf5))

### 🩹 Fixes

- **security:** ⚠️  Harden scoped keys, readOnly routes and multi-search ([d357ba1](https://github.com/sfxcode/nuxt-typesense/commit/d357ba1))
- Make typecheck pass and prepare types before release ([146bd73](https://github.com/sfxcode/nuxt-typesense/commit/146bd73))

### 🏡 Chore

- Update devDependencies to latest versions ([a16e9e0](https://github.com/sfxcode/nuxt-typesense/commit/a16e9e0))

### 🤖 CI

- Publish via npm trusted publishing ([b8a12a1](https://github.com/sfxcode/nuxt-typesense/commit/b8a12a1))

#### ⚠️ Breaking Changes

- **security:** ⚠️  Secure proxy routes by default and fix snapshot path ([985252f](https://github.com/sfxcode/nuxt-typesense/commit/985252f))
- ⚠️  Prepare v2 by removing legacy routes and tightening readOnly ([ba5cdf5](https://github.com/sfxcode/nuxt-typesense/commit/ba5cdf5))
- **security:** ⚠️  Harden scoped keys, readOnly routes and multi-search ([d357ba1](https://github.com/sfxcode/nuxt-typesense/commit/d357ba1))

### ❤️ Contributors

- Sfxcode ([@sfxcode](https://github.com/sfxcode))

## v1.5.0

[compare changes](https://github.com/sfxcode/nuxt-typesense/compare/v1.4.1...v1.5.0)

### 🚀 Enhancements

- Update app header title and description; change GitHub link ([1aa7010](https://github.com/sfxcode/nuxt-typesense/commit/1aa7010))
- Hide write-only demo pages on the public playground ([cfe29ac](https://github.com/sfxcode/nuxt-typesense/commit/cfe29ac))
- **server:** Add proxy authorization and client key validation ([8ad9e5f](https://github.com/sfxcode/nuxt-typesense/commit/8ad9e5f))
- **search:** Add vector, semantic and reactive search helpers ([62b64fe](https://github.com/sfxcode/nuxt-typesense/commit/62b64fe))
- **openapi:** Document proxy routes with real Typesense schemas ([0c49105](https://github.com/sfxcode/nuxt-typesense/commit/0c49105))
- **routes:** ⚠️  Make readOnly an allowlist and warn on unmatched excludes ([82937e7](https://github.com/sfxcode/nuxt-typesense/commit/82937e7))
- **options:** Probe write permissions of client keys and cache clean results in dev ([b5e13e6](https://github.com/sfxcode/nuxt-typesense/commit/b5e13e6))
- **search:** Hash search cache keys and add live typesense tests ([4fb2fae](https://github.com/sfxcode/nuxt-typesense/commit/4fb2fae))

### 🩹 Fixes

- Harden public Netlify demo ([faf4602](https://github.com/sfxcode/nuxt-typesense/commit/faf4602))
- **server:** Harden proxy config and error handling ([7784b03](https://github.com/sfxcode/nuxt-typesense/commit/7784b03))
- **server:** Forward document query parameters and protect the openapi route ([0753f03](https://github.com/sfxcode/nuxt-typesense/commit/0753f03))
- **api:** Regenerate client from the spec used for openapi schemas and add drift and module tests ([405890c](https://github.com/sfxcode/nuxt-typesense/commit/405890c))
- **server:** Accept snake_case analytics events and slow log config, type the authorize hook ([7023b4e](https://github.com/sfxcode/nuxt-typesense/commit/7023b4e))
- **api:** Treat null list responses from typesense as empty lists ([3a4340f](https://github.com/sfxcode/nuxt-typesense/commit/3a4340f))
- **server:** Honor proxy token from env, return 400 for missing lists, polish playground ([6ec9fe1](https://github.com/sfxcode/nuxt-typesense/commit/6ec9fe1))
- **server:** Accept snake_case snapshot_path in the snapshot route ([b27cd9c](https://github.com/sfxcode/nuxt-typesense/commit/b27cd9c))
- **build:** Stop bundling h3 types into the module declarations ([4fc008b](https://github.com/sfxcode/nuxt-typesense/commit/4fc008b))

### 📖 Documentation

- Serve from sfxcode.github.io/nuxt-typesense ([40d15a1](https://github.com/sfxcode/nuxt-typesense/commit/40d15a1))
- Link published documentation in README ([fdfbaa4](https://github.com/sfxcode/nuxt-typesense/commit/fdfbaa4))
- Link live demo and explain running the playground with your own Typesense ([f2fd22d](https://github.com/sfxcode/nuxt-typesense/commit/f2fd22d))
- Add CLAUDE.md for project memory and decision recording instructions ([b98cee8](https://github.com/sfxcode/nuxt-typesense/commit/b98cee8))
- Document all proxy routes, access control and new search options ([e1233c8](https://github.com/sfxcode/nuxt-typesense/commit/e1233c8))

### 🏡 Chore

- Add netlify config for playground ([fe72585](https://github.com/sfxcode/nuxt-typesense/commit/fe72585))
- Update dependencies in package.json ([7311af4](https://github.com/sfxcode/nuxt-typesense/commit/7311af4))
- Move shamefully-hoist to pnpm-workspace.yaml ([2bc9285](https://github.com/sfxcode/nuxt-typesense/commit/2bc9285))

### 🤖 CI

- Deploy docs to GitHub Pages ([25026e6](https://github.com/sfxcode/nuxt-typesense/commit/25026e6))

#### ⚠️ Breaking Changes

- **routes:** ⚠️  Make readOnly an allowlist and warn on unmatched excludes ([82937e7](https://github.com/sfxcode/nuxt-typesense/commit/82937e7))

### ❤️ Contributors

- Sfxcode ([@sfxcode](https://github.com/sfxcode))

## v1.4.1

[compare changes](https://github.com/sfxcode/nuxt-typesense/compare/v1.4.0...v1.4.1)

### 🚀 Enhancements

- Add alias, stemming and AI model demos; fix stemming import content type ([d4094ff](https://github.com/sfxcode/nuxt-typesense/commit/d4094ff))
- Serve an OpenAPI description of the proxy routes ([54dc4d4](https://github.com/sfxcode/nuxt-typesense/commit/54dc4d4))

### 💅 Refactors

- Move option validation and route table out of module.ts, use kit logger ([c0cb078](https://github.com/sfxcode/nuxt-typesense/commit/c0cb078))

### 🏡 Chore

- Update release script to use patch versioning with changelogen ([02f4ac9](https://github.com/sfxcode/nuxt-typesense/commit/02f4ac9))

### ❤️ Contributors

- Sfxcode ([@sfxcode](https://github.com/sfxcode))

## v1.4.0

[compare changes](https://github.com/sfxcode/nuxt-typesense/compare/v1.3.1...v1.4.0)

### 🚀 Enhancements

- Share API client factory, add useTypesenseError and alias list route; docs for playground ([4d65f2c](https://github.com/sfxcode/nuxt-typesense/commit/4d65f2c))
- Support curationSets on collections, link sets in the playground ([b20df50](https://github.com/sfxcode/nuxt-typesense/commit/b20df50))

### 🩹 Fixes

- Send item ids when saving synonym and curation sets in the playground ([d8f29dc](https://github.com/sfxcode/nuxt-typesense/commit/d8f29dc))

### 🏡 Chore

- Let changelogen infer the release version ([d05ce66](https://github.com/sfxcode/nuxt-typesense/commit/d05ce66))

### ✅ Tests

- Type playground set bodies, require curation item id, test alias route ([262d55c](https://github.com/sfxcode/nuxt-typesense/commit/262d55c))

### ❤️ Contributors

- Sfxcode ([@sfxcode](https://github.com/sfxcode))

## v1.3.1

[compare changes](https://github.com/sfxcode/nuxt-typesense/compare/v1.3.0...v1.3.1)

### 🚀 Enhancements

- Add Typesense demo components for product search and navigation ([49c2c47](https://github.com/sfxcode/nuxt-typesense/commit/49c2c47))
- Validate Typesense configuration for client mode to prevent admin key usage ([af3b655](https://github.com/sfxcode/nuxt-typesense/commit/af3b655))
- Implement Typesense analytics and curation set APIs ([06c6797](https://github.com/sfxcode/nuxt-typesense/commit/06c6797))
- Add Typesense server routes for analytics, curation sets, and more ([c14a659](https://github.com/sfxcode/nuxt-typesense/commit/c14a659))
- Add demo components for Typesense analytics, info, and operations ([3e0b60f](https://github.com/sfxcode/nuxt-typesense/commit/3e0b60f))
- Add search tuning demo and refine client mode key validation ([20ff754](https://github.com/sfxcode/nuxt-typesense/commit/20ff754))
- Add curation demo, seed tuning sets, and group playground navigation ([6360b51](https://github.com/sfxcode/nuxt-typesense/commit/6360b51))
- Add operations buttons, fix nav dropdown clipping, remove debug logging ([add70c2](https://github.com/sfxcode/nuxt-typesense/commit/add70c2))
- Map Typesense client errors to proper HTTP errors in server handlers ([e7b7bf3](https://github.com/sfxcode/nuxt-typesense/commit/e7b7bf3))
- Add routes option to restrict registered proxy routes ([7426308](https://github.com/sfxcode/nuxt-typesense/commit/7426308))
- Drop key listing and debug routes in readOnly mode ([3bf8345](https://github.com/sfxcode/nuxt-typesense/commit/3bf8345))

### 📖 Documentation

- Update configuration and environment variable documentation for client mode ([d9c93aa](https://github.com/sfxcode/nuxt-typesense/commit/d9c93aa))
- Update for Nuxt 4, document routes option and error responses; show upstream errors in playground ([5a38430](https://github.com/sfxcode/nuxt-typesense/commit/5a38430))

### 🏡 Chore

- Update release script to use patch versioning for changelogen ([4ac46bf](https://github.com/sfxcode/nuxt-typesense/commit/4ac46bf))
- Fix lint and type errors, add typecheck script and CI workflow ([4512862](https://github.com/sfxcode/nuxt-typesense/commit/4512862))

### ✅ Tests

- Expand error handling tests for Typesense handler wrapper ([4e473fb](https://github.com/sfxcode/nuxt-typesense/commit/4e473fb))

### ❤️ Contributors

- Sfxcode ([@sfxcode](https://github.com/sfxcode))

## v1.3.0

[compare changes](https://github.com/sfxcode/nuxt-typesense/compare/v1.2.0...v1.3.0)

### 🚀 Enhancements

- Add new parameters and update existing schemas in API documentation ([95dee4c](https://github.com/sfxcode/nuxt-typesense/commit/95dee4c))
- Implement patching script for OpenAPI generator output and update api-codegen script ([9c52361](https://github.com/sfxcode/nuxt-typesense/commit/9c52361))

### 🏡 Chore

- Update release script to use patch versioning ([71dec7f](https://github.com/sfxcode/nuxt-typesense/commit/71dec7f))
- Update devDependencies to latest versions ([4f64970](https://github.com/sfxcode/nuxt-typesense/commit/4f64970))
- Fix typecheck and lint for Nuxt 4.6 ([5427579](https://github.com/sfxcode/nuxt-typesense/commit/5427579))
- Update release script to use minor versioning for changelogen ([f87e724](https://github.com/sfxcode/nuxt-typesense/commit/f87e724))

### ✅ Tests

- Add unit tests for removeUndefined and server api composable ([3d5f430](https://github.com/sfxcode/nuxt-typesense/commit/3d5f430))

### ❤️ Contributors

- Sfxcode ([@sfxcode](https://github.com/sfxcode))

## v1.2.0

[compare changes](https://github.com/sfxcode/nuxt-typesense/compare/v1.1.0...v1.2.0)

### 🏡 Chore

- Update dependencies and openapi generator version ([d352172](https://github.com/sfxcode/nuxt-typesense/commit/d352172))
- Update version to 7.19.0 and rename overrideTags to curationTags ([c65ecc4](https://github.com/sfxcode/nuxt-typesense/commit/c65ecc4))
- Update package manager version to pnpm@10.29.1 ([2460b80](https://github.com/sfxcode/nuxt-typesense/commit/2460b80))

### ❤️ Contributors

- Sfxcode ([@sfxcode](https://github.com/sfxcode))

## v1.1.0

[compare changes](https://github.com/sfxcode/nuxt-typesense/compare/v1.0.1...v1.1.0)

### 🚀 Enhancements

- Add useTypesenseDocuments hook for searching collections and multi-search functionality ([2e5aa1c](https://github.com/sfxcode/nuxt-typesense/commit/2e5aa1c))
- Add CRUD operations for collection and document management in Typesense API ([2a23e26](https://github.com/sfxcode/nuxt-typesense/commit/2a23e26))
- Add CRUD operations for collection and document management in Typesense API ([3ff3c76](https://github.com/sfxcode/nuxt-typesense/commit/3ff3c76))
- Enhance Typesense module with client mode support and server routes configuration ([d81a476](https://github.com/sfxcode/nuxt-typesense/commit/d81a476))
- Add Typesense collections and keys management components with search functionality ([66b3b15](https://github.com/sfxcode/nuxt-typesense/commit/66b3b15))
- Add initial documentation and examples for Typesense integration, including CRUD operations and configuration guides ([a10eaea](https://github.com/sfxcode/nuxt-typesense/commit/a10eaea))
- Update package.json and .gitignore for VitePress integration and add new scripts ([d4663cc](https://github.com/sfxcode/nuxt-typesense/commit/d4663cc))
- Add scoped key endpoint for Typesense integration ([55b1500](https://github.com/sfxcode/nuxt-typesense/commit/55b1500))

### 🩹 Fixes

- Refactor query parameter handling in DocumentsApi to remove undefined values and ensure correct queryParameters ([f16cb7f](https://github.com/sfxcode/nuxt-typesense/commit/f16cb7f))
- Update release script to use minor versioning for changelogen ([81d2196](https://github.com/sfxcode/nuxt-typesense/commit/81d2196))

### 💅 Refactors

- Standardize query and field naming conventions across documentation ([b3b91dc](https://github.com/sfxcode/nuxt-typesense/commit/b3b91dc))
- Docs ([282430b](https://github.com/sfxcode/nuxt-typesense/commit/282430b))

### 📖 Documentation

- Add quick reference guide and enhance README with security patterns and usage examples ([62555df](https://github.com/sfxcode/nuxt-typesense/commit/62555df))
- Add server routes documentation and update navigation links ([5cab948](https://github.com/sfxcode/nuxt-typesense/commit/5cab948))

### ❤️ Contributors

- Sfxcode ([@sfxcode](https://github.com/sfxcode))

## v1.0.1

[compare changes](https://github.com/sfxcode/nuxt-typesense/compare/v0.8.2...v1.0.1)

### 🚀 Enhancements

- Add main CSS and components for Typesense UI integration - switch to Nuxt UI ([ab190a7](https://github.com/sfxcode/nuxt-typesense/commit/ab190a7))
- Add main CSS and components for Typesense UI integration - switch to Nuxt UI ([c5ed664](https://github.com/sfxcode/nuxt-typesense/commit/c5ed664))
- Add additional API imports and instances in typesenseApi.ts ([1a83155](https://github.com/sfxcode/nuxt-typesense/commit/1a83155))
- Update package.json to include types and additional dependencies ([1aa3419](https://github.com/sfxcode/nuxt-typesense/commit/1aa3419))
- Disable multi-word component names rule for layouts and pages in ESLint config ([b1572e6](https://github.com/sfxcode/nuxt-typesense/commit/b1572e6))

### 💅 Refactors

- Clean up unused imports and improve type definitions ([92dd19a](https://github.com/sfxcode/nuxt-typesense/commit/92dd19a))
- Clean up code formatting and improve consistency across components ([d886665](https://github.com/sfxcode/nuxt-typesense/commit/d886665))
- Simplify collection data conversion in typeSenseCollection.ts ([b10c6b9](https://github.com/sfxcode/nuxt-typesense/commit/b10c6b9))
- Update logging message to use success level for nuxt-typesense availability ([0ca831d](https://github.com/sfxcode/nuxt-typesense/commit/0ca831d))

### 📖 Documentation

- Update README.md to enhance Typesense module documentation and setup instructions ([05a3c38](https://github.com/sfxcode/nuxt-typesense/commit/05a3c38))

### 🏡 Chore

- Update version to 7.18.0 and restructure exports ([3907beb](https://github.com/sfxcode/nuxt-typesense/commit/3907beb))
- Update version to 7.18.0 and restructure exports ([6ed4807](https://github.com/sfxcode/nuxt-typesense/commit/6ed4807))
- Update package manager to pnpm@10.28.1 ([bd0477e](https://github.com/sfxcode/nuxt-typesense/commit/bd0477e))
- Bump version to 1.0.0 and update release script for patch versioning ([826e795](https://github.com/sfxcode/nuxt-typesense/commit/826e795))

### ❤️ Contributors

- Sfxcode ([@sfxcode](https://github.com/sfxcode))

## v0.8.2

[compare changes](https://github.com/sfxcode/nuxt-typesense/compare/v0.8.1...v0.8.2)

### 💅 Refactors

- **module:** Update to latest ([5285797](https://github.com/sfxcode/nuxt-typesense/commit/5285797))

### 📖 Documentation

- Update CHANGELOG.md for v0.8.1 [skip ci] ([b5a8b58](https://github.com/sfxcode/nuxt-typesense/commit/b5a8b58))

### ❤️ Contributors

- Sfxcode ([@sfxcode](http://github.com/sfxcode))

## [v0.8.1] - 2024-03-15
### :bug: Bug Fixes
- [`e2b4bc6`](https://github.com/sfxcode/nuxt-typesense/commit/e2b4bc6dec05014639b47a2a5468b5779069892b) - **DocumentsApi**: remove undefined *(commit by [@sfxcode](https://github.com/sfxcode))*


## [v0.8.0] - 2024-03-14
### :recycle: Refactors
- [`6a3dce6`](https://github.com/sfxcode/nuxt-typesense/commit/6a3dce60519384d59f03c920af14484a31f05c3f) - **typeSenseCollection**: use type keyword *(commit by [@sfxcode](https://github.com/sfxcode))*
- [`97631b1`](https://github.com/sfxcode/nuxt-typesense/commit/97631b17832af5dc1b918f43d945817e3b9c02e6) - **demo**: small fixes *(commit by [@sfxcode](https://github.com/sfxcode))*
- [`ae4bbad`](https://github.com/sfxcode/nuxt-typesense/commit/ae4bbadd4e34cb74577d0b98c6c61f2e5f098372) - **API**: update to 0.25 *(commit by [@sfxcode](https://github.com/sfxcode))*
- [`9877a0f`](https://github.com/sfxcode/nuxt-typesense/commit/9877a0f8046f46b3b8b3c87f0c51c3b2b7c2c39f) - **API**: update to 0.25 *(commit by [@sfxcode](https://github.com/sfxcode))*

### :wrench: Chores
- [`e2f9203`](https://github.com/sfxcode/nuxt-typesense/commit/e2f92030d6a39122a6625f3b76fa59c479bad9a9) - **deps**: Nuxt 3.8.1 and other changes *(commit by [@sfxcode](https://github.com/sfxcode))*
- [`837b4e8`](https://github.com/sfxcode/nuxt-typesense/commit/837b4e864e499ea52bed54d2f5ca8393eb3a2fbe) - **deps**: Nuxt 3.8.1 and other changes *(commit by [@sfxcode](https://github.com/sfxcode))*
- [`bebd690`](https://github.com/sfxcode/nuxt-typesense/commit/bebd69056d03861c0073601cd0f5aacba9fe17f1) - **deps**: use nuxt-primevue *(commit by [@sfxcode](https://github.com/sfxcode))*
- [`80a7148`](https://github.com/sfxcode/nuxt-typesense/commit/80a714881ba7f690311239425d95f60600cdfc68) - **deps**: use nuxt-primevue *(commit by [@sfxcode](https://github.com/sfxcode))*
- [`db4ec93`](https://github.com/sfxcode/nuxt-typesense/commit/db4ec93519f599bff06937a385398b17a2b7874c) - **release**: new Version *(commit by [@sfxcode](https://github.com/sfxcode))*
- [`0477f33`](https://github.com/sfxcode/nuxt-typesense/commit/0477f33a026bccbc2aa7031da7bba640c46bb17c) - **deps**: Nuxt 3.10.3 *(commit by [@sfxcode](https://github.com/sfxcode))*


## [v0.6.7] - 2023-09-24
### :wrench: Chores
- [`97bc258`](https://github.com/sfxcode/nuxt-typesense/commit/97bc2584e7ead1c03b35dd2f431cfa5c17dd5b62) - **deps**: Update all *(commit by [@sfxcode](https://github.com/sfxcode))*
- [`6e2335e`](https://github.com/sfxcode/nuxt-typesense/commit/6e2335ed15ef06d85d884541a2b0120b2d759ccd) - **deps**: new Version *(commit by [@sfxcode](https://github.com/sfxcode))*


## [v0.6.6] - 2023-09-17
### :wrench: Chores
- [`89e6a94`](https://github.com/sfxcode/nuxt-typesense/commit/89e6a9450961850aee4b02d3d52a00bb0451a876) - **deps**: Nuxt 3.7.3 and other changes *(commit by [@sfxcode](https://github.com/sfxcode))*


## [v0.6.5] - 2023-08-28
### :bug: Bug Fixes
- [`0df72a6`](https://github.com/sfxcode/nuxt-typesense/commit/0df72a62dc2642996406e3d5feded198564c03fc) - **DocumentsApi**: remove undefined *(commit by [@sfxcode](https://github.com/sfxcode))*
- [`405c753`](https://github.com/sfxcode/nuxt-typesense/commit/405c753b110764dd6e31b314081b599ef673a84d) - **DocumentsApi**: remove undefined *(commit by [@sfxcode](https://github.com/sfxcode))*


## [v0.6.4] - 2023-08-28
### :recycle: Refactors
- [`af30338`](https://github.com/sfxcode/nuxt-typesense/commit/af30338f7f0128bd5669beb17702b039b5434e83) - **API**: update to OpenApi *(commit by [@sfxcode](https://github.com/sfxcode))*
- [`eb9f78d`](https://github.com/sfxcode/nuxt-typesense/commit/eb9f78da73256938458e53f415ab1afae58de4e5) - **API**: update to OpenApi *(commit by [@sfxcode](https://github.com/sfxcode))*


## [v0.6.3] - 2023-08-28
### :wrench: Chores
- [`f80954e`](https://github.com/sfxcode/nuxt-typesense/commit/f80954e08f9aa299959a1c7e8fc8ba5d5f8d83b6) - **release**: Add Write permission *(commit by [@sfxcode](https://github.com/sfxcode))*


[v0.6.3]: https://github.com/sfxcode/nuxt-typesense/compare/v0.6.2...v0.6.3
[v0.6.4]: https://github.com/sfxcode/nuxt-typesense/compare/v0.6.3...v0.6.4
[v0.6.5]: https://github.com/sfxcode/nuxt-typesense/compare/v0.6.4...v0.6.5
[v0.6.6]: https://github.com/sfxcode/nuxt-typesense/compare/v0.6.5...v0.6.6
[v0.6.7]: https://github.com/sfxcode/nuxt-typesense/compare/v0.6.6...v0.6.7
[v0.8.0]: https://github.com/sfxcode/nuxt-typesense/compare/v0.6.7...v0.8.0
[v0.8.1]: https://github.com/sfxcode/nuxt-typesense/compare/v0.8.0...v0.8.1
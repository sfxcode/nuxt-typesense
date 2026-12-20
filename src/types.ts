export interface TypesenseStatus {

  readonly name: string

  readonly url?: string

  readonly version?: string

  readonly healthy: boolean

  /** True when the configured key may not call /health or /debug (e.g. a search-only key), so details are limited. */
  readonly restricted?: boolean

}

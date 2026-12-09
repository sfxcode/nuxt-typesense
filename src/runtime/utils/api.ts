import { RequiredError } from '../api/runtime'

/**
 * Remove undefined values from an object
 * Returns a new object without modifying the original
 * @param obj - The object to clean
 * @returns A new object with undefined values removed
 */
export function removeUndefined<T extends object>(obj: T): Partial<T> {
  if (!obj || typeof obj !== 'object') {
    return obj
  }

  const result: Partial<T> = {}

  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const value = obj[key]
      if (value !== undefined) {
        result[key] = value
      }
    }
  }

  return result
}

/**
 * A required list of a request body. The generated serializers call `.map` on it and crash with a TypeError
 * (a 500) when the caller left it out; a RequiredError becomes a 400 instead.
 */
export function requiredList<T>(value: T[] | undefined | null, field: string): T[] {
  if (!Array.isArray(value))
    throw new RequiredError(field, `Required parameter "${field}" was null or undefined`)
  return value
}

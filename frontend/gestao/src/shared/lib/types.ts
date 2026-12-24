/** União dos valores de um objeto `as const` (base dos enums do app). */
export type ValueOf<T> = T[keyof T];

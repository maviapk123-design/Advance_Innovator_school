import { createContext, useContext } from 'react'

export const SecurityContext = createContext(null)

export function useSecurity() {
  return useContext(SecurityContext)
}

/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext } from 'react'

export type LoaderGateContextValue = {
  loaderDone: boolean
}

const LoaderGateContext = createContext<LoaderGateContextValue>({ loaderDone: true })

export function useLoaderGate() {
  return useContext(LoaderGateContext)
}

export default LoaderGateContext


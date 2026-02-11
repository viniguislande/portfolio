/// <reference types="vite/client" />

declare module 'motion-plus' {
  export type SplitTextOptions = {
    wordClass?: string
    lineClass?: string
  }

  export function splitText(
    el: HTMLElement,
    opts?: SplitTextOptions
  ): { words: HTMLElement[]; lines: HTMLElement[] }
}

declare module 'motion-plus-dom' {
  export type SplitTextOptions = {
    wordClass?: string
    lineClass?: string
  }

  export function splitText(
    el: HTMLElement,
    opts?: SplitTextOptions
  ): { words: HTMLElement[]; lines: HTMLElement[] }
}

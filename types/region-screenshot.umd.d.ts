export as namespace RegionScreenshot
export = RegionScreenshot

/** Start capture from a user gesture, for example a button click. */
declare class RegionScreenshot {
  constructor(options?: RegionScreenshot.Options)
  readonly dpr: number
  readonly closed: boolean
  on<K extends keyof RegionScreenshot.EventMap>(
    event: K, callback: (...args: RegionScreenshot.EventMap[K]) => void
  ): void
  off<K extends keyof RegionScreenshot.EventMap>(
    event: K, callback: (...args: RegionScreenshot.EventMap[K]) => void
  ): void
  /** Cancel pending capture or editing. Safe to call more than once. */
  close(): void
}

declare namespace RegionScreenshot {
  /** Coordinates in CSS pixels relative to the viewport. */
  interface RegionBounds {
    startX: number
    startY: number
    endX: number
    endY: number
  }

  interface InitialRegion {
    left: number
    top: number
    width: number
    height: number
  }

  interface DrawingOptions {
    size?: readonly number[]
    color?: readonly string[]
  }

  interface CustomDrawing {
    className: string
    /** Trusted markup for the optional submenu. */
    optionsHtml?: string
    onOptionsCreated?(menu: HTMLDivElement | undefined): void
    onDrawingOpen?(
      this: HTMLLIElement, canvas: HTMLCanvasElement, item: HTMLLIElement,
      save: () => void
    ): void
    onDrawingClose?(this: HTMLLIElement, canvas: HTMLCanvasElement, item: HTMLLIElement): void
  }

  interface Options {
    downloadName?: string
    /** Copy the exported PNG on Finish. Defaults to false. Download never copies. */
    copyToClipboard?: boolean
    /** PNG size for callbacks, downloads and clipboard. Defaults to 'retina' (device pixels). */
    exportMode?: 'selection' | 'retina'
    /** Maximum undo steps. Defaults to 30. Set to 0 to disable undo. */
    historyLimit?: number
    initialRegion?: InitialRegion
    regionColor?: string
    maskColor?: string
    regionSizeIndicator?: { show?: boolean; color?: string; fontSize?: number }
    globalColorOptions?: readonly string[]
    rectangleOptions?: DrawingOptions
    circleOptions?: DrawingOptions
    paintOptions?: DrawingOptions
    arrowOptions?: DrawingOptions
    textOptions?: DrawingOptions
    mosaicOptions?: Pick<DrawingOptions, 'size'>
    customDrawing?: readonly CustomDrawing[]
  }

  interface EventMap {
    successCreated: []
    errorCreated: [error: unknown]
    regionDragStart: [region: RegionBounds]
    regionDragging: [region: RegionBounds]
    regionDragEnd: [region: RegionBounds]
    toolsCanvasCreated: []
    clipboardSuccess: []
    clipboardError: [error: unknown]
    screenshotGenerated: [pngDataUrl: string]
    screenshotDownload: [pngDataUrl: string]
    closed: []
  }
}

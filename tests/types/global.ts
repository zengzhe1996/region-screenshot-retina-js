/// <reference path="../../dist/region-screenshot.umd.d.ts" />
const screenshot = new RegionScreenshot({ downloadName: 'test' })
screenshot.on('screenshotGenerated', data => data.toUpperCase())

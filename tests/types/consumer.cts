import RegionScreenshot = require('region-screenshot-retina-js')
const options: RegionScreenshot.Options = { historyLimit: 1 }
const shot = new RegionScreenshot(options)
shot.on('regionDragEnd', region => region.endY)
shot.on('screenshotDownload', url => url.toLowerCase())
shot.close()

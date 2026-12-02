import PDFKit
import AppKit
// prints per page: page, darkFrac(left 60%), whiteFrac(right 35%), colorFrac, aspect
let doc = PDFDocument(url: URL(fileURLWithPath: CommandLine.arguments[1]))!
for i in 0..<doc.pageCount {
  let page = doc.page(at: i)!; let b = page.bounds(for: .mediaBox)
  let W = 240, H = Int(240 * b.height / b.width)
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: W, pixelsHigh: H, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  NSGraphicsContext.saveGraphicsState(); let ctx = NSGraphicsContext(bitmapImageRep: rep)!; NSGraphicsContext.current = ctx
  NSColor.white.setFill(); NSRect(x:0,y:0,width:W,height:H).fill()
  let cg = ctx.cgContext; cg.scaleBy(x: CGFloat(W)/b.width, y: CGFloat(H)/b.height); page.draw(with: .mediaBox, to: cg)
  NSGraphicsContext.restoreGraphicsState()
  var dark = 0, lt = 0, rw = 0, rt = 0, col = 0, all = 0, nonwhite = 0
  let d = rep.bitmapData!; let bpr = rep.bytesPerRow
  for y in 0..<H { for x in 0..<W {
    let o = y*bpr + x*4; let r = Int(d[o]), g = Int(d[o+1]), bb = Int(d[o+2])
    let mx = max(r,g,bb), mn = min(r,g,bb); all += 1
    if mx - mn > 60 { col += 1 }
    if mx < 245 { nonwhite += 1 }
    if x < W*6/10 { lt += 1; if mx < 110 { dark += 1 } }
    if x > W*65/100 { rt += 1; if mn > 235 { rw += 1 } }
  }}
  print(String(format: "%d %.3f %.3f %.3f %.3f %.2f", i+1, Double(dark)/Double(lt), Double(rw)/Double(rt), Double(col)/Double(all), Double(nonwhite)/Double(all), b.width/b.height))
}

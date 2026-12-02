import PDFKit
import AppKit
// usage: tile <pdf> <outprefix> <firstPage1based> <lastPage1based> [tileWidth]
let a = CommandLine.arguments
guard let doc = PDFDocument(url: URL(fileURLWithPath: a[1])) else { print("FAIL"); exit(1) }
let n = doc.pageCount
var first = Int(a[3])!; var last = Int(a[4])!
if first < 1 { first = max(1, n + first) }   // negative = from end
if last < 1 || last > n { last = n }
let tw: CGFloat = a.count > 5 ? CGFloat(Double(a[5])!) : 900
var pages = Array(first...last)
var idx = 0
while !pages.isEmpty {
  let group = Array(pages.prefix(4)); pages.removeFirst(min(4, pages.count))
  let b0 = doc.page(at: group[0]-1)!.bounds(for: .mediaBox)
  let th = tw * b0.height / b0.width
  let W = Int(tw*2), H = Int(th*2)
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: W, pixelsHigh: H, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  NSGraphicsContext.saveGraphicsState()
  let ctx = NSGraphicsContext(bitmapImageRep: rep)!; NSGraphicsContext.current = ctx
  NSColor.white.setFill(); NSRect(x:0,y:0,width:W,height:H).fill()
  for (k,p) in group.enumerated() {
    let page = doc.page(at: p-1)!; let b = page.bounds(for: .mediaBox)
    let col = k % 2, row = k / 2
    let cg = ctx.cgContext; cg.saveGState()
    cg.translateBy(x: CGFloat(col)*tw, y: CGFloat(1-row)*th)
    cg.scaleBy(x: tw/b.width, y: th/b.height)
    page.draw(with: .mediaBox, to: cg); cg.restoreGState()
    let lbl = "p\(p)" as NSString
    lbl.draw(at: NSPoint(x: CGFloat(col)*tw+4, y: CGFloat(1-row)*th+4), withAttributes: [.font: NSFont.boldSystemFont(ofSize: 22), .foregroundColor: NSColor.red])
  }
  NSGraphicsContext.restoreGraphicsState()
  let out = "\(a[2])_\(String(format: "%02d", idx)).jpg"
  try! rep.representation(using: .jpeg, properties: [.compressionFactor: 0.7])!.write(to: URL(fileURLWithPath: out))
  print(out); idx += 1
}
print("PAGES \(n)")

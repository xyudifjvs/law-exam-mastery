import PDFKit
import AppKit
// render1 <pdf> <outprefix> <width> <page> [<page>...]
let a = CommandLine.arguments
let doc = PDFDocument(url: URL(fileURLWithPath: a[1]))!
let w = CGFloat(Double(a[3])!)
for p in a[4...].compactMap({ Int($0) }) {
  let page = doc.page(at: p-1)!; let b = page.bounds(for: .mediaBox)
  let W = Int(w), H = Int(w * b.height / b.width)
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: W, pixelsHigh: H, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  NSGraphicsContext.saveGraphicsState(); let ctx = NSGraphicsContext(bitmapImageRep: rep)!; NSGraphicsContext.current = ctx
  NSColor.white.setFill(); NSRect(x:0,y:0,width:W,height:H).fill()
  let cg = ctx.cgContext; cg.scaleBy(x: CGFloat(W)/b.width, y: CGFloat(H)/b.height); page.draw(with: .mediaBox, to: cg)
  NSGraphicsContext.restoreGraphicsState()
  let out = "\(a[2])_p\(String(format: "%02d", p)).jpg"
  try! rep.representation(using: .jpeg, properties: [.compressionFactor: 0.8])!.write(to: URL(fileURLWithPath: out)); print(out)
}

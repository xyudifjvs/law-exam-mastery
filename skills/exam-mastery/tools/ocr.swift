import PDFKit
import AppKit
import Vision
// ocr <pdf> -> prints "=== pN" + recognized lines per page
let doc = PDFDocument(url: URL(fileURLWithPath: CommandLine.arguments[1]))!
for i in 0..<doc.pageCount {
  let page = doc.page(at: i)!; let b = page.bounds(for: .mediaBox)
  let W = 1600, H = Int(1600 * b.height / b.width)
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: W, pixelsHigh: H, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  NSGraphicsContext.saveGraphicsState(); let ctx = NSGraphicsContext(bitmapImageRep: rep)!; NSGraphicsContext.current = ctx
  NSColor.white.setFill(); NSRect(x:0,y:0,width:W,height:H).fill()
  let cg = ctx.cgContext; cg.scaleBy(x: CGFloat(W)/b.width, y: CGFloat(H)/b.height); page.draw(with: .mediaBox, to: cg)
  NSGraphicsContext.restoreGraphicsState()
  let req = VNRecognizeTextRequest(); req.recognitionLevel = .accurate; req.usesLanguageCorrection = false
  try? VNImageRequestHandler(cgImage: rep.cgImage!, options: [:]).perform([req])
  print("=== p\(i+1)")
  for o in req.results ?? [] { if let t = o.topCandidates(1).first { print(t.string) } }
}

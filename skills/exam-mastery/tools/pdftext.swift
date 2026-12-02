import PDFKit
let args = CommandLine.arguments
guard let doc = PDFDocument(url: URL(fileURLWithPath: args[1])) else { print("FAIL"); exit(1) }
let n = doc.pageCount
let from = args.count > 2 ? max(0, n - Int(args[2])!) : 0
print("PAGES \(n)")
for i in from..<n { print("=== p\(i+1)"); print(doc.page(at: i)?.string ?? "") }

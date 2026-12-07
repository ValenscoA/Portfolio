import AppKit
import Foundation
import PDFKit

let pdfURL = URL(fileURLWithPath: "public/resume.pdf")
let outURL = URL(fileURLWithPath: "src/assets/resume.png")

guard let doc = PDFDocument(url: pdfURL), let page = doc.page(at: 0) else {
  fputs("Failed to open public/resume.pdf\n", stderr)
  exit(1)
}

let bounds = page.bounds(for: .mediaBox)
let scale: CGFloat = 3.0
let width = Int(round(bounds.width * scale))
let height = Int(round(bounds.height * scale))

guard let rep = NSBitmapImageRep(
  bitmapDataPlanes: nil,
  pixelsWide: width,
  pixelsHigh: height,
  bitsPerSample: 8,
  samplesPerPixel: 4,
  hasAlpha: true,
  isPlanar: false,
  colorSpaceName: .deviceRGB,
  bytesPerRow: 0,
  bitsPerPixel: 0
) else {
  fputs("Failed to allocate bitmap\n", stderr)
  exit(1)
}

guard let context = NSGraphicsContext(bitmapImageRep: rep) else {
  fputs("Failed to create graphics context\n", stderr)
  exit(1)
}

NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = context

let cg = context.cgContext
cg.setFillColor(NSColor.white.cgColor)
cg.fill(CGRect(x: 0, y: 0, width: width, height: height))
cg.scaleBy(x: scale, y: scale)
cg.translateBy(x: -bounds.origin.x, y: -bounds.origin.y)
page.draw(with: .mediaBox, to: cg)

NSGraphicsContext.restoreGraphicsState()

guard let pngData = rep.representation(using: .png, properties: [:]) else {
  fputs("Failed to encode PNG\n", stderr)
  exit(1)
}

try pngData.write(to: outURL)
print("Rendered \(width)x\(height) -> \(outURL.path)")

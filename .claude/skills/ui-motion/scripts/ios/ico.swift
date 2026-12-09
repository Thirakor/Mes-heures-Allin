// Exports the real icon of a Mac app (macOS 26 draws the same Liquid Glass icons as iOS 26) as a 1024 px PNG.
// Build: swiftc -O ico.swift -o ico   Run: ./ico <out dir> /System/Applications/Messages.app ...
// Then drop the macOS margin: ffmpeg -i X.png -vf "crop=824:824:100:100,scale=256:256" X-256.png
import AppKit
let a = CommandLine.arguments
let out = a[1]
for p in a.dropFirst(2) {
  let img = NSWorkspace.shared.icon(forFile: p)
  img.size = NSSize(width: 512, height: 512)
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: 1024, pixelsHigh: 1024, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  rep.size = NSSize(width: 512, height: 512)
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
  img.draw(in: NSRect(x: 0, y: 0, width: 512, height: 512))
  NSGraphicsContext.restoreGraphicsState()
  let name = (p as NSString).lastPathComponent.replacingOccurrences(of: ".app", with: "").replacingOccurrences(of: " ", with: "")
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "\(out)/\(name).png"))
}

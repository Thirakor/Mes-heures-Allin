// Exports real SF Symbols as black-on-transparent PNG (2x), to use as a CSS mask. Local films only (Apple licence).
// Build: swiftc -O sym.swift -o sym   Run: ./sym <out dir> <size pt> <regular|medium|semibold|bold> name1 name2 ...
// A name the system lacks (e.g. airdrop, bluetooth, vpn) prints MISSING: draw that one separately.
import AppKit
// usage: sym <outdir> <pointSize> <weight:regular|medium|semibold|bold> name1 name2 ...
let a = CommandLine.arguments
let out = a[1], size = CGFloat(Double(a[2])!), w = a[3]
let weights: [String: NSFont.Weight] = ["regular": .regular, "medium": .medium, "semibold": .semibold, "bold": .bold]
for name in a[4...] {
  guard let base = NSImage(systemSymbolName: name, accessibilityDescription: nil) else { print("MISSING \(name)"); continue }
  let cfg = NSImage.SymbolConfiguration(pointSize: size, weight: weights[w] ?? .regular)
  let img = base.withSymbolConfiguration(cfg)!
  let r = img.size
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(r.width*2), pixelsHigh: Int(r.height*2), bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  rep.size = r
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
  img.draw(in: NSRect(origin: .zero, size: r))
  NSColor.black.set(); NSRect(origin: .zero, size: r).fill(using: .sourceAtop)
  NSGraphicsContext.restoreGraphicsState()
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "\(out)/\(name).png"))
  print(name, Int(r.width*2), Int(r.height*2))
}

// swift-tools-version: 5.10
import PackageDescription

let package = Package(
    name: "ScratchNative",
    platforms: [.macOS(.v14)],
    products: [.executable(name: "ScratchNative", targets: ["ScratchMac"])],
    dependencies: [
        .package(url: "https://github.com/gonzalezreal/swift-markdown-ui", exact: "2.4.1"),
    ],
    targets: [
        .target(name: "ScratchCore"),
        .executableTarget(name: "ScratchMac", dependencies: [
            "ScratchCore",
            .product(name: "MarkdownUI", package: "swift-markdown-ui"),
        ], resources: [.copy("AppIcon.icns"), .copy("Fonts")]),
        .testTarget(name: "ScratchCoreTests", dependencies: ["ScratchCore"]),
        .testTarget(name: "ScratchMacTests", dependencies: ["ScratchMac", "ScratchCore"]),
    ]
)

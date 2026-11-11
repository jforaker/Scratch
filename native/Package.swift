// swift-tools-version: 5.10
import PackageDescription

let package = Package(
    name: "ScratchNative",
    platforms: [.macOS(.v14)],
    products: [.executable(name: "ScratchNative", targets: ["ScratchMac"])],
    targets: [
        .target(name: "ScratchCore"),
        .executableTarget(name: "ScratchMac", dependencies: ["ScratchCore"]),
        .testTarget(name: "ScratchCoreTests", dependencies: ["ScratchCore"]),
        .testTarget(name: "ScratchMacTests", dependencies: ["ScratchMac", "ScratchCore"]),
    ]
)

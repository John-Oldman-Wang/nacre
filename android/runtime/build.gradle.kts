plugins {
    id("com.android.library")
}

android {
    namespace = "nacre.runtime"
    compileSdk = 37
    // The prebuilt V8 library was built with NDK r29, so this must be the same major version;
    // see scripts/fetch-v8.sh
    ndkVersion = "29.0.14206865"

    defaultConfig {
        minSdk = 30
        ndk {
            abiFilters += "arm64-v8a"
        }
        externalNativeBuild {
            cmake {
                arguments += "-DANDROID_STL=c++_static"
            }
        }
    }

    externalNativeBuild {
        cmake {
            path = file("src/main/cpp/CMakeLists.txt")
            version = "4.1.2"
        }
    }

    sourceSets {
        getByName("main") {
            assets.directories += layout.buildDirectory.dir("generated/nacre-assets").get().asFile.path
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

// Built-in scripts: the ones from core/builtin/parts/ that Android currently uses, plus Android's
// own src/main/builtin/parts/, merged into nacre/parts/ in the package; the runtime runs them in
// file name order.
//
// Not yet wired up from core: 06-websocket (WebSocket is a native class), 26-intl and 27-intl-date
// (they go through the channel for calling class methods).
val corePartsInUse = listOf(
    "05-dom-exception.js",
    "05-events.js",
    "22-url.js",
    "23-fetch.js",
    "24-timer.js",
    "25-crypto.js",
    "28-web-globals.js",
)

// Use Sync, not Copy: Copy does not delete old files in the target directory, so scripts removed
// from the list would stay in the package
val copyBuiltinParts by tasks.registering(Sync::class) {
    val coreParts = rootProject.file("../core/builtin/parts")
    val ownParts = file("src/main/builtin/parts")
    from(coreParts) { include(corePartsInUse) }
    from(ownParts) { include("*.js") }
    into(layout.buildDirectory.dir("generated/nacre-assets/nacre/parts"))
    // Files with the same name on both sides would overwrite each other and scramble the execution
    // order: fail right away
    duplicatesStrategy = DuplicatesStrategy.FAIL
    doFirst {
        val missing = corePartsInUse.filterNot { coreParts.resolve(it).exists() }
        check(missing.isEmpty()) { "core/builtin/parts is missing: $missing" }
    }
}

tasks.named("preBuild") { dependsOn(copyBuiltinParts) }

dependencies {
    // Networking layer for fetch and WebSocket
    implementation("com.squareup.okhttp3:okhttp:5.5.1")
}

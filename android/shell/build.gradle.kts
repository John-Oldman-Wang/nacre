plugins {
    id("com.android.application")
}

android {
    namespace = "nacre.shell"
    compileSdk = 37
    // At packaging time the NDK's tools strip the debug symbols from the .so; the version must
    // match the runtime's
    ndkVersion = "29.0.14206865"

    defaultConfig {
        // As with the iOS acceptance App, an application ID with no identifying information
        applicationId = "com.test.test"
        minSdk = 30
        targetSdk = 37
        versionCode = 1
        versionName = "0.0.0"
        ndk {
            abiFilters += "arm64-v8a"
        }
    }

    buildTypes {
        release {
            // The development host shell: Release is also signed with the debug certificate, so it
            // runs as soon as it is installed on a phone
            signingConfig = signingConfigs.getByName("debug")
            isMinifyEnabled = false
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

dependencies {
    implementation(project(":runtime"))
    // The host shell extends ComponentActivity: result callbacks for permissions, image picking and
    // so on, and the back key callback on Android 11 and 12, exist only in the AndroidX version. It
    // carries no styling (AppCompatActivity does)
    implementation("androidx.activity:activity:1.12.4")
}

// The main.js the host shell runs. Defaults to src/main/js/main.js (only checks that console output
// reaches logcat); for acceptance runs, scripts/run-device.sh swaps in the one the acceptance suite
// builds, with -PnacreMainJs=<path>
val mainJs = providers.gradleProperty("nacreMainJs")
    .map { file(it) }
    .orElse(provider { file("src/main/js/main.js") })

val copyMainJs by tasks.registering(Copy::class) {
    from(mainJs) { rename { "main.js" } }
    into(layout.buildDirectory.dir("generated/nacre-assets"))
    inputs.property("mainJsPath", mainJs.map { it.absolutePath })
}

// The project's assets/ (fonts, images and so on). Placed in app/ under assets in the package, so
// they do not collide with main.js and nacre/; the runtime looks for them here
// (Typeface.createFromAsset paths are relative to it).
// For the acceptance tests, scripts/run-device.sh passes it in with -PnacreAssets=<directory>; if
// it is not given, nothing is copied
val projectAssets = providers.gradleProperty("nacreAssets").map { file(it) }

val copyProjectAssets by tasks.registering(Sync::class) {
    if (projectAssets.isPresent) from(projectAssets)
    into(layout.buildDirectory.dir("generated/nacre-project-assets/app"))
}

android.sourceSets.getByName("main").assets.directories +=
    layout.buildDirectory.dir("generated/nacre-project-assets").get().asFile.path

tasks.named("preBuild") { dependsOn(copyMainJs, copyProjectAssets) }

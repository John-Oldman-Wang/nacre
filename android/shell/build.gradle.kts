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

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation(project(":runtime"))
}

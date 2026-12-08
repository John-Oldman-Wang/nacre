// The module's library: Kotlin against Nacre's public classes (nacre.runtime.NativeModule and its
// companions), published as an AAR into maven/ next to this file.
plugins {
    id("com.android.library") version "9.5.2"
    `maven-publish`
}

android {
    namespace = "com.example.greeter"
    compileSdk = 37

    defaultConfig {
        minSdk = 30
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    publishing {
        singleVariant("release")
    }
}

dependencies {
    // Compiled against the runtime, not bundled with it: the app brings the runtime itself
    compileOnly("nacre:runtime:" + providers.gradleProperty("nacre.runtimeVersion").get())
}

publishing {
    publications {
        register<MavenPublication>("release") {
            // The coordinates "dependency" in nacre-android.json names
            groupId = "com.example.greeter"
            artifactId = "greeter"
            version = "1.0.0"
            afterEvaluate { from(components["release"]) }
        }
    }
    repositories {
        maven {
            name = "package"
            url = uri(layout.projectDirectory.dir("maven"))
        }
    }
}

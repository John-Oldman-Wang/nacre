// The example native module for Android (@nacrejs/example-module): written in Kotlin against the
// runtime's public classes only, the way a third-party module is. It is also the module the
// acceptance suite uses.
//
// Two ways in: in source mode the generated project swaps the module's coordinates for this project
// (the "project" key in packages/example-module/nacre-android.json); in framework mode it takes the
// AAR from packages/example-module/maven/, which android/scripts/build-example-module.sh publishes.
plugins {
    id("com.android.library")
    `maven-publish`
}

android {
    namespace = "nacre.example"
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
    // Compiled against the runtime, not bundled with it: the app brings the runtime itself, so the
    // module's pom does not list it
    compileOnly(project(":runtime"))
}

// Where to publish and which version are passed in with -P by build-example-module.sh (the version
// is the one in the "dependency" of packages/example-module/nacre-android.json)
publishing {
    publications {
        register<MavenPublication>("release") {
            groupId = "nacre.example"
            artifactId = "example-module"
            version = providers.gradleProperty("nacre.version").getOrElse("0.0.0-dev")
            afterEvaluate { from(components["release"]) }
        }
    }
    repositories {
        maven {
            name = "nacre"
            url = uri(providers.gradleProperty("nacre.mavenDir").getOrElse(layout.buildDirectory.dir("maven").get().asFile.path))
        }
    }
}

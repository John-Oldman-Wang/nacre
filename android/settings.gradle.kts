// The Android runtime project. runtime is the runtime itself (later built into the library that
// ships); shell is the minimal host shell for development: once there is a CLI, it moves into the
// CLI's template.
pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "nacre-android"
include(":runtime", ":shell")

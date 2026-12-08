// The module's own Gradle build. build.sh runs it with the Gradle wrapper that comes with the
// app's @nacrejs/android, and passes where that package is (-Pnacre.android=...).
pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

val nacreAndroid = providers.gradleProperty("nacre.android").get()

dependencyResolutionManagement {
    repositories {
        // The Nacre runtime the module is compiled against, and the libraries it uses: the local
        // Maven repository inside @nacrejs/android
        maven { url = uri("$nacreAndroid/maven") }
        google()
        mavenCentral()
    }
}

rootProject.name = "greeter"

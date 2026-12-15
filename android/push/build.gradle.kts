// Firebase Cloud Messaging capability module for Android (@nacrejs/android-push).
plugins {
    id("com.android.library")
    `maven-publish`
}

android {
    namespace = "nacre.push"
    compileSdk = 37

    defaultConfig {
        minSdk = 30
        consumerProguardFiles("consumer-rules.pro")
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
    compileOnly(project(":runtime"))
    implementation("com.google.firebase:firebase-messaging:25.0.1")

    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}

publishing {
    publications {
        register<MavenPublication>("release") {
            groupId = "nacre.push"
            artifactId = "android-push"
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

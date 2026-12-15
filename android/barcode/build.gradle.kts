plugins {
    id("com.android.library")
    `maven-publish`
}

android {
    namespace = "nacre.barcode"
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

publishing {
    publications {
        register<MavenPublication>("release") {
            groupId = "nacre.barcode"
            artifactId = "android-barcode"
            version = providers.gradleProperty("nacre.version").getOrElse("1.0.0")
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

val cameraxVersion = "1.7.0"

dependencies {
    compileOnly(project(":runtime"))
    testImplementation(project(":runtime"))
    implementation("androidx.camera:camera-core:$cameraxVersion")
    implementation("androidx.camera:camera-camera2:$cameraxVersion")
    implementation("androidx.camera:camera-lifecycle:$cameraxVersion")
    implementation("androidx.camera:camera-view:$cameraxVersion")
    implementation("com.google.mlkit:barcode-scanning:17.3.0")
    testImplementation("junit:junit:4.13.2")
}

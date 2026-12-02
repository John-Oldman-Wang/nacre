// Lists all the libraries the app module of the generated project needs; build-maven.sh uses it to
// decide what goes into maven/ of @nacrejs/android.
//
//   ./gradlew --init-script <this file> --no-configuration-cache :app:nacreListComponents
//
// Takes the compile and runtime dependencies of both Debug and Release: those needed at compile
// time (the ones exposed through api) and at runtime must all be in the package. Prints one line
// per component, "nacre-component group:name:version"; the project itself (:runtime in source mode)
// is not included, since it is published separately in the package.
allprojects {
    if (path == ":app") {
        tasks.register("nacreListComponents") {
            val names = listOf("debugCompileClasspath", "debugRuntimeClasspath",
                               "releaseCompileClasspath", "releaseRuntimeClasspath")
            doLast {
                for (name in names) {
                    project.configurations.getByName(name).incoming.resolutionResult.allComponents.forEach {
                        val id = it.id
                        if (id is org.gradle.api.artifacts.component.ModuleComponentIdentifier) {
                            println("nacre-component ${id.group}:${id.module}:${id.version}")
                        }
                    }
                }
            }
        }
    }
}

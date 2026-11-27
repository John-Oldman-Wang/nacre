// The minimal host shell for development: as soon as the process starts it creates the runtime and
// runs the main.js in the package. The runtime lives and dies with the App's process; the runtime
// tells JS as activities come and go, and the shell stays out of it. Once there is a CLI, this
// moves into the CLI's template.
package nacre.shell

import android.app.Application
import nacre.runtime.NacreRuntime

class ShellApplication : Application() {
    // One per process; it only goes away with the process, never closed
    private lateinit var runtime: NacreRuntime

    override fun onCreate() {
        super.onCreate()
        runtime = NacreRuntime.create(this)
        val source = assets.open("main.js").use { it.readBytes() }
        runtime.evaluate("main.js", source)
    }
}

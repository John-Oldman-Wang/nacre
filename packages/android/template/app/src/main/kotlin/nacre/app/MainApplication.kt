// The app's process: as soon as it starts, create the runtime and run main.js from the package. The
// runtime lives and dies with the app's process; activities coming and going are reported to JS by
// the runtime through events (activitycreate / activitydestroy on application), not handled here
package nacre.app

import android.app.Application
import nacre.runtime.NacreRuntime

class MainApplication : Application() {
    // One per process; it only goes away with the process, never closed
    private lateinit var runtime: NacreRuntime

    override fun onCreate() {
        super.onCreate()
        runtime = NacreRuntime.create(this)
        val source = assets.open("main.js").use { it.readBytes() }
        runtime.evaluate("main.js", source)
    }
}

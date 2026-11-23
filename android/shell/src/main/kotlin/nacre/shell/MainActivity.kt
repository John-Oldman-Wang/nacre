// The minimal host shell for development: it only creates the runtime and runs the main.js in the
// package.
// Once there is a CLI, it moves into the CLI's template; lifecycle and system events will be
// forwarded to JS then.
package nacre.shell

import android.os.Bundle
import androidx.activity.ComponentActivity
import nacre.runtime.NacreRuntime

class MainActivity : ComponentActivity() {
    private var runtime: NacreRuntime? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val rt = NacreRuntime.create(this)
        runtime = rt
        val source = assets.open("main.js").use { it.readBytes() }
        rt.evaluate("main.js", source)
    }

    override fun onDestroy() {
        runtime?.close()
        runtime = null
        super.onDestroy()
    }
}

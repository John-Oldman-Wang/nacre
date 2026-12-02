// The app's activity. It extends NacreActivity, which is what makes the runtime hand it to JS
// (activitycreate); what goes on the page is decided entirely by JS in activitycreate.
//
// It does only one thing here: install the splash screen (AndroidX core-splashscreen), so Android
// 11 gets the same system splash screen as 12 and later. It must be called before super.onCreate:
// it reads the activity's splash screen theme, then switches the theme back to the app's
package nacre.app

import android.os.Bundle
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import nacre.runtime.NacreActivity

class MainActivity : NacreActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
    }
}

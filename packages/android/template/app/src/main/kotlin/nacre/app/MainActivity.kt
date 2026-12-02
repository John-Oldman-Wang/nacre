// The app's activity. It extends NacreActivity, which is what makes the runtime hand it to JS
// (activitycreate); nothing is written in it, and what goes on the page is decided entirely by JS
// in activitycreate
package nacre.app

import nacre.runtime.NacreActivity

class MainActivity : NacreActivity()

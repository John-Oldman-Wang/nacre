package nacre.push

import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

class PushMessagingService : FirebaseMessagingService() {

    override fun onCreate() {
        super.onCreate()
        // If a background wakeup starts this Service directly, ensure FirebaseApp is ready
        runCatching { PushState.ensureFirebaseApp(applicationContext) }
    }

    override fun onNewToken(token: String) {
        PushState.onNewToken(token)
    }

    override fun onMessageReceived(message: RemoteMessage) {
        PushState.onMessage(message)
    }
}

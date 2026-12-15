package nacre.push

import nacre.runtime.NativeModule
import nacre.runtime.NativeModuleContext
import nacre.runtime.NativeModuleProvider

class PushModuleProvider : NativeModuleProvider {
    override fun nativeModules(context: NativeModuleContext): List<NativeModule> {
        val app = context.application
        val module = NativeModule("android-push")

        module.addMethod("getAutoInitEnabled") {
            PushState.getAutoInitEnabled(app)
        }
        module.addMethod("setAutoInitEnabled") { args ->
            PushState.setAutoInitEnabled(app, args.firstOrNull())
            null
        }
        module.addMethod("getInitialNotification") {
            PushState.consumeInitialNotification()
        }

        module.addAsyncMethod("getToken") { _, promise ->
            PushState.getToken(app, promise)
        }
        module.addAsyncMethod("deleteToken") { _, promise ->
            PushState.deleteToken(app, promise)
        }
        module.addAsyncMethod("subscribeToTopic") { args, promise ->
            PushState.subscribeToTopic(app, args.firstOrNull(), promise)
        }
        module.addAsyncMethod("unsubscribeFromTopic") { args, promise ->
            PushState.unsubscribeFromTopic(app, args.firstOrNull(), promise)
        }

        module.addEvent("token")
        module.addEvent("message")
        module.addEvent("notificationopen")

        PushState.install(app, context.currentActivity, module)
        return listOf(module)
    }
}

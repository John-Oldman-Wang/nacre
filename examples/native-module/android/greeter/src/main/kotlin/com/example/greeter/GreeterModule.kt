// The native half of the greeter module. It uses only Nacre's public classes
// (nacre.runtime.NativeModule and its companions), like any third-party module.
//
// The runtime finds GreeterModuleProvider through the <meta-data> in AndroidManifest.xml, and asks
// it for its modules the first time JS reads application.nativeModules.
package com.example.greeter

import android.os.Handler
import android.os.Looper
import nacre.runtime.NativeModule
import nacre.runtime.NativeModuleContext
import nacre.runtime.NativeModuleException
import nacre.runtime.NativeModuleProvider
import java.util.concurrent.Executors

class GreeterModuleProvider : NativeModuleProvider {
    override fun nativeModules(context: NativeModuleContext): List<NativeModule> {
        val module = NativeModule("greeter")

        // Synchronous: JS gets the return value on the spot. Throwing NativeModuleException makes
        // call() throw an error with that name
        module.addMethod("greet") { args ->
            val name = args.firstOrNull() as? String
            if (name.isNullOrEmpty()) throw NativeModuleException("TypeError", "greet needs a non-empty name")
            "Hello, $name! (from Kotlin)"
        }

        // Asynchronous: the handler runs on the main thread, so move the work to a background thread
        // and settle the promise from there (resolve and reject can be called on any thread)
        module.addAsyncMethod("countPrimes") { args, promise ->
            val limit = args.firstOrNull() as? Double
            when {
                limit == null -> promise.reject("TypeError", "countPrimes needs a number")
                limit > 20_000_000 -> promise.reject("TooLarge", "the limit can be at most 20,000,000", 413)
                else -> background.execute {
                    val started = System.nanoTime()
                    val count = countPrimes(limit.toInt())
                    promise.resolve(mapOf("count" to count, "milliseconds" to (System.nanoTime() - started) / 1_000_000))
                }
            }
        }

        // Events: declare the name, then emit; JS listens with addEventListener('tick', …)
        module.addEvent("tick")
        val main = Handler(Looper.getMainLooper())
        var ticks = 0
        val tick = object : Runnable {
            override fun run() {
                ticks += 1
                module.emit("tick", mapOf("count" to ticks))
                main.postDelayed(this, 1000)
            }
        }
        module.addMethod("startTicking") {
            main.removeCallbacks(tick)
            ticks = 0
            main.postDelayed(tick, 1000)
            null
        }
        module.addMethod("stopTicking") {
            main.removeCallbacks(tick)
            null
        }

        return listOf(module)
    }
}

private val background = Executors.newSingleThreadExecutor()

/** Counts the primes below the limit with a sieve: slow enough on large limits to show that the
 *  work runs off the main thread */
private fun countPrimes(limit: Int): Int {
    if (limit <= 2) return 0
    val composite = BooleanArray(limit)
    var count = 0
    for (n in 2 until limit) {
        if (composite[n]) continue
        count += 1
        var multiple = n.toLong() * n
        while (multiple < limit) {
            composite[multiple.toInt()] = true
            multiple += n
        }
    }
    return count
}

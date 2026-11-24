// One OkHttp client shared by fetch and WebSocket: one connection pool, one set of threads.
package nacre.runtime

import okhttp3.Dispatcher
import okhttp3.OkHttpClient
import java.util.concurrent.TimeUnit

internal object Network {
    // Timeouts are the same as iOS's NSURLSession defaults: it only times out after 60 seconds with
    // no data in or out, and the whole request has no duration limit (the web's fetch has no total
    // duration limit either). OkHttp's default is 10 seconds each, which slower services exceed. Up
    // to 64 concurrent requests per host: OkHttp's default is 5, which would split concurrent
    // requests into several rounds
    val client: OkHttpClient by lazy {
        OkHttpClient.Builder()
            .connectTimeout(60, TimeUnit.SECONDS)
            .readTimeout(60, TimeUnit.SECONDS)
            .writeTimeout(60, TimeUnit.SECONDS)
            .dispatcher(Dispatcher().apply { maxRequestsPerHost = 64 })
            .build()
    }
}

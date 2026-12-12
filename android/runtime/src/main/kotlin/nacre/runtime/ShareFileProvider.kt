// Dedicated FileProvider subclass for Nacre runtime sharing so it does not collide with any
// FileProvider registered by the host app or third-party SDKs during Manifest Merger.
package nacre.runtime

import androidx.core.content.FileProvider

class ShareFileProvider : FileProvider()

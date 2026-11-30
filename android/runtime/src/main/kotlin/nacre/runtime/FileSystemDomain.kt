// File reading and writing: application.fileSystem, class FileSystem. The JS side is in
// builtin/parts/42-filesystem.js.
//
// FileSystem is not a Java class: the file capabilities are scattered across java.nio.file.Files, a
// few Context directories and AssetManager, and no single native object can stand in for it, so the
// runtime uses an object of its own (NacreFileSystem). The functions are the same as on iOS; the
// directories follow Android: files, noBackupFiles, cache.
//
// The project's assets/ is packed into the APK (under app/ in AssetManager); these are not files on
// disk and have no real path. assets gets a fixed prefix /android_asset/app (no such directory
// exists on the phone, so it cannot collide with a real path); the reading functions recognize it
// and read from the APK; write, remove, move and copy into it throw ReadOnlyFileSystemException.
//
// Everything is done on a background thread and settled back on the main thread. Errors do not
// reject the Promise; instead they resolve with {"@error": {...}}: the rejection interface only
// carries a name and a message and cannot carry the Java exception's class name; the JS side builds
// a DOMException from it and turns the Java exception into the cause.
package nacre.runtime

import android.app.Application
import android.content.res.AssetManager
import org.json.JSONArray
import org.json.JSONObject
import java.io.FileNotFoundException
import java.io.IOException
import java.nio.file.AccessDeniedException
import java.nio.file.DirectoryNotEmptyException
import java.nio.file.FileAlreadyExistsException
import java.nio.file.FileVisitResult
import java.nio.file.Files
import java.nio.file.InvalidPathException
import java.nio.file.LinkOption
import java.nio.file.NoSuchFileException
import java.nio.file.NotDirectoryException
import java.nio.file.Path
import java.nio.file.Paths
import java.nio.file.ReadOnlyFileSystemException
import java.nio.file.SimpleFileVisitor
import java.nio.file.StandardCopyOption
import java.nio.file.attribute.BasicFileAttributes
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

// The object behind application.fileSystem. One per process
internal object NacreFileSystem

internal class FileSystemDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        NacreFileSystem::class.java to "FileSystem",
        // application.fileSystem is taken from the App itself, so the App's members ask here too
        Application::class.java to "Application",
    )

    private val work: ExecutorService = Executors.newCachedThreadPool { r ->
        Thread(r, "nacre-fs").apply { isDaemon = true }
    }

    private val assets: AssetManager get() = host.app.assets

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (target is Application && name == "fileSystem") return NacreFileSystem
        return NOT_MINE
    }

    override fun read(target: Any, name: String): String? {
        if (target !== NacreFileSystem) return null
        val path = when (name) {
            "files" -> host.app.filesDir.absolutePath
            "noBackupFiles" -> host.app.noBackupFilesDir.absolutePath
            "cache" -> host.app.cacheDir.absolutePath
            "assets" -> ASSETS
            else -> return null
        }
        return JSONObject.quote(path)
    }

    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !== NacreFileSystem) return false
        val first = args.getOrNull(0) as? String ?: return false
        val second = args.getOrNull(1)
        val op: () -> Unit = when (name) {
            "readText" -> ({ host.settle.json(callId, JSONObject.quote(NacreBlob.decodeUtf8(readBytes(first)))) })
            "readBytes" -> ({ host.settle.bytes(callId, readBytes(first)) })
            "writeText" -> {
                val text = second as? String ?: return false
                ({ write(first, text.toByteArray(Charsets.UTF_8)); done(callId) })
            }
            "writeBytes" -> {
                val data = (objects.getOrNull(1) as? NacreBlob)?.data ?: return false
                ({ write(first, data); done(callId) })
            }
            "exists" -> ({ host.settle.json(callId, exists(first).toString()) })
            "stat" -> ({ host.settle.json(callId, stat(first).toString()) })
            "makeDirectory" -> ({ makeDirectory(first); done(callId) })
            "readDirectory" -> ({ host.settle.json(callId, JSONArray(readDirectory(first)).toString()) })
            "remove" -> ({ remove(first); done(callId) })
            "move" -> {
                val to = second as? String ?: return false
                ({ move(first, to); done(callId) })
            }
            "copy" -> {
                val to = second as? String ?: return false
                ({ copy(first, to); done(callId) })
            }
            else -> return false
        }
        work.execute {
            try {
                op()
            } catch (e: Throwable) {
                host.settle.json(callId, failure(name, first, e).toString())
            }
        }
        return true
    }

    override fun close() {
        work.shutdown()
    }

    private fun done(callId: Int) = host.settle.json(callId, "null")

    // ---- Paths: on disk, or in assets ----

    // For paths in assets returns the name AssetManager uses (app/...); for paths on disk returns
    // null
    private fun assetName(path: String): String? {
        val normalized = Paths.get(path).normalize().toString()
        if (normalized == ASSETS) return ASSET_ROOT
        if (normalized.startsWith("$ASSETS/")) return ASSET_ROOT + normalized.substring(ASSETS.length)
        return null
    }

    private fun readOnly(): Nothing = throw ReadOnlyFileSystemException()

    private fun diskPath(path: String): Path = Paths.get(path)

    // ---- The operations ----

    private fun readBytes(path: String): ByteArray {
        val asset = assetName(path)
        if (asset != null) return assets.open(asset).use { it.readBytes() }
        return Files.readAllBytes(diskPath(path))
    }

    // Write to a temporary file in the same directory first, then rename it into place: if the
    // process is killed halfway, no half-written file is left
    private fun write(path: String, data: ByteArray) {
        if (assetName(path) != null) readOnly()
        val target = diskPath(path)
        val parent = target.toAbsolutePath().parent ?: throw NoSuchFileException(path)
        val temp = Files.createTempFile(parent, ".${target.fileName}.", ".tmp")
        try {
            Files.write(temp, data)
            Files.move(temp, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING)
        } catch (e: Throwable) {
            Files.deleteIfExists(temp)
            throw e
        }
    }

    private fun exists(path: String): Boolean {
        val asset = assetName(path) ?: return Files.exists(diskPath(path))
        return assetIsFile(asset) || assetIsDirectory(asset)
    }

    private fun stat(path: String): JSONObject {
        val asset = assetName(path)
        if (asset != null) {
            // Files in the APK have no modification time
            if (assetIsFile(asset)) {
                val size = assets.open(asset).use { it.readBytes().size }
                return JSONObject().put("size", size).put("isDirectory", false).put("modified", JSONObject.NULL)
            }
            if (assetIsDirectory(asset)) {
                return JSONObject().put("size", 0).put("isDirectory", true).put("modified", JSONObject.NULL)
            }
            throw FileNotFoundException(asset)
        }
        val attrs = Files.readAttributes(diskPath(path), BasicFileAttributes::class.java)
        return JSONObject()
            .put("size", attrs.size())
            .put("isDirectory", attrs.isDirectory)
            .put("modified", attrs.lastModifiedTime().toMillis())
    }

    private fun makeDirectory(path: String) {
        if (assetName(path) != null) readOnly()
        Files.createDirectories(diskPath(path))
    }

    private fun readDirectory(path: String): List<String> {
        val asset = assetName(path)
        if (asset != null) {
            if (assetIsDirectory(asset)) return assets.list(asset)?.toList() ?: emptyList()
            if (assetIsFile(asset)) throw NotDirectoryException(path)
            throw FileNotFoundException(asset)
        }
        return Files.newDirectoryStream(diskPath(path)).use { stream -> stream.map { it.fileName.toString() } }
    }

    // Files are deleted directly; directories together with their contents. A symbolic link deletes
    // only the link itself, without following it
    private fun remove(path: String) {
        if (assetName(path) != null) readOnly()
        val target = diskPath(path)
        if (!Files.exists(target, LinkOption.NOFOLLOW_LINKS)) throw NoSuchFileException(path)
        Files.walkFileTree(target, object : SimpleFileVisitor<Path>() {
            override fun visitFile(file: Path, attrs: BasicFileAttributes): FileVisitResult {
                Files.delete(file)
                return FileVisitResult.CONTINUE
            }
            override fun postVisitDirectory(dir: Path, exc: IOException?): FileVisitResult {
                if (exc != null) throw exc
                Files.delete(dir)
                return FileVisitResult.CONTINUE
            }
        })
    }

    // Rejects if something already exists at the destination (FileAlreadyExistsException); does not
    // overwrite, same as iOS
    private fun move(from: String, to: String) {
        if (assetName(from) != null || assetName(to) != null) readOnly()
        Files.move(diskPath(from), diskPath(to))
    }

    // Directories are copied with their contents. Rejects if something already exists at the
    // destination
    private fun copy(from: String, to: String) {
        if (assetName(to) != null) readOnly()
        val target = diskPath(to)
        val asset = assetName(from)
        if (asset != null) {
            copyAsset(asset, target)
            return
        }
        val source = diskPath(from)
        if (!Files.isDirectory(source)) {
            Files.copy(source, target)
            return
        }
        Files.walkFileTree(source, object : SimpleFileVisitor<Path>() {
            override fun preVisitDirectory(dir: Path, attrs: BasicFileAttributes): FileVisitResult {
                Files.createDirectory(target.resolve(source.relativize(dir)))
                return FileVisitResult.CONTINUE
            }
            override fun visitFile(file: Path, attrs: BasicFileAttributes): FileVisitResult {
                Files.copy(file, target.resolve(source.relativize(file)))
                return FileVisitResult.CONTINUE
            }
        })
    }

    private fun copyAsset(asset: String, target: Path) {
        if (assetIsFile(asset)) {
            if (Files.exists(target, LinkOption.NOFOLLOW_LINKS)) throw FileAlreadyExistsException(target.toString())
            assets.open(asset).use { Files.copy(it, target) }
            return
        }
        if (!assetIsDirectory(asset)) throw FileNotFoundException(asset)
        Files.createDirectory(target)
        for (child in assets.list(asset) ?: emptyArray()) copyAsset("$asset/$child", target.resolve(child))
    }

    // AssetManager cannot tell "empty directory" from "not a directory": what can be opened is a
    // file, what lists something is a directory
    private fun assetIsFile(asset: String): Boolean = try {
        assets.open(asset).close()
        true
    } catch (_: IOException) {
        false
    }

    private fun assetIsDirectory(asset: String): Boolean = assets.list(asset)?.isNotEmpty() == true

    // ---- Errors ----

    private fun failure(op: String, path: String, e: Throwable): JSONObject {
        val name = errorName(e)
        val detail = e.message ?: e.javaClass.simpleName
        val error = JSONObject()
            .put("name", name)
            .put("message", "$op: ${PHRASES[name] ?: "failed"}: $path")
            .put("exception", e.javaClass.simpleName)
            .put("detail", detail)
        return JSONObject().put("@error", error)
    }

    // Java exception -> Web DOMException name (same table as iOS). For an IOException reported
    // directly by a system call only the errno name in the message can be checked
    private fun errorName(e: Throwable): String = when (e) {
        is NoSuchFileException, is FileNotFoundException -> "NotFoundError"
        is AccessDeniedException -> "NotAllowedError"
        is FileAlreadyExistsException, is DirectoryNotEmptyException -> "InvalidModificationError"
        is ReadOnlyFileSystemException -> "NoModificationAllowedError"
        is NotDirectoryException, is InvalidPathException -> "TypeMismatchError"
        is IOException -> {
            val text = e.message ?: ""
            when {
                "ENOSPC" in text || "No space left" in text -> "QuotaExceededError"
                "EROFS" in text || "Read-only file system" in text -> "NoModificationAllowedError"
                "EISDIR" in text || "Is a directory" in text -> "TypeMismatchError"
                "EACCES" in text || "Permission denied" in text -> "NotAllowedError"
                else -> "OperationError"
            }
        }
        else -> "OperationError"
    }

    companion object {
        const val ASSETS = "/android_asset/app"
        // Location of the project's assets/ in the APK (the same as PROJECT_ASSETS in ImageDomain
        // and TextDomain)
        const val ASSET_ROOT = "app"

        private val PHRASES = mapOf(
            "NotFoundError" to "no such file or directory",
            "NotAllowedError" to "permission denied",
            "InvalidModificationError" to "something already exists at the destination",
            "NoModificationAllowedError" to "read-only",
            "TypeMismatchError" to "not the expected kind of path",
            "QuotaExceededError" to "no space left on the device",
        )
    }
}

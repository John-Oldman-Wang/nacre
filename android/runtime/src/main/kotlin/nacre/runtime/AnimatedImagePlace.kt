// How an animated image looks in one place: it draws the single decoded AnimatedImageDrawable. Used
// by the image group (ImageDomain.kt).
//
// A Drawable from the appearance group gets one native object built from its state for each view it
// is used on (a "place"). Animated images cannot work that way: the native object exists first, at
// decode time, and carries the decoder and the playback position, so a second one cannot be built
// from state. So an animated image has only one native object, and each place is a thin Drawable
// here that draws it: several views show the same frame and play together.
//
// - The animated image's own bounds are fixed at its intrinsic size; each place scales it to its
//   own bounds with a canvas transform in draw: the animated image has only one set of bounds, so
//   views of different sizes cannot each set their own.
// - Alpha and tint belong to each place (ImageView's imageAlpha and colorFilter are set on the
//   place) and are applied around the draw: the animated image has only one alpha and one tint,
//   shared by all places.
// - Auto-mirroring (isAutoMirrored) is the image's, but each place flips it by its own view's layout
//   direction.
// - The animated image has only one Drawable.Callback (held weakly); it is replaced with a
//   forwarder: when the image needs redrawing, every place redraws. From Android 9, on a
//   hardware-accelerated canvas the render thread plays the animation, and later frames no longer
//   need to notify the view.
package nacre.runtime

import android.graphics.Canvas
import android.graphics.ColorFilter
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.drawable.AnimatedImageDrawable
import android.graphics.drawable.Drawable
import android.os.Handler
import android.os.Looper
import android.view.View
import java.lang.ref.WeakReference
import java.util.WeakHashMap

internal class AnimatedImagePlace(val image: AnimatedImageDrawable) : Drawable() {

    private var placeAlpha = 255
    private var placeFilter: ColorFilter? = null
    private val layerPaint = Paint()

    init {
        // The intrinsic-size bounds only need to be set once (every place sets the same thing)
        val w = image.intrinsicWidth
        val h = image.intrinsicHeight
        if (image.bounds.width() != w || image.bounds.height() != h) image.setBounds(0, 0, w, h)
        Forwarder.of(image).add(this)
    }

    override fun draw(canvas: Canvas) {
        val b = bounds
        val w = image.intrinsicWidth
        val h = image.intrinsicHeight
        if (b.isEmpty || w <= 0 || h <= 0 || placeAlpha == 0) return
        val count = if (placeAlpha < 255 || placeFilter != null) {
            layerPaint.alpha = placeAlpha
            layerPaint.colorFilter = placeFilter
            canvas.saveLayer(b.left.toFloat(), b.top.toFloat(), b.right.toFloat(), b.bottom.toFloat(), layerPaint)
        } else {
            canvas.save()
        }
        canvas.translate(b.left.toFloat(), b.top.toFloat())
        // Auto-mirroring belongs to the image but the layout direction to each place (the view it is
        // on), so the flip is done here; the image's own layout direction stays left to right
        if (image.isAutoMirrored && layoutDirection == View.LAYOUT_DIRECTION_RTL) {
            canvas.translate(b.width().toFloat(), 0f)
            canvas.scale(-1f, 1f)
        }
        canvas.scale(b.width().toFloat() / w, b.height().toFloat() / h)
        image.draw(canvas)
        canvas.restoreToCount(count)
    }

    override fun isAutoMirrored(): Boolean = image.isAutoMirrored

    override fun onLayoutDirectionChanged(layoutDirection: Int): Boolean {
        if (image.isAutoMirrored) invalidateSelf()
        return image.isAutoMirrored
    }

    override fun getIntrinsicWidth(): Int = image.intrinsicWidth
    override fun getIntrinsicHeight(): Int = image.intrinsicHeight

    override fun setAlpha(alpha: Int) {
        if (alpha == placeAlpha) return
        placeAlpha = alpha
        invalidateSelf()
    }

    override fun getAlpha(): Int = placeAlpha

    override fun setColorFilter(colorFilter: ColorFilter?) {
        placeFilter = colorFilter
        invalidateSelf()
    }

    override fun getColorFilter(): ColorFilter? = placeFilter

    @Deprecated("Deprecated in Java")
    override fun getOpacity(): Int = PixelFormat.TRANSLUCENT

    // The animated image's callback: one per image, forwarding to each of its current places. The
    // image holds the callback only weakly, so this table holds it strongly; the forwarder holds
    // each place only weakly, so a place goes away once its view lets go of it
    private class Forwarder : Callback {
        private val places = ArrayList<WeakReference<AnimatedImagePlace>>()
        private val handler = Handler(Looper.getMainLooper())

        fun add(place: AnimatedImagePlace) {
            places.removeAll { it.get() == null }
            places.add(WeakReference(place))
        }

        override fun invalidateDrawable(who: Drawable) {
            for (ref in places.toList()) ref.get()?.invalidateSelf()
        }

        // With software drawing the animated image schedules its next frame itself (with hardware
        // acceleration the render thread plays it, not through here)
        override fun scheduleDrawable(who: Drawable, what: Runnable, `when`: Long) {
            handler.postAtTime(what, who, `when`)
        }

        override fun unscheduleDrawable(who: Drawable, what: Runnable) {
            handler.removeCallbacks(what, who)
        }

        companion object {
            private val forwarders = WeakHashMap<AnimatedImageDrawable, Forwarder>()

            fun of(image: AnimatedImageDrawable): Forwarder = forwarders.getOrPut(image) {
                Forwarder().also { image.callback = it }
            }
        }
    }
}

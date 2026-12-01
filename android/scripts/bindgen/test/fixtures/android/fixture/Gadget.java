// bindgen sample: one of each of the common patterns in android.jar. The Chinese comments are
// deliberately kept too (English in parentheses)
package android.fixture;

import android.annotation.NonNull;
import android.annotation.Nullable;

public class Gadget extends Base {
    public static final int HORIZONTAL = 0;
    public static final int VERTICAL = 1;
    public static final int OVER_SCROLL_ALWAYS = 0;
    public static final int OVER_SCROLL_IF_CONTENT_SCROLLS = 1;
    public static final int OVER_SCROLL_NEVER = 2;
    public static final int EDGE_TOP = 1;
    public static final int EDGE_BOTTOM = 2;
    public static final String NAME = "gadget";

    public Gadget() {}
    public Gadget(int size) {}

    // getter 和 setter 合成一个属性 (a getter and setter merge into one property)
    public int getOrientation() { return 0; }
    public void setOrientation(int orientation) {}
    // is 开头的 getter：照 Kotlin，属性名带 is (a getter starting with is: like Kotlin, the property name
    // keeps is)
    public boolean isEnabled() { return true; }
    public void setEnabled(boolean enabled) {}
    // 只有 setter (setter only)
    public void setLabel(@Nullable CharSequence label) {}
    // 只有 getter (getter only)
    public float getProgress() { return 0f; }
    // 颜色 (color)
    public void setTint(int color) {}
    public int getTint() { return 0; }
    // 取值范围 (value range)
    public void setAlpha(float alpha) {}
    public float getAlpha() { return 1f; }
    // 位掩码 (bitmask)
    public void setEdges(int edges) {}
    public int getEdges() { return 0; }
    // 枚举，前缀要去掉 (enum; the prefix must be removed)
    public void setOverScrollMode(int mode) {}
    public int getOverScrollMode() { return 0; }
    // 开头是缩写 (starts with an abbreviation)
    public void setURLString(@NonNull String url) {}
    public String getURLString() { return ""; }
    // 对象属性 (object property)
    public void setChild(@Nullable Base child) {}
    @Nullable public Base getChild() { return null; }
    // 重载 (overloads)
    public void scrollTo(int x, int y) {}
    public void scrollTo(int x, int y, boolean animated) {}
    // 普通方法 (ordinary methods)
    public boolean canScroll(int direction) { return false; }
    public void reset() {}
    // 监听器 (listeners)
    public void setOnTapListener(@Nullable OnTapListener listener) {}
    public void addChangeListener(@NonNull ChangeListener listener) {}
    public void removeChangeListener(@NonNull ChangeListener listener) {}
    // 静态方法 (static method)
    public static Gadget create(int size) { return new Gadget(size); }
    // 废弃的 (deprecated)
    @Deprecated public void setOld(int v) {}
    // 新版本才有的（api-versions 里写的是 33） (only in newer versions; api-versions says 33)
    public void setFresh(boolean v) {}
    // 保护的、合成的不要 (protected and synthetic ones are left out)
    protected void onDraw() {}
    // 重写父类的：算父类的，不算这个类自己的 (overrides a superclass method: belongs to the superclass, not to this
    // class)
    @Override public void setVisible(boolean visible) {}
    // 系统来调的回调（覆写点）：JS 不调 (callbacks the system calls (override points): JS does not call them)
    public void onAttached() {}
    public boolean dispatchPoke(int v) { return false; }

    public interface OnTapListener {
        void onTap(Gadget gadget);
    }

    public interface ChangeListener {
        void onChange(Gadget gadget, int value);
    }

    public enum Mode { FIT_CENTER, CENTER_CROP, MATRIX }

    public void setMode(@NonNull Mode mode) {}
    // 可能是 null 的枚举、long (nullable enum, long)
    public void setFallback(@Nullable Mode mode) {}
    @Nullable public Mode getFallback() { return null; }
    // setter 不收 null、getter 可能给 null：读的时候照 getter 判空 (the setter does not accept null but the
    // getter may return null: check for null when reading, per the getter)
    public void setStrict(@NonNull Mode mode) {}
    @Nullable public Mode getStrict() { return null; }
    public void setDuration(long ms) {}
    public long getDuration() { return 0L; }
    public Mode getMode() { return Mode.FIT_CENTER; }
}

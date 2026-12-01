// A view in the samples: its properties go through registered state
package android.fixture;

import android.view.View;

public class Knob extends View {
    public static final int STYLE_PLAIN = 0;
    public static final int STYLE_RAISED = 1;

    public Knob() {}
    public Knob(int size) {}
    public void setStyle(int style) {}
    public int getStyle() { return 0; }
    public void setTurns(float turns) {}
    public float getTurns() { return 0f; }
    public void setTitle(CharSequence title) {}
    public CharSequence getTitle() { return ""; }
    public void setRingColor(int color) {}
    public int getRingColor() { return 0; }
    public boolean isSpinning() { return false; }
    public void spin(boolean clockwise) {}
    // The constants are in another class: the draft must import that class
    public void setLean(int lean) {}
    public void setMode(Gadget.Mode mode) {}
}

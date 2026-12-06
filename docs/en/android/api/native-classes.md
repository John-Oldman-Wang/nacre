---
type: concept
---

# Native classes

**Native classes** represent classes provided by the Android system: views (`View`), text (`TextView`), layout containers (`LinearLayout`), activities (`Activity`), and so on. They hang directly on the global object, their names are the Java class names, and in JS you can use them by writing `new TextView()`.

This page covers the rules common to all native classes: how the names come about, which kinds of members there are, how a view is put into an activity, which classes can't be created with `new`, and whether you can extend them. For each class's own members, see its class page.

## Class and member names

**Class names are the Java class names, without the package name.** `android.widget.TextView` is `TextView` in JS, and `android.graphics.drawable.GradientDrawable` is `GradientDrawable`.

**Names that collide with existing JS or Web names get an `A` in front.** `android.graphics.ImageDecoder` has the same name as the Web's `ImageDecoder`, so in JS it is called [`AImageDecoder`](a-image-decoder.md). Names that don't collide don't get one.

**A getter and setter pair becomes one property.** Java's `getText()` and `setText()` are one property `text` in JS: reading is the get, and writing is the set. Boolean properties keep Java's `is` prefix: `isEnabled`, `isClickable`. A setter on its own is also a property.

**Methods with many parameters take an options object.** With more than two parameters, or with parameters that can be omitted, they're written as an options object whose member names are the meaning of the parameters:

```js
const root = new LinearLayout();
const first = new TextView();
const second = new TextView();
root.addView(second);
root.addView(first, { index: 0 });
console.log(root.children[0] === first);
```

**Result**: The console prints `true`. `first` was inserted in front of `second`.

**No value is `null`.** Where Java uses a special number such as -1 or 0 to mean "none", JS uses `null`.

**Integer constants are written as strings.** Java's `LinearLayout.VERTICAL` is `'vertical'` in JS. See [Enums](enums.md).

## The four kinds of members

Every member belongs to one of the four kinds below. The class pages and member pages say which kind each member is.

| Kind | What it is | While the view is free | Examples |
| --- | --- | --- | --- |
| State | A value that JS writes and JS reads. What you read back is always what you wrote | Reads and writes as usual | `text`, `paddingTop`, `orientation` |
| Layout value | A result that can only be computed with an activity: the position and size after layout, a measured size | `null` | `frame`, `measure()` |
| Action | Makes the system do something right now | Throws `InvalidStateError` | `focus()`, `performClick()` |
| Event | Something that happened, listened for with `addEventListener()` | Registers as usual, and starts receiving once it's in an activity | `click`, `layoutchange` |

A few notes:

- **State reads back what you wrote.** Write a color `'#3366CC'` and it reads back `'#3366CC'`; a length reads back the number of dp you wrote, not the number after conversion to pixels.
- **For state the system can also change, a view in an activity reads the system's current value.** Text in an input that the user changes, a scroll position that a finger drags, and a position that an animation is changing are all of this kind. When the view is taken off, the value at that moment stays in JS.
- **Anything that can be written as state is written as state.** In Java, "call a method to set it" is a writable property in JS; only things that make the system do something right now are methods.

## A view is created free

`new TextView()` takes no arguments, and the view it creates is **free**: it has no native view yet and doesn't belong to any activity.

```js
const label = new TextView();
label.text = 'Not in an activity yet';
console.log(label.activity, label.text);
```

**Result**: The console prints `null Not in an activity yet`. A free view can also read and write state.

A view is **attached** after it is put into an activity's tree: write [`activity.contentView`](activity/contentview.md), or add it to a parent view that is already attached. At the moment of attaching, the runtime creates the native view on this activity, applies all the state written in JS to it, and then installs the listeners. When it's taken off the tree, the view becomes free again, and its state and listeners stay in JS and are applied again the next time it's attached.

| | Free | Attached |
| --- | --- | --- |
| `view.activity` | `null` | The activity it's in |
| State | Reads and writes values in JS | Reads and writes values in JS, and sets them on the system as it writes |
| Layout values | `null` | Values computed by the system |
| Actions | Throw `InvalidStateError` | Run |
| Events | Only the listeners are recorded | Receive events |

So the code that builds an interface can first build the tree and set the properties on free views, and write it into `contentView` once at the end.

### The tree is kept in JS

The parent-child relationships of views are kept on the JS side, and trees can be built even among free views:

- [`parent`](view/parent.md): the parent view, `null` when there is none.
- [`children`](view-group/children.md): the array of a `ViewGroup`'s child views. The array is frozen, and when the tree hasn't changed you get the same array every time you read it.
- [`addView()`](view-group/addview.md), [`removeView()`](view-group/removeview.md), [`removeAllViews()`](view-group/removeallviews.md): change the tree.

Adding a view that already has a parent moves it over. When the tree would be wrong, `DOMException` is thrown:

```js
const outer = new LinearLayout();
const inner = new LinearLayout();
outer.addView(inner);
try {
  inner.addView(outer);
} catch (err) {
  console.log(err instanceof DOMException, err.name);
}
```

**Result**: The console prints `true HierarchyRequestError`. Adding an ancestor as a child would make a cycle, so it's rejected and the tree doesn't change.

Only subclasses of [`ViewGroup`](view-group.md) can hold any number of child views. [`ScrollView`](scroll-view.md) holds only one piece of content; it has no `addView()`, and its content is written on its `contentView`.

## Defaults are Android's defaults

A view is created without the system theme's styles. Each property's default is the value of an Android view without a theme, readable even while free, and is written in the "Value" section of each member page. For example, `TextView`'s default text size, text color, and padding, and whether a layout container clips its children, all follow Android's defaults, which differ from CSS defaults.

## Classes that can't be created with `new`

Some objects can only be created by the system, and JS gets them from other objects:

| Class | Where to get it |
| --- | --- |
| [`Application`](application.md) | The global `application`, of which there is only one |
| [`Activity`](activity.md) | `e.activity` of the `activitycreate` event, or `application.activities` |
| Snapshots such as [`Configuration`](configuration.md) and [`WindowInsets`](window-insets.md) | You get one each time you read the corresponding property |

`new` on these classes throws `TypeError`:

```js
try {
  // @ts-expect-error An activity can only be created by the system
  new Activity();
} catch (err) {
  console.log(String(err));
}
```

**Result**: The console prints `TypeError: Illegal constructor: Activity is created by the system, not by new`.

[`ViewGroup`](view-group.md) is an abstract class, and `new ViewGroup()` throws `TypeError: Illegal constructor: ViewGroup is abstract and cannot be constructed; extend a concrete class such as LinearLayout`. For a container, use its subclasses `LinearLayout`, `FrameLayout`, and `ConstraintLayout`.

## Inheritance

A JS class can extend a native class, to wrap a group of configured views into one class:

```js
class Badge extends TextView {
  constructor() {
    super();
    this.textSize = 12;
    this.paddingStart = 8;
    this.paddingEnd = 8;
  }
  /** @param {number} count */
  show(count) {
    this.text = count > 99 ? '99+' : String(count);
  }
}

const badge = new Badge();
badge.show(120);
console.log(badge.text, badge instanceof TextView);
```

**Result**: The console prints `99+ true`.

Inheritance exists only at the JS level:

- **What the system creates is the nearest native class on the prototype chain.** When `Badge` is put in an activity, what's in the system is a plain `TextView`. What you read back from `parent` and `children` is still the same `Badge` object, with the subclass's methods and fields intact.
- **Methods overridden in the subclass are never called by the system.** The only way the system tells JS something is through events. If you write an `onDraw()` in a subclass, the system won't call it.
- **The runtime doesn't go through overridden methods to dispatch events either.** If a subclass overrides `dispatchEvent()`, `addEventListener()` or `removeEventListener()`, the system's events still reach the listeners; only calls written in JS go through the override. This is the same as a custom element overriding `dispatchEvent()` in the browser.
- **Abstract classes and classes created by the system can't be created with `new` even when extended.** A class that directly extends `ViewGroup` or `Activity` throws `TypeError` on `new`.

You can do the same thing without inheritance: write a function that creates and configures a view and returns it. The two ways have the same effect; choose according to how you organize your code.

## You can attach your own data

Instances of native classes are ordinary JS objects, and you can attach your own properties to them:

```js
const row = new TextView();
/** @type {any} */ (row).itemId = 42;
```

**Effect**: `row` has an extra `itemId`, and the interface doesn't change. As long as the view is still in the interface, or JS still references it, this property stays.

This is also why a misspelled property name doesn't throw: `label.txet = 'Hi'` just attaches one more property. After installing `@nacrejs/types`, type checking reports an error on that line. When writing code in TypeScript that attaches your own data, use a `WeakMap` keyed by the view, or use inheritance to declare the fields on the subclass, so that type checking can understand it.

## When objects are reclaimed

- An object that nothing references is reclaimed automatically, with no manual release.
- A view in the interface is held by its parent view or its activity, so you don't need to keep another reference.
- The same native object always corresponds to the same JS object, so you can compare with `===`.

## Comparison with Android's native style

| Java | JS |
| --- | --- |
| `new TextView(context)` | `new TextView()` |
| `tv.setText("Hi")` / `tv.getText()` | `tv.text = 'Hi'` / `tv.text` |
| `v.setEnabled(false)` / `v.isEnabled()` | `v.isEnabled = false` / `v.isEnabled` |
| `layout.setOrientation(LinearLayout.VERTICAL)` | `layout.orientation = 'vertical'` |
| `parent.addView(child, 0)` | `parent.addView(child, { index: 0 })` |
| `parent.getChildAt(0)` / `getChildCount()` | `parent.children[0]` / `parent.children.length` |
| `activity.setContentView(root)` | `activity.contentView = root` |
| `new ImageDecoder…` (`android.graphics.ImageDecoder`) | `AImageDecoder` |

## See also

- [How the runtime works](how-it-works.md): an activity's life, events, errors, argument conversion
- [Enums](enums.md): integer constants written as strings
- [Units](units.md): why lengths are in dp
- [`View`](view.md): the base class of all views
- [Placing views on the screen](../guides/views.md)

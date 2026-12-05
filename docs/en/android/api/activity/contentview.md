---
type: reference
native: "android.app.Activity#setContentView"
---

# `Activity`: `contentView` property

The **`contentView`** property is the content of the activity: a view. The view you write into it and its whole subtree are shown in this activity's window.

## Value

A view ([`View`](../view.md) or a subclass of it), or `null`.

- **Readable**: what you read is the view you wrote. It is `null` right after the activity is created.
- **Writable**: write a view and it, with its whole subtree, is attached to this activity; the original content is taken off and becomes free again. Writing `null` or `undefined` takes the content off and the activity becomes empty.
- If the view you write was under another parent view, or was the content of another activity, it is first moved out from there.
- Writing the same view that is already there changes nothing.
- For a view that is the content, [`parent`](../view/parent.md) is `null` and [`activity`](../view/activity.md) is this activity.
- By default the content fills the whole window, including under the status bar and navigation bar. To keep it from being covered, add padding according to [`windowInsets`](windowinsets.md); see [Avoid the system bars and display cutout](../../guides/window-insets.md).
- Content written in the callback of [`activitycreate`](../application/activitycreate-event.md) is in time for the first frame: it is there when the activity is first shown.
- After the content is taken out of this activity's tree (replaced by something else, `null` written, or added to another parent view), `contentView` follows: when it is added to another parent view, the activity's `contentView` becomes `null`.

For what attaching and taking off a view mean, see [Native classes](../native-classes.md#a-view-is-created-free).

### Invalid values

- Writing a value that is not a view (a string, a plain object) throws `TypeError: Failed to set the 'contentView' property on 'Activity': the value is not of type 'View'.`, and `contentView` doesn't change.

### After the activity is destroyed

- Reads `null`. The original content becomes a free view again; the tree in JS (`children`, `parent`) doesn't change, and it can be put in another activity.
- Writing a view throws a `DOMException` whose `name` is `InvalidStateError`: `Failed to set the 'contentView' property on 'Activity': the activity has been destroyed`. A view that couldn't be written stays where it was.
- Writing `null` or `undefined` does nothing.
- Writing a value that is not a view still throws the `TypeError` above.

## Examples

### Put content in when the activity arrives

```js
application.addEventListener('activitycreate', (e) => {
  const screen = new LinearLayout();
  screen.orientation = 'vertical';
  screen.paddingTop = 80;

  const title = new TextView();
  title.text = 'Home';
  title.textSize = 24;
  screen.addView(title);

  e.activity.contentView = screen;
});
```

**Effect**: When the activity is first shown, the word "Home" is already at the top of the screen.

### Replace the content

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const home = new TextView();
  home.text = 'Home';
  home.paddingTop = 80;
  const detail = new TextView();
  detail.text = 'Details';
  detail.paddingTop = 80;

  activity.contentView = home;
  home.addEventListener('click', () => {
    activity.contentView = detail;
    console.log(home.activity, detail.activity === activity);
  });
});
```

**Effect**: Tapping "Home" replaces the activity's content with "Details", and the console prints `null true`: the view that was taken off becomes free again, and the view put on is attached to this activity.

## Corresponding Android API

`Activity.setContentView(view)`. Here it is a readable and writable property, and what you read is the view you wrote. Writing `null` takes the content off.

## See also

- [`Activity`](../activity.md)
- [`activitycreate`](../application/activitycreate-event.md): put the content here
- [Native classes](../native-classes.md): what free and attached mean for a view
- [`windowInsets`](windowinsets.md): the part of the content covered by system bars

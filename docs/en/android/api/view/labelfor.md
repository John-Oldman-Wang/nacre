---
type: reference
native: "android.view.View#setLabelFor"
---

# `View`: `labelFor` property

The **`labelFor`** property says which view this piece of text is the **label** for, usually the line of description in front of an input field. When the screen reader (TalkBack) stops on that input field, it reads out this label, so the user knows what the field is for.

## Value

A view, or `null`. Write it on the label; the value is the view being described.

- Readable: yes. What you read back is the view object you wrote.
- Writable: yes. It can be written while the view is free, and the view pointed to can also be free.
- Default: `null`.
- It takes effect only when both views are in the same activity. When the view pointed to isn't in this activity, it doesn't report an error; the screen reader just can't find it.
- What the screen reader actually says is **not verified on a device**.

### Invalid values

When it is neither a view nor `null`, it throws `TypeError` and the value doesn't change:

- A string (such as an id): `labelFor: expected a View or null, got "field"`.
- A plain object: `labelFor: expected a View or null, got Object`.

`undefined` gives `null`.

## Examples

```js
const label = new TextView();
label.text = 'Phone number';
const phone = new EditText();
label.labelFor = phone;
console.log(label.labelFor === phone);
```

**Result**: The console prints `true`. After the two views are put in the same activity, when the screen reader stops on `phone` it says "Phone number". The spoken part is **not verified on a device**.

## Corresponding Android API

`View.setLabelFor(int)` and `getLabelFor()`. Java takes the id of another view; here it takes the view directly, with no need to assign the view an id.

## See also

- [`EditText`](../edit-text.md): the input field
- [Make the screen reader read your interface correctly](../../guides/accessibility.md)

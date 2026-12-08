// The demo: plain React (useState, useEffect, keys, a controlled input) drawing Android views
// through the renderer in reconciler.js. The tags are native classes; see that file for the rules.
import { useEffect, useMemo, useState } from 'react';

const BOLD = Typeface.create(null, { weight: 700 });
/** The cards' background: one Drawable can be the background of several views */
const CARD = new GradientDrawable();
CARD.color = '#ffffff';
CARD.cornerRadius = 12;
/** @type {TextView['gravity']} */
const CENTER = ['centerHorizontal', 'centerVertical'];
/** @type {LinearLayout['gravity']} */
const MIDDLE = ['centerVertical'];
// `layout` says how a view sits in its parent LinearLayout (in dp). Constants, so a re-render does
// not write them again (props are compared by identity)
/** @type {Record<string, ViewLayoutInit>} */
const LAYOUT = {
  fullWidth: { width: 'matchParent' },
  card: { width: 'matchParent', margin: { bottom: 16 } },
  share: { width: 0, weight: 1, margin: { start: 4, end: 4 } },
  row: { width: 'matchParent', margin: { top: 4, bottom: 4 } },
  fill: { width: 0, weight: 1 },
  wrap: {},
  gapBelow: { margin: { bottom: 8 } },
};

/**
 * A titled card: a vertical LinearLayout with a rounded background and padding
 * @param {{ title: string, children: import('./host-components').ViewChildren }} props
 */
function Section({ title, children }) {
  return (
    <linearLayout orientation="vertical" background={CARD} layout={LAYOUT.card}
      paddingStart={16} paddingEnd={16} paddingTop={14} paddingBottom={14}>
      <textView textSize={17} typeface={BOLD} textColor="#1c1c1e" layout={LAYOUT.gapBelow}>{title}</textView>
      {children}
    </linearLayout>
  );
}

/**
 * Android's Button widget is not part of Nacre: a button is a TextView with a click listener, and
 * its look (a rounded shape under a ripple) is made in JS. The ripple is per button, so useMemo
 * @param {{ title: string, onClick: () => void, enabled?: boolean, layout?: ViewLayoutInit }} props
 */
function Button({ title, onClick, enabled = true, layout = LAYOUT.share }) {
  const background = useMemo(() => {
    const shape = new GradientDrawable();
    shape.color = '#2f6fed';
    shape.cornerRadius = 8;
    const ripple = new RippleDrawable('#ffffff55');
    ripple.content = shape;
    return ripple;
  }, []);
  return (
    <textView background={background} textColor="#ffffff" textSize={15} gravity={CENTER} layout={layout}
      paddingTop={10} paddingBottom={10} paddingStart={12} paddingEnd={12}
      alpha={enabled ? 1 : 0.4} onClick={enabled ? onClick : undefined}>{title}</textView>
  );
}

function Counter() {
  const [count, setCount] = useState(0);
  // The handlers close over this render's `count`: the renderer swaps in the new listeners on
  // every update, so a tap never sees an old value
  return (
    <Section title="Counter">
      <textView textSize={40} typeface={BOLD} gravity={CENTER} layout={LAYOUT.fullWidth}>{count}</textView>
      <linearLayout orientation="horizontal" layout={LAYOUT.fullWidth}>
        <Button title="−1" onClick={() => setCount(count - 1)} />
        <Button title="Reset" enabled={count !== 0} onClick={() => setCount(0)} />
        <Button title="+1" onClick={() => setCount(count + 1)} />
      </linearLayout>
    </Section>
  );
}

function MirroredInput() {
  const [text, setText] = useState('');
  return (
    <Section title="Controlled text field">
      <editText text={text} hint="Type something" isMultiline={false} imeAction="done" layout={LAYOUT.fullWidth}
        onInput={(e) => setText(e.target.text)} />
      <textView textColor="#6e6e73" layout={LAYOUT.gapBelow}>
        {text === '' ? 'Nothing typed yet' : `You typed "${text}" (${text.length} characters)`}
      </textView>
      <Button title="Clear" enabled={text !== ''} onClick={() => setText('')} layout={LAYOUT.fullWidth} />
    </Section>
  );
}

let nextId = 3;
function DynamicList() {
  const [items, setItems] = useState([{ id: 1, name: 'Item 1' }, { id: 2, name: 'Item 2' }]);
  const newItem = () => ({ id: nextId, name: `Item ${nextId++}` });
  return (
    <Section title={`List (${items.length} items)`}>
      {items.map((item) => (
        // The key keeps each row's native views when rows are added above it
        <linearLayout key={item.id} orientation="horizontal" gravity={MIDDLE} layout={LAYOUT.row}>
          <textView textSize={16} layout={LAYOUT.fill}>{item.name}</textView>
          <Button title="Remove" layout={LAYOUT.wrap} onClick={() => setItems(items.filter((other) => other !== item))} />
        </linearLayout>
      ))}
      <linearLayout orientation="horizontal" layout={LAYOUT.fullWidth}>
        <Button title="Add to top" onClick={() => setItems([newItem(), ...items])} />
        <Button title="Add to bottom" onClick={() => setItems([...items, newItem()])} />
      </linearLayout>
    </Section>
  );
}

/** Starts a timer when it mounts and stops it when it unmounts */
function Ticker() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    console.log('ticker mounted: timer started');
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => {
      clearInterval(timer);
      console.log('ticker unmounted: timer cleared');
    };
  }, []);
  return <textView textSize={16} layout={LAYOUT.gapBelow}>Mounted for {seconds} s</textView>;
}

function EffectToggle() {
  const [mounted, setMounted] = useState(true);
  return (
    <Section title="Effect with cleanup">
      {mounted
        ? <Ticker />
        : <textView textSize={16} textColor="#6e6e73" layout={LAYOUT.gapBelow}>Unmounted: no timer running</textView>}
      <Button title={mounted ? 'Unmount the ticker' : 'Mount the ticker'} layout={LAYOUT.fullWidth}
        onClick={() => setMounted(!mounted)} />
    </Section>
  );
}

export function App() {
  return (
    <>
      <textView textSize={28} typeface={BOLD} textColor="#1c1c1e" layout={LAYOUT.card}>React on Android views</textView>
      <Counter />
      <MirroredInput />
      <DynamicList />
      <EffectToggle />
    </>
  );
}

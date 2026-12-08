/// <reference types="@nacrejs/types/android" />
//
// Your Nacre app. This one file builds the whole UI: a title and a button that counts taps.
// npm start (nacre run) copies it into the app and runs it on an emulator or phone, with
// console.log output in the terminal; edit it and run again.
//
// To use npm packages or TypeScript, bundle them into one file (esbuild with --format=iife) and set
// "entry" in nacre.config.json to that file.

// An activity is the screen Android gives the app. Android can destroy it and create a new one
// (when the user leaves the app, for example), so the UI goes into each one that is created
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const screen = new LinearLayout();
  screen.orientation = 'vertical';
  screen.gravity = ['centerHorizontal', 'centerVertical'];
  screen.background = new ColorDrawable('#ffffff');

  // In a vertical LinearLayout a child is as wide as the layout unless told otherwise: make both as
  // wide as their text, so the layout's gravity centers them
  const title = new TextView();
  title.text = 'Hello, Nacre';
  title.textSize = 28;
  title.textColor = '#1d1d1f';
  title.layout.width = 'wrapContent';

  // A rounded blue background, with the ripple Android shows on a press drawn over it
  const shape = new GradientDrawable();
  shape.color = '#3366cc';
  shape.cornerRadius = 12;
  const ripple = new RippleDrawable('#ffffff55');
  ripple.content = shape;

  const button = new TextView();
  button.text = 'Tap me';
  button.textSize = 18;
  button.textColor = '#ffffff';
  button.background = ripple;
  button.paddingStart = 24;
  button.paddingEnd = 24;
  button.paddingTop = 12;
  button.paddingBottom = 12;
  button.layout.width = 'wrapContent';
  button.layout.margin = { top: 24 };

  let taps = 0;
  button.addEventListener('click', () => {
    taps++;
    title.text = taps === 1 ? 'Tapped once' : 'Tapped ' + taps + ' times';
    console.log('tapped ' + taps);
  });

  screen.addView(title);
  screen.addView(button);
  activity.contentView = screen;

  // Keep clear of the status bar and the navigation bar: pad the screen by what they take up
  const fitBars = () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bars = insets.systemBars;
    screen.paddingTop = bars.top;
    screen.paddingBottom = bars.bottom;
    screen.paddingStart = bars.left;
    screen.paddingEnd = bars.right;
  };
  activity.addEventListener('windowinsetschange', fitBars);
  fitBars();

  console.log('Hello from Nacre');
});

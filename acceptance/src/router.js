// A minimal router that switches pages by path, like a web project.
//
// **It is user-side code, not part of the runtime.** The runtime only exposes
// UINavigationController as is; the "routing" abstraction is built by JS itself. That is the split
// of the two API layers: the lower layer guarantees complete capabilities, and how the upper layer
// is made convenient is up to whoever writes the App (or a community library).
//
// One key design point: **the native stack is the truth.**
// The back button and swipe-back do not go through the router: the user's finger acts directly on
// UIKit and the router does not know about it at all. So it cannot keep an authoritative stack of
// its own; it can only **shrink** its own path stack in show according to
// nav.viewControllers.length. This is the same reasoning as the ownership mirror using ownAll to
// "rebuild a whole level from the native truth".

/**
 * @param {string} pattern Of the form '/detail/:id'
 * @param {string} path Of the form '/detail/42'
 * @returns {Record<string, string> | null} The parameters when it matches
 */
function matchPath(pattern, path) {
  const pp = pattern.split('/').filter(Boolean);
  const parts = path.split('/').filter(Boolean);
  if (pp.length !== parts.length) return null;
  /** @type {Record<string, string>} */
  const params = {};
  for (let i = 0; i < pp.length; i++) {
    if (pp[i].startsWith(':')) params[pp[i].slice(1)] = parts[i];
    else if (pp[i] !== parts[i]) return null;
  }
  return params;
}

/**
 * @typedef {(params: Record<string, string>) => UIViewController} PageFactory
 */

/**
 * @param {UINavigationController} nav A navigation controller that already has its root page
 * @param {Record<string, PageFactory>} routes Path pattern -> function that creates the page
 * @param {string} rootPath The path of the root page
 */
export function createRouter(nav, routes, rootPath) {
  const table = Object.entries(routes);
  /** @type {string[]} */
  const paths = [rootPath];
  /** @type {((path: string, depth: number) => void)[]} */
  const watchers = [];

  // The back button, swipe-back and popToRoot only show up here, so shrink according to the truth
  // of the native stack
  nav.addEventListener('show', () => {
    while (paths.length > nav.viewControllers.length) paths.pop();
    const path = paths[paths.length - 1];
    for (const fn of watchers) fn(path, paths.length);
  });

  return {
    /** Current path */
    get path() { return paths[paths.length - 1]; },
    /** Stack depth, the same as nav.viewControllers.length */
    get depth() { return paths.length; },

    /**
     * Goes forward one page. Throws if the path is not registered: the same attitude as the runtime
     * rejecting unknown enum values
     */
    push(/** @type {string} */ path) {
      for (const [pattern, make] of table) {
        const params = matchPath(pattern, path);
        if (params === null) continue;
        const page = make(params);
        paths.push(path);
        nav.pushViewController(page, { animated: true });
        return page;
      }
      throw new Error('no route matches ' + path);
    },

    /** Goes back one page. Takes the same path as tapping the back button or swiping back */
    back() { nav.popViewController({ animated: true }); },

    /** Back to the root */
    home() { nav.popToRootViewController({ animated: true }); },

    /**
     * Called once whenever the path changes (including changes caused by the back button and
     * swipe-back)
     */
    onChange(/** @type {(path: string, depth: number) => void} */ fn) {
      watchers.push(fn);
    },
  };
}

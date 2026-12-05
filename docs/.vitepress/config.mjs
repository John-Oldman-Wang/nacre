import { defineConfig } from 'vitepress';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { codeLight, codeDark } from './code-themes.mjs';

// Heading -> anchor. The same rules as docs/check-links.sh; all three (the site, GitHub, the link
// checker) must agree, or the 300-plus #anchor links in the docs silently break.
//
// VitePress's default rule turns punctuation into hyphens ("键盘避让：一条约束" ->
// "键盘避让-一条约束"), while the docs write the form with the punctuation removed.
function slugify(title) {
  return title
    .replace(/`|\*\*|\*|\[|\]|\(.*?\)/g, '')
    .replace(/[^\p{L}\p{N}_\s-]/gu, '')
    .trim()
    .toLowerCase()
    .replace(/ /g, '-');
}

// The docs write [..](README.md) so the link works on GitHub. On the site README.md is rewritten
// as the directory's index page, so the links must be rewritten too, or they point to a
// README.html that doesn't exist.
function readmeLinksToIndex(md) {
  const fix = (tokens) => {
    for (const token of tokens) {
      if (token.type === 'link_open') {
        const href = token.attrGet('href');
        if (href && !/^[a-z]+:/i.test(href)) {
          token.attrSet('href', href.replace(/(^|\/)README\.md(?=$|#)/, '$1index.md'));
        }
      }
      if (token.children) fix(token.children);
    }
  };
  md.core.ruler.push('readme_links_to_index', (state) => fix(state.tokens));
}

// The site defaults to English (sources in docs/en/), with Chinese under /zh/ (sources are
// docs/api and docs/guides themselves). The sidebars for both languages are generated from the
// same structure; only the directory read, the link prefix and the titles differ.
//
// A class page (api/ui-button.md) with a directory of the same name next to it (api/ui-button/)
// has its member pages in that directory. The sidebar gathers them into an expandable group under
// the class, ordered as the links appear on the class page and named after the member pages'
// titles. So adding a member only takes writing the member page and linking it from the class
// page.
const docsDir = fileURLToPath(new URL('../', import.meta.url));
const LANGS = {
  en: { src: 'en/', link: '/' },
  zh: { src: '', link: '/zh/' },
};

// Sidebar group titles, for the English version
const GROUP_EN = {
  '开始': 'Getting started',
  'App 和事件': 'App and events',
  'App 和页面': 'App and view controllers',
  '窗口和页面': 'Windows and view controllers',
  '视图和布局': 'Views and layout',
  '结构体': 'Structs',
  '列表': 'Lists',
  '文字、图片、颜色': 'Text, images, and color',
  '控件和输入': 'Controls and input',
  '控件、输入和手势': 'Controls, input, and gestures',
  '手势': 'Gestures',
  '图层和动画': 'Layers and animation',
  '网络': 'Networking',
  '网络和网页': 'Networking and web content',
  '网页': 'Web content',
  '运行时的全局': 'Runtime globals',
  '存储': 'Storage',
  '数据和工具': 'Data and utilities',
  '系统能力': 'System features',
  '能力包（要单独安装）': 'Capability packages (installed separately)',
  '原生模块': 'Native modules',
  '文字、图片、外观': 'Text, images, and appearance',
  '触摸和输入': 'Touch and input',
  '动画': 'Animation',
  '无障碍': 'Accessibility',
  '数据': 'Data',
  '两个平台共用': 'Shared by both platforms',
};

const CJK = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/;

// The page title with backticks removed. In the English version, Chinese entry names are replaced
// by the English page's title
function pageTitle(file) {
  if (!existsSync(file)) return null;
  const h1 = readFileSync(file, 'utf8').match(/^# (.+)$/m);
  return h1 ? h1[1].replace(/`/g, '').trim() : null;
}

function memberName(file) {
  if (!existsSync(file)) return null;
  const h1 = readFileSync(file, 'utf8').match(/^# (.+)$/m);
  if (!h1) return null;
  const spans = [...h1[1].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  if (spans.length === 0) return h1[1];
  let name = spans[spans.length - 1];
  const dot = name.indexOf('.');
  const isCtor = h1[1].includes('构造函数') || /constructor$/.test(h1[1].trim());
  if (spans.length === 1 && dot > 0 && !isCtor) name = name.slice(dot + 1);
  const title = h1[1].trim();
  if (title.endsWith('事件')) return `${name} 事件`;
  if (title.endsWith(' event')) return `${name} event`;
  return name;
}

// base is '' for the iOS docs (docs/api, docs/guides) and 'android/' for the Android docs
// (docs/android/api, docs/android/guides)
function helpers(lang, base = '') {
  const { src, link } = LANGS[lang];
  const apiDir = `${docsDir}${src}${base}api/`;
  const guideDir = `${docsDir}${src}${base}guides/`;
  const label = (text, path) =>
    lang === 'en' && CJK.test(text) ? (text === '总览' ? 'Overview' : pageTitle(path) ?? text) : text;

  function members(file) {
    if (!existsSync(`${apiDir}${file}`) || !existsSync(`${apiDir}${file}.md`)) return null;
    const page = readFileSync(`${apiDir}${file}.md`, 'utf8');
    const seen = new Set();
    const items = [];
    for (const m of page.matchAll(new RegExp(`\\]\\(${file}/([a-z0-9-]+)\\.md`, 'g'))) {
      if (seen.has(m[1])) continue;
      seen.add(m[1]);
      const path = `${apiDir}${file}/${m[1]}.md`;
      if (!existsSync(path)) continue;
      items.push({ text: memberName(path) ?? m[1], link: `${link}${base}api/${file}/${m[1]}` });
    }
    return items.length ? items : null;
  }

  const api = (text, file) => {
    const name = label(text, `${apiDir}${file || 'README'}.md`);
    const items = file ? members(file) : null;
    return items
      ? { text: name, link: `${link}${base}api/${file}`, collapsed: true, items }
      : { text: name, link: `${link}${base}api/${file}` };
  };
  const guide = (text, file) => ({
    text: label(text, `${guideDir}${file || 'README'}.md`),
    link: `${link}${base}guides/${file}`,
  });
  const group = (text) => (lang === 'en' ? GROUP_EN[text] ?? text : text);
  return { api, guide, group, link };
}

function sidebar(lang) {
  const { api, guide, group, link } = helpers(lang);
  return {
      [`${link}guides/`]: [
        {
          text: group('开始'),
          items: [
            guide('总览', ''),
            guide('建一个自己的 App', 'your-own-app'),
            guide('配置 App：名字、语言、权限文案', 'project-config'),
          ],
        },
        {
          text: group('App 和页面'),
          items: [
            guide('建窗口和处理场景', 'scenes-and-windows'),
            guide('处理 App 的生命周期', 'app-lifecycle'),
            guide('统一处理错误', 'handle-errors'),
            guide('处理打开 App 的链接', 'open-links'),
            guide('做一个页面', 'pages'),
            guide('在页面之间跳转', 'navigation'),
            guide('弹出一个模态页', 'modal-pages'),
            guide('做一组底部标签', 'tabs'),
            guide('在导航条上放按钮和标题', 'bar-buttons'),
            guide('弹出提示框和菜单', 'alerts'),
            guide('分享内容', 'share'),
          ],
        },
        {
          text: group('视图和布局'),
          items: [
            guide('在屏幕上摆放视图', 'views'),
            guide('用约束排版', 'auto-layout'),
            guide('把视图排成一行或一列', 'stack-views'),
            guide('做一个能滚动的页面', 'scrolling'),
            guide('做一个列表', 'lists'),
            guide('做模糊和玻璃效果', 'blur-and-glass'),
            guide('显示加载和进度', 'loading-and-progress'),
            guide('做一个工具条', 'toolbars'),
          ],
        },
        {
          text: group('文字、图片、颜色'),
          items: [
            guide('显示文字', 'labels'),
            guide('设置字体', 'fonts'),
            guide('显示带样式的文字', 'attributed-text'),
            guide('显示图片', 'images'),
            guide('设置颜色', 'colors'),
            guide('适配深色模式', 'dark-mode'),
          ],
        },
        {
          text: group('控件、输入和手势'),
          items: [
            guide('做一个按钮', 'buttons'),
            guide('处理控件的触摸', 'control-touches'),
            guide('做开关、滑块和步进器', 'switches-sliders-steppers'),
            guide('做分段选择和页码', 'segmented-and-page-controls'),
            guide('让用户选日期和时间', 'date-pickers'),
            guide('做一个输入框', 'text-fields'),
            guide('做一个多行输入框', 'multiline-text'),
            guide('做一个搜索框', 'search'),
            guide('响应手势', 'gestures'),
            guide('让读屏念对你的界面', 'accessibility'),
          ],
        },
        {
          text: group('图层和动画'),
          items: [
            guide('用图层画圆角、阴影、渐变和形状', 'layers'),
            guide('画一条路径', 'drawing-paths'),
            guide('让视图动起来', 'view-animations'),
            guide('做动画', 'animation'),
            guide('每一帧执行一次代码', 'frame-callback'),
          ],
        },
        {
          text: group('网络和网页'),
          items: [
            guide('从网络取数据', 'fetch'),
            guide('边下载边读响应', 'streaming-response'),
            guide('拼接和解析网址', 'urls'),
            guide('用 WebSocket 收发消息', 'websocket'),
            guide('显示网页', 'web-pages'),
            guide('让网页和 App 互发消息', 'web-page-messaging'),
            guide('管理网页的登录状态', 'web-login'),
          ],
        },
        {
          text: group('数据和工具'),
          items: [
            guide('保存用户设置', 'save-settings'),
            guide('读写文件', 'files'),
            guide('保存登录令牌', 'save-secrets'),
            guide('延迟和重复执行代码', 'timers'),
            guide('量一段代码花了多久', 'measure-time'),
            guide('生成随机数和唯一编号', 'random'),
            guide('在文字和字节之间转换', 'text-and-bytes'),
            guide('按地区显示数字和金额', 'format-numbers'),
            guide('按地区显示日期和时间', 'format-dates'),
          ],
        },
        {
          text: group('系统能力'),
          items: [
            guide('读设备和系统的信息', 'device-info'),
            guide('复制和粘贴文字', 'clipboard'),
            guide('让手机震一下', 'haptics'),
            guide('用面容 ID 确认身份', 'face-id'),
            guide('取用户的位置', 'get-location'),
            guide('发本地通知', 'local-notifications'),
            guide('远程推送', 'push-notifications'),
            guide('拍一张照片', 'take-photo'),
            guide('扫码', 'scanning'),
            guide('从相册选图、把图存进相册', 'pick-photos'),
            guide('让用户选联系人', 'pick-contact'),
            guide('申请跟踪授权', 'tracking-authorization'),
          ],
        },
        {
          text: group('原生模块'),
          items: [
            guide('从 JS 调原生模块', 'call-native-modules'),
            guide('写自己的原生模块', 'native-modules'),
          ],
        },
      ],
      [`${link}api/`]: [
        {
          text: group('开始'),
          items: [
            api('总览', ''),
            api('运行时怎么工作', 'how-it-works'),
            api('核心和能力包', 'capabilities'),
            api('原生类', 'native-classes'),
            api('单位', 'units'),
            api('结构体', 'structs'),
            api('枚举', 'enums'),
          ],
        },
        {
          text: group('App 和事件'),
          items: [
            api('Application', 'application'),
            api('EventTarget', 'event-target'),
            api('Event', 'event'),
            api('ErrorEvent', 'error-event'),
            api('PromiseRejectionEvent', 'promise-rejection-event'),
            api('CustomEvent', 'custom-event'),
            api('DOMException', 'dom-exception'),
            api('NSError', 'ns-error'),
            api('OpenURLEvent', 'open-url-event'),
            api('SceneEvent', 'scene-event'),
            api('application.nativeModules', 'native-modules'),
            api('NativeModule', 'native-module'),
          ],
        },
        {
          text: group('窗口和页面'),
          items: [
            api('UIWindowScene', 'ui-window-scene'),
            api('UIWindowSceneGeometryChangeEvent', 'ui-window-scene-geometry-change-event'),
            api('UIWindowSceneGeometry', 'ui-window-scene-geometry'),
            api('UIWindowSceneGeometryPreferencesIOS', 'ui-window-scene-geometry-preferences-ios'),
            api('UIStatusBarManager', 'ui-status-bar-manager'),
            api('UISceneSession', 'ui-scene-session'),
            api('UIWindow', 'ui-window'),
            api('UIViewController', 'ui-view-controller'),
            api('UIViewControllerAppearanceEvent', 'ui-view-controller-appearance-event'),
            api('UINavigationController', 'ui-navigation-controller'),
            api('UINavigationControllerEvent', 'ui-navigation-controller-event'),
            api('UINavigationItem', 'ui-navigation-item'),
            api('UIBarItem', 'ui-bar-item'),
            api('UIBarButtonItem', 'ui-bar-button-item'),
            api('UITabBarController', 'ui-tab-bar-controller'),
            api('UITabBarControllerEvent', 'ui-tab-bar-controller-event'),
            api('UITabBar', 'ui-tab-bar'),
            api('UITabBarItem', 'ui-tab-bar-item'),
            api('UIAlertController', 'ui-alert-controller'),
            api('UIAlertAction', 'ui-alert-action'),
            api('UIActivityViewController', 'ui-activity-view-controller'),
            api('UIActivityViewControllerCompletionEvent', 'ui-activity-view-controller-completion-event'),
            api('UIPresentationController', 'ui-presentation-controller'),
            api('UIPopoverPresentationController', 'ui-popover-presentation-controller'),
          ],
        },
        {
          text: group('视图和布局'),
          items: [
            api('UIView', 'ui-view'),
            api('NSLayoutConstraint', 'auto-layout'),
            api('NSLayoutAnchor', 'ns-layout-anchor'),
            api('NSLayoutXAxisAnchor', 'ns-layout-x-axis-anchor'),
            api('NSLayoutYAxisAnchor', 'ns-layout-y-axis-anchor'),
            api('NSLayoutDimension', 'ns-layout-dimension'),
            api('UILayoutGuide', 'ui-layout-guide'),
            api('UIKeyboardLayoutGuide', 'ui-keyboard-layout-guide'),
            api('UIStackView', 'ui-stack-view'),
            api('UIScrollView', 'ui-scroll-view'),
            api('UIScrollViewDragEndEvent', 'ui-scroll-view-drag-end-event'),
            api('UIVisualEffectView', 'ui-visual-effect-view'),
            api('UIVisualEffect', 'ui-visual-effect'),
            api('UIBlurEffect', 'ui-blur-effect'),
            api('UIVibrancyEffect', 'ui-vibrancy-effect'),
            api('UIGlassEffect', 'ui-glass-effect'),
            api('UIGlassContainerEffect', 'ui-glass-container-effect'),
            api('UIActivityIndicatorView', 'ui-activity-indicator-view'),
            api('UIProgressView', 'ui-progress-view'),
            api('UIToolbar', 'ui-toolbar'),
          ],
        },
        {
          text: group('结构体'),
          items: [
            api('CGPoint', 'cg-point'),
            api('CGSize', 'cg-size'),
            api('CGRect', 'cg-rect'),
            api('UIEdgeInsets', 'ui-edge-insets'),
            api('NSDirectionalEdgeInsets', 'ns-directional-edge-insets'),
            api('CGAffineTransform', 'cg-affine-transform'),
            api('CATransform3D', 'ca-transform-3d'),
            api('CAFrameRateRange', 'ca-frame-rate-range'),
            api('NSRange', 'ns-range'),
          ],
        },
        {
          text: group('列表'),
          items: [
            api('UICollectionView', 'ui-collection-view'),
            api('UICollectionViewItemEvent', 'ui-collection-view-item-event'),
            api('UICollectionViewDiffableDataSource', 'ui-collection-view-diffable-data-source'),
            api('NSDiffableDataSourceSnapshot', 'ns-diffable-data-source-snapshot'),
            api('NSIndexPath', 'ns-index-path'),
            api('UICollectionViewLayout', 'ui-collection-view-layout'),
            api('UICollectionViewCompositionalLayout', 'ui-collection-view-compositional-layout'),
            api('UICollectionLayoutListConfiguration', 'ui-collection-layout-list-configuration'),
            api('UICollectionReusableView', 'ui-collection-reusable-view'),
            api('UICollectionViewCell', 'ui-collection-view-cell'),
            api('UICollectionViewListCell', 'ui-collection-view-list-cell'),
            api('UIListContentConfiguration', 'ui-list-content-configuration'),
          ],
        },
        {
          text: group('文字、图片、颜色'),
          items: [
            api('UILabel', 'ui-label'),
            api('UIFont', 'ui-font'),
            api('UIImage', 'ui-image'),
            api('UIImageView', 'ui-image-view'),
            api('BarcodeDetector', 'barcode-detector'),
            api('UIColor', 'ui-color'),
            api('UITraitCollection', 'ui-trait-collection'),
            api('UITraitChangeEvent', 'ui-trait-change-event'),
            api('NSAttributedString', 'ns-attributed-string'),
            api('NSMutableAttributedString', 'ns-mutable-attributed-string'),
            api('NSParagraphStyle', 'ns-paragraph-style'),
            api('NSMutableParagraphStyle', 'ns-mutable-paragraph-style'),
            api('NSShadow', 'ns-shadow'),
            api('NSTextAttachment', 'ns-text-attachment'),
          ],
        },
        {
          text: group('控件和输入'),
          items: [
            api('UIControl', 'ui-control'),
            api('UIControlTouchEvent', 'ui-control-touch-event'),
            api('UIButton', 'ui-button'),
            api('UISwitch', 'ui-switch'),
            api('UISlider', 'ui-slider'),
            api('UIStepper', 'ui-stepper'),
            api('UISegmentedControl', 'ui-segmented-control'),
            api('UIPageControl', 'ui-page-control'),
            api('UIDatePicker', 'ui-date-picker'),
            api('UIColorWell', 'system-controls'),
            api('UITextField', 'ui-text-field'),
            api('UITextView', 'ui-text-view'),
            api('UITextBeforeInputEvent', 'ui-text-before-input-event'),
            api('UITextViewLinkClickEvent', 'ui-text-view-link-click-event'),
            api('NSTextContainer', 'ns-text-container'),
            api('UISearchBar', 'ui-search-bar'),
          ],
        },
        {
          text: group('手势'),
          items: [
            api('UIGestureRecognizer', 'ui-gesture-recognizer'),
            api('UIGestureRecognizerEvent', 'ui-gesture-recognizer-event'),
            api('UITapGestureRecognizer', 'ui-tap-gesture-recognizer'),
            api('UILongPressGestureRecognizer', 'ui-long-press-gesture-recognizer'),
            api('UIPanGestureRecognizer', 'ui-pan-gesture-recognizer'),
            api('UIPanGestureRecognizerEvent', 'ui-pan-gesture-recognizer-event'),
            api('UIPinchGestureRecognizer', 'ui-pinch-gesture-recognizer'),
            api('UIPinchGestureRecognizerEvent', 'ui-pinch-gesture-recognizer-event'),
            api('UIRotationGestureRecognizer', 'ui-rotation-gesture-recognizer'),
            api('UIRotationGestureRecognizerEvent', 'ui-rotation-gesture-recognizer-event'),
            api('UISwipeGestureRecognizer', 'ui-swipe-gesture-recognizer'),
            api('UIScreenEdgePanGestureRecognizer', 'ui-screen-edge-pan-gesture-recognizer'),
          ],
        },
        {
          text: group('图层和动画'),
          items: [
            api('CALayer', 'ca-layer'),
            api('CAGradientLayer', 'ca-gradient-layer'),
            api('CAShapeLayer', 'ca-shape-layer'),
            api('UIBezierPath', 'ui-bezier-path'),
            api('CAAnimation', 'ca-animation'),
            api('CAAnimationEvent', 'ca-animation-event'),
            api('CAPropertyAnimation', 'ca-property-animation'),
            api('CABasicAnimation', 'ca-basic-animation'),
            api('CAKeyframeAnimation', 'ca-keyframe-animation'),
            api('CASpringAnimation', 'ca-spring-animation'),
            api('CAAnimationGroup', 'ca-animation-group'),
            api('CAMediaTimingFunction', 'ca-media-timing-function'),
            api('CATransaction', 'ca-transaction'),
            api('CADisplayLink', 'ca-display-link'),
            api('CADisplayLinkEvent', 'ca-display-link-event'),
            api('NSRunLoop', 'ns-run-loop'),
          ],
        },
        {
          text: group('网络'),
          items: [
            api('fetch()', 'fetch'),
            api('Request', 'request'),
            api('Response', 'response'),
            api('Headers', 'headers'),
            api('Blob', 'blob'),
            api('ReadableStream', 'readable-stream'),
            api('ReadableStreamDefaultReader', 'readable-stream-default-reader'),
            api('AbortController', 'abort-controller'),
            api('AbortSignal', 'abort-signal'),
            api('URL', 'url'),
            api('URLSearchParams', 'url-search-params'),
            api('WebSocket', 'websocket'),
            api('MessageEvent', 'message-event'),
            api('CloseEvent', 'close-event'),
            api('application.network', 'network'),
          ],
        },
        {
          text: group('网页'),
          items: [
            api('WebView', 'web-view'),
            api('WebContents', 'web-contents'),
            api('WebContentsWillNavigateEvent', 'web-contents-will-navigate-event'),
            api('WebContentsDidNavigateEvent', 'web-contents-did-navigate-event'),
            api('WebContentsDidFailLoadEvent', 'web-contents-did-fail-load-event'),
            api('WebContentsIpcMessageEvent', 'web-contents-ipc-message-event'),
            api('WebContentsPreloadErrorEvent', 'web-contents-preload-error-event'),
            api('WebContentsPageTitleUpdatedEvent', 'web-contents-page-title-updated-event'),
            api('WebContentsConsoleMessageEvent', 'web-contents-console-message-event'),
            api('NavigationHistory', 'navigation-history'),
            api('WebContentsIPC', 'web-contents-ipc'),
            api('ipcRenderer', 'ipc-renderer'),
            api('contextBridge', 'context-bridge'),
            api('Session', 'session'),
            api('Cookies', 'cookies'),
            api('Cookie', 'cookie'),
          ],
        },
        {
          text: group('运行时的全局'),
          items: [
            api('定时器', 'timers'),
            api('performance', 'performance'),
            api('Intl.NumberFormat', 'intl'),
            api('Intl.DateTimeFormat', 'intl-date'),
            api('NSLocale', 'ns-locale'),
            api('crypto', 'crypto'),
            api('TextEncoder', 'text-encoder'),
            api('TextDecoder', 'text-decoder'),
            api('atob、btoa、structuredClone', 'web-globals'),
          ],
        },
        {
          text: group('存储'),
          items: [
            api('application.storage', 'storage'),
            api('application.fileSystem', 'filesystem'),
            api('NSBundle', 'ns-bundle'),
          ],
        },
        {
          text: group('系统能力'),
          items: [
            api('UIDevice', 'ui-device'),
            api('uname()', 'uname'),
            api('UIScreen', 'ui-screen'),
            api('UIScreenKeyboardEvent', 'ui-screen-keyboard-event'),
            api('UIScreenMode', 'ui-screen-mode'),
            api('UIPasteboard', 'ui-pasteboard'),
            api('UIFeedbackGenerator', 'ui-feedback-generator'),
            api('UIImpactFeedbackGenerator', 'ui-impact-feedback-generator'),
            api('UISelectionFeedbackGenerator', 'ui-selection-feedback-generator'),
            api('UINotificationFeedbackGenerator', 'ui-notification-feedback-generator'),
          ],
        },
        {
          text: group('能力包（要单独安装）'),
          items: [
            api('application.keychain', 'keychain'),
            api('LAContext', 'la-context'),
            api('CLLocationManager', 'cl-location-manager'),
            api('CLLocationUpdateEvent', 'cl-location-update-event'),
            api('CLLocationErrorEvent', 'cl-location-error-event'),
            api('CLLocation', 'cl-location'),
            api('CLLocationCoordinate2D', 'cl-location-coordinate-2d'),
            api('CLLocationError', 'cl-location-error'),
            api('UNUserNotificationCenter', 'un-user-notification-center'),
            api('UNNotificationPresentEvent', 'un-notification-present-event'),
            api('UNNotificationResponseEvent', 'un-notification-response-event'),
            api('UNNotificationRequest', 'un-notification-request'),
            api('UNNotificationContent', 'un-notification-content'),
            api('UNMutableNotificationContent', 'un-mutable-notification-content'),
            api('UNNotificationSound', 'un-notification-sound'),
            api('UNNotificationTrigger', 'un-notification-trigger'),
            api('UNTimeIntervalNotificationTrigger', 'un-time-interval-notification-trigger'),
            api('UNCalendarNotificationTrigger', 'un-calendar-notification-trigger'),
            api('UNPushNotificationTrigger', 'un-push-notification-trigger'),
            api('UNNotification', 'un-notification'),
            api('UNNotificationResponse', 'un-notification-response'),
            api('UNNotificationSettings', 'un-notification-settings'),
            api('RemoteNotifications', 'remote-notifications'),
            api('PushEvent', 'push-event'),
            api('UIImagePickerController', 'ui-image-picker-controller'),
            api('UIImagePickerControllerMediaEvent', 'ui-image-picker-controller-media-event'),
            api('AVCaptureSession', 'av-capture-session'),
            api('AVCaptureSessionInterruptEvent', 'av-capture-session-interrupt-event'),
            api('AVCaptureSessionRuntimeErrorEvent', 'av-capture-session-runtime-error-event'),
            api('AVCaptureDevice', 'av-capture-device'),
            api('AVCaptureInput', 'av-capture-input'),
            api('AVCaptureDeviceInput', 'av-capture-device-input'),
            api('AVCaptureOutput', 'av-capture-output'),
            api('AVCaptureMetadataOutput', 'av-capture-metadata-output'),
            api('AVCaptureMetadataOutputDetectEvent', 'av-capture-metadata-output-detect-event'),
            api('AVMetadataObject', 'av-metadata-object'),
            api('AVMetadataMachineReadableCodeObject', 'av-metadata-machine-readable-code-object'),
            api('AVCaptureVideoPreviewLayer', 'av-capture-video-preview-layer'),
            api('PHPickerViewController', 'photos'),
            api('PHPickerViewControllerFinishEvent', 'ph-picker-view-controller-finish-event'),
            api('PHPickerConfiguration', 'ph-picker-configuration'),
            api('PHPickerFilter', 'ph-picker-filter'),
            api('PHPickerResult', 'ph-picker-result'),
            api('NSItemProvider', 'ns-item-provider'),
            api('PHPhotoLibrary', 'ph-photo-library'),
            api('CNContactPickerViewController', 'contacts'),
            api('CNContactPickerContactEvent', 'cn-contact-picker-contact-event'),
            api('CNContactPickerContactsEvent', 'cn-contact-picker-contacts-event'),
            api('CNContactPickerContactPropertyEvent', 'cn-contact-picker-contact-property-event'),
            api('CNContact', 'cn-contact'),
            api('CNLabeledValue', 'cn-labeled-value'),
            api('CNPhoneNumber', 'cn-phone-number'),
            api('CNContactProperty', 'cn-contact-property'),
            api('CNContactFormatter', 'cn-contact-formatter'),
            api('ATTrackingManager', 'app-tracking-transparency'),
            api('ASIdentifierManager', 'as-identifier-manager'),
          ],
        },
      ],
  };
}

// The Android docs: docs/android/api and docs/android/guides (English in docs/en/android/…). The
// Web standards and the JS side of native modules are the same on both platforms; their pages stay
// in docs/api and docs/guides, and the Android sidebar links to them in its last group.
// Group titles whose English differs on Android (an Android page is an activity, not a view controller)
const GROUP_EN_ANDROID = {
  'App 和页面': 'App and activities',
};

function androidSidebar(lang) {
  const { api, guide, group: baseGroup, link } = helpers(lang, 'android/');
  const group = (text) => (lang === 'en' ? GROUP_EN_ANDROID[text] ?? baseGroup(text) : text);
  const shared = helpers(lang);
  return {
    [`${link}android/guides/`]: [
      {
        text: group('开始'),
        items: [
          guide('总览', ''),
          guide('建一个 Android App', 'your-own-app'),
          guide('配置 App：名字、图标、启动屏、语言', 'project-config'),
        ],
      },
      {
        text: group('App 和页面'),
        items: [
          guide('处理页面和它的生命周期', 'activities'),
          guide('处理返回键和返回手势', 'back'),
          guide('处理打开 App 的链接', 'open-links'),
          guide('统一处理错误', 'handle-errors'),
          guide('用视图拼弹窗和菜单', 'overlays'),
        ],
      },
      {
        text: group('视图和布局'),
        items: [
          guide('在屏幕上摆放视图', 'views'),
          guide('用布局容器排版', 'layouts'),
          guide('避开系统栏和刘海', 'window-insets'),
          guide('做一个能滚动的页面', 'scrolling'),
          guide('做一个列表', 'lists'),
          guide('拖动排序和滑动删除', 'list-drag-and-swipe'),
        ],
      },
      {
        text: group('文字、图片、外观'),
        items: [
          guide('显示文字', 'text'),
          guide('显示图片', 'images'),
          guide('设置背景、圆角、边框和阴影', 'appearance'),
        ],
      },
      {
        text: group('触摸和输入'),
        items: [
          guide('响应触摸和手势', 'touch'),
          guide('做一个输入框', 'text-input'),
          guide('跟着键盘移动界面', 'keyboard'),
        ],
      },
      {
        text: group('动画'),
        items: [
          guide('让视图动起来', 'animation'),
        ],
      },
      {
        text: group('网页'),
        items: [
          guide('显示网页', 'web-pages'),
          guide('让网页和 App 互发消息', 'web-page-messaging'),
          guide('管理网页的登录状态', 'web-login'),
        ],
      },
      {
        text: group('数据'),
        items: [
          guide('保存用户设置', 'save-settings'),
          guide('读写文件', 'files'),
        ],
      },
      {
        text: group('无障碍'),
        items: [
          guide('让读屏念对你的界面', 'accessibility'),
        ],
      },
      {
        text: group('原生模块'),
        items: [
          guide('写自己的原生模块', 'native-modules'),
          shared.guide('从 JS 调原生模块', 'call-native-modules'),
        ],
      },
      {
        text: group('两个平台共用'),
        items: [
          shared.guide('从网络取数据', 'fetch'),
          shared.guide('边下载边读响应', 'streaming-response'),
          shared.guide('拼接和解析网址', 'urls'),
          shared.guide('用 WebSocket 收发消息', 'websocket'),
          shared.guide('延迟和重复执行代码', 'timers'),
          shared.guide('量一段代码花了多久', 'measure-time'),
          shared.guide('生成随机数和唯一编号', 'random'),
          shared.guide('在文字和字节之间转换', 'text-and-bytes'),
          shared.guide('按地区显示数字和金额', 'format-numbers'),
          shared.guide('按地区显示日期和时间', 'format-dates'),
        ],
      },
    ],
    [`${link}android/api/`]: [
      {
        text: group('开始'),
        items: [
          api('总览', ''),
          api('运行时怎么工作', 'how-it-works'),
          api('原生类', 'native-classes'),
          api('单位', 'units'),
          api('枚举', 'enums'),
          api('颜色', 'colors'),
        ],
      },
      {
        text: group('App 和页面'),
        items: [
          api('Application', 'application'),
          api('ActivityEvent', 'activity-event'),
          api('OpenURLEvent', 'open-url-event'),
          api('TrimMemoryEvent', 'trim-memory-event'),
          api('Activity', 'activity'),
          api('BackEvent', 'back-event'),
          api('Configuration', 'configuration'),
          api('WindowInsets', 'window-insets'),
          api('Insets', 'insets'),
          api('WindowInsetsAnimation', 'window-insets-animation'),
          api('WindowInsetsAnimationEvent', 'window-insets-animation-event'),
          api('WindowInsetsAnimationProgressEvent', 'window-insets-animation-progress-event'),
        ],
      },
      {
        text: group('视图和布局'),
        items: [
          api('View', 'view'),
          api('ViewGroup', 'view-group'),
          api('LinearLayout', 'linear-layout'),
          api('FrameLayout', 'frame-layout'),
          api('ConstraintLayout', 'constraint-layout'),
          api('ScrollView', 'scroll-view'),
          api('HorizontalScrollView', 'horizontal-scroll-view'),
        ],
      },
      {
        text: group('列表'),
        items: [
          api('RecyclerView', 'recycler-view'),
          api('RecyclerViewCreateEvent', 'recycler-view-create-event'),
          api('RecyclerViewBindEvent', 'recycler-view-bind-event'),
          api('RecyclerViewScrollEvent', 'recycler-view-scroll-event'),
          api('RecyclerViewItemEvent', 'recycler-view-item-event'),
          api('RecyclerViewItemOffsetEvent', 'recycler-view-item-offset-event'),
          api('RecyclerViewItemMoveEvent', 'recycler-view-item-move-event'),
          api('RecyclerViewItemDismissEvent', 'recycler-view-item-dismiss-event'),
          api('LinearLayoutManager', 'linear-layout-manager'),
          api('GridLayoutManager', 'grid-layout-manager'),
          api('StaggeredGridLayoutManager', 'staggered-grid-layout-manager'),
          api('DefaultItemAnimator', 'default-item-animator'),
        ],
      },
      {
        text: group('文字、图片、外观'),
        items: [
          api('TextView', 'text-view'),
          api('Typeface', 'typeface'),
          api('ImageView', 'image-view'),
          api('AImageDecoder', 'a-image-decoder'),
          api('Bitmap', 'bitmap'),
          api('Drawable', 'drawable'),
          api('ColorDrawable', 'color-drawable'),
          api('GradientDrawable', 'gradient-drawable'),
          api('RippleDrawable', 'ripple-drawable'),
          api('BitmapDrawable', 'bitmap-drawable'),
          api('AnimatedImageDrawable', 'animated-image-drawable'),
          api('RenderEffect', 'render-effect'),
        ],
      },
      {
        text: group('触摸和输入'),
        items: [
          api('MotionEvent', 'motion-event'),
          api('GestureDetector', 'gesture-detector'),
          api('GestureDetectorEvent', 'gesture-detector-event'),
          api('GestureDetectorPanEvent', 'gesture-detector-pan-event'),
          api('GestureDetectorFlingEvent', 'gesture-detector-fling-event'),
          api('ScaleGestureDetector', 'scale-gesture-detector'),
          api('ScaleGestureEvent', 'scale-gesture-event'),
          api('VelocityTracker', 'velocity-tracker'),
          api('ViewConfiguration', 'view-configuration'),
          api('EditText', 'edit-text'),
          api('BeforeInputEvent', 'before-input-event'),
          api('ImeActionEvent', 'ime-action-event'),
        ],
      },
      {
        text: group('动画'),
        items: [
          api('requestAnimationFrame()', 'request-animation-frame'),
          api('Animator', 'animator'),
          api('ValueAnimator', 'value-animator'),
          api('ObjectAnimator', 'object-animator'),
          api('BaseInterpolator', 'base-interpolator'),
          api('LinearInterpolator', 'linear-interpolator'),
          api('AccelerateInterpolator', 'accelerate-interpolator'),
          api('DecelerateInterpolator', 'decelerate-interpolator'),
          api('AccelerateDecelerateInterpolator', 'accelerate-decelerate-interpolator'),
          api('AnticipateInterpolator', 'anticipate-interpolator'),
          api('OvershootInterpolator', 'overshoot-interpolator'),
          api('AnticipateOvershootInterpolator', 'anticipate-overshoot-interpolator'),
          api('BounceInterpolator', 'bounce-interpolator'),
          api('CycleInterpolator', 'cycle-interpolator'),
          api('PathInterpolator', 'path-interpolator'),
        ],
      },
      {
        text: group('网页'),
        items: [
          api('WebView', 'web-view'),
          api('WebContents', 'web-contents'),
          api('WebContentsWillNavigateEvent', 'web-contents-will-navigate-event'),
          api('WebContentsDidNavigateEvent', 'web-contents-did-navigate-event'),
          api('WebContentsDidFailLoadEvent', 'web-contents-did-fail-load-event'),
          api('WebContentsPageTitleUpdatedEvent', 'web-contents-page-title-updated-event'),
          api('WebContentsConsoleMessageEvent', 'web-contents-console-message-event'),
          api('WebContentsIpcMessageEvent', 'web-contents-ipc-message-event'),
          api('WebContentsPreloadErrorEvent', 'web-contents-preload-error-event'),
          api('WebContentsRenderProcessGoneEvent', 'web-contents-render-process-gone-event'),
          api('Session', 'session'),
        ],
      },
      {
        text: group('数据'),
        items: [
          api('SharedPreferences', 'shared-preferences'),
          api('SharedPreferencesChangeEvent', 'shared-preferences-change-event'),
          api('FileSystem', 'file-system'),
        ],
      },
      {
        text: group('无障碍'),
        items: [
          api('AccessibilityManager', 'accessibility-manager'),
        ],
      },
      {
        text: group('两个平台共用'),
        items: [
          shared.api('EventTarget', 'event-target'),
          shared.api('Event', 'event'),
          shared.api('CustomEvent', 'custom-event'),
          shared.api('ErrorEvent', 'error-event'),
          shared.api('PromiseRejectionEvent', 'promise-rejection-event'),
          shared.api('DOMException', 'dom-exception'),
          shared.api('application.nativeModules', 'native-modules'),
          shared.api('NativeModule', 'native-module'),
          shared.api('fetch()', 'fetch'),
          shared.api('Request', 'request'),
          shared.api('Response', 'response'),
          shared.api('Headers', 'headers'),
          shared.api('Blob', 'blob'),
          shared.api('ReadableStream', 'readable-stream'),
          shared.api('ReadableStreamDefaultReader', 'readable-stream-default-reader'),
          shared.api('AbortController', 'abort-controller'),
          shared.api('AbortSignal', 'abort-signal'),
          shared.api('URL', 'url'),
          shared.api('URLSearchParams', 'url-search-params'),
          shared.api('WebSocket', 'websocket'),
          shared.api('MessageEvent', 'message-event'),
          shared.api('CloseEvent', 'close-event'),
          shared.api('定时器', 'timers'),
          shared.api('performance', 'performance'),
          shared.api('Intl.NumberFormat', 'intl'),
          shared.api('Intl.DateTimeFormat', 'intl-date'),
          shared.api('crypto', 'crypto'),
          shared.api('TextEncoder', 'text-encoder'),
          shared.api('TextDecoder', 'text-decoder'),
          shared.api('atob、btoa、structuredClone', 'web-globals'),
        ],
      },
    ],
  };
}

export default defineConfig({
  title: 'Nacre',

  // A GitHub Pages project site lives under /<repository name>/
  base: '/nacre/',

  // The favicon and logo are under docs/public/; addresses in head don't get base added
  // automatically, so write it out
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/nacre/favicon.svg' }]],

  // Each directory's README.md is that directory's index page, and still reads normally on GitHub
  // A few links in the guides point to repository files outside the docs directory (such as the
  // notes in packages/ios/). They open on GitHub but have no page on the site, so the build doesn't
  // treat them as dead links.
  ignoreDeadLinks: [/\/packages\//],

  // Only the API and guides go on the site. docs/README.md is the in-repository docs index and
  // isn't published; the site home page is docs/index.md
  srcExclude: ['README.md'],

  // Source files stay where they are (Chinese in docs/api, docs/guides and docs/android, English in
  // docs/en/…); URLs are split by language: English at the root, Chinese under /zh/. Each
  // directory's README.md is that directory's index page
  rewrites: {
    'en/index.md': 'index.md',
    'en/api/README.md': 'api/index.md',
    'en/guides/README.md': 'guides/index.md',
    'en/android/api/README.md': 'android/api/index.md',
    'en/android/guides/README.md': 'android/guides/index.md',
    'en/:rest*': ':rest*',
    'index.md': 'zh/index.md',
    'api/README.md': 'zh/api/index.md',
    'guides/README.md': 'zh/guides/index.md',
    'android/api/README.md': 'zh/android/api/index.md',
    'android/guides/README.md': 'zh/android/guides/index.md',
    'api/:rest*': 'zh/api/:rest*',
    'guides/:rest*': 'zh/guides/:rest*',
    'android/:rest*': 'zh/android/:rest*',
  },

  markdown: {
    anchor: { slugify },
    toc: { slugify },
    headers: { slugify },
    config: readmeLinksToIndex,
    // Code block colors, one set for light and one for dark
    theme: { light: codeLight, dark: codeDark },
  },

  locales: {
    root: {
      label: 'English',
      lang: 'en-US',
      description: 'Write native apps in JavaScript',
      themeConfig: {
        nav: [
          {
            text: 'iOS',
            activeMatch: '^/(guides|api)/',
            items: [
              { text: 'Guides', link: '/guides/', activeMatch: '^/guides/' },
              { text: 'API', link: '/api/', activeMatch: '^/api/' },
            ],
          },
          {
            text: 'Android',
            activeMatch: '^/android/',
            items: [
              { text: 'Guides', link: '/android/guides/', activeMatch: '^/android/guides/' },
              { text: 'API', link: '/android/api/', activeMatch: '^/android/api/' },
            ],
          },
        ],
        sidebar: { ...sidebar('en'), ...androidSidebar('en') },
        // The docs are generally long, so the on-this-page outline on the right goes down to level-3
        // headings
        outline: { level: [2, 3], label: 'On this page' },
      },
    },
    zh: {
      label: '简体中文',
      lang: 'zh-CN',
      link: '/zh/',
      description: '用 JavaScript 写原生 App',
      themeConfig: {
        nav: [
          {
            text: 'iOS',
            activeMatch: '^/zh/(guides|api)/',
            items: [
              { text: '指南', link: '/zh/guides/', activeMatch: '^/zh/guides/' },
              { text: 'API', link: '/zh/api/', activeMatch: '^/zh/api/' },
            ],
          },
          {
            text: 'Android',
            activeMatch: '^/zh/android/',
            items: [
              { text: '指南', link: '/zh/android/guides/', activeMatch: '^/zh/android/guides/' },
              { text: 'API', link: '/zh/android/api/', activeMatch: '^/zh/android/api/' },
            ],
          },
        ],
        sidebar: { ...sidebar('zh'), ...androidSidebar('zh') },
        outline: { level: [2, 3], label: '本页目录' },
        docFooter: { prev: '上一篇', next: '下一篇' },
        returnToTopLabel: '回到顶部',
        sidebarMenuLabel: '目录',
        darkModeSwitchLabel: '外观',
        lightModeSwitchTitle: '切换到浅色',
        darkModeSwitchTitle: '切换到深色',
        langMenuLabel: '切换语言',
      },
    },
  },

  themeConfig: {
    // The logo in the top bar: the brackets and the pearl are cut-out windows showing the color
    // underneath. The same file for dark and light
    logo: '/logo.svg',
    search: {
      provider: 'local',
      options: {
        locales: {
          zh: {
            translations: {
              button: { buttonText: '搜索', buttonAriaLabel: '搜索' },
              modal: {
                noResultsText: '没有找到',
                resetButtonTitle: '清除',
                footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
              },
            },
          },
        },
      },
    },
  },
});

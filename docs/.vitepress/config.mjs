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

const guide = (text, file) => ({ text, link: `/guides/${file}` });
// A class page (api/ui-button.md) with a directory of the same name next to it (api/ui-button/) has
// its member pages in that directory.
// The sidebar gathers them into an expandable group under the class, ordered as the links appear on
// the class page and named after the member pages' titles. So adding a member only takes writing
// the member page and linking it from the class page.
const apiDir = fileURLToPath(new URL('../api/', import.meta.url));

function memberName(file) {
  const h1 = readFileSync(file, 'utf8').match(/^# (.+)$/m);
  if (!h1) return null;
  const spans = [...h1[1].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  if (spans.length === 0) return h1[1];
  let name = spans[spans.length - 1];
  const dot = name.indexOf('.');
  if (spans.length === 1 && dot > 0 && !h1[1].includes('构造函数')) name = name.slice(dot + 1);
  return h1[1].trim().endsWith('事件') ? `${name} 事件` : name;
}

function members(file) {
  if (!existsSync(`${apiDir}${file}`)) return null;
  const page = readFileSync(`${apiDir}${file}.md`, 'utf8');
  const seen = new Set();
  const items = [];
  for (const m of page.matchAll(new RegExp(`\\]\\(${file}/([a-z0-9-]+)\\.md`, 'g'))) {
    if (seen.has(m[1])) continue;
    seen.add(m[1]);
    const path = `${apiDir}${file}/${m[1]}.md`;
    if (!existsSync(path)) continue;
    items.push({ text: memberName(path) ?? m[1], link: `/api/${file}/${m[1]}` });
  }
  return items.length ? items : null;
}

const api = (text, file) => {
  const items = file ? members(file) : null;
  return items ? { text, link: `/api/${file}`, collapsed: true, items } : { text, link: `/api/${file}` };
};
const internals = (text, file) => ({ text, link: `/internals/${file}` });

export default defineConfig({
  lang: 'zh-CN',
  title: 'Nacre',
  description: 'App 端的 JavaScript 运行时',

  // A GitHub Pages project site lives under /<repository name>/
  base: '/nacre/',

  // Each directory's README.md is that directory's index page, and still reads normally on GitHub
  // A few links in the guides point to repository files outside the docs directory (such as the
  // notes in packages/ios/). They open on GitHub but have no page on the site, so the build doesn't
  // treat them as dead links.
  ignoreDeadLinks: [/\/packages\//],

  // Working notes, not published
  srcExclude: ['findings.md'],

  rewrites: {
    'README.md': 'index.md',
    'guides/README.md': 'guides/index.md',
    'api/README.md': 'api/index.md',
    'internals/README.md': 'internals/index.md',
  },

  markdown: {
    anchor: { slugify },
    toc: { slugify },
    headers: { slugify },
    config: readmeLinksToIndex,
    // Code block colors, one set for light and one for dark
    theme: { light: codeLight, dark: codeDark },
  },

  themeConfig: {
    nav: [
      { text: '指南', link: '/guides/', activeMatch: '^/guides/' },
      { text: 'API', link: '/api/', activeMatch: '^/api/' },
      { text: '实现原理', link: '/internals/', activeMatch: '^/internals/' },
      { text: '项目说明', link: '/project' },
    ],

    sidebar: {
      '/guides/': [
        {
          text: '开始',
          items: [
            guide('总览', ''),
            guide('建一个自己的 App', 'your-own-app'),
            guide('配置 App：名字、语言、权限文案', 'project-config'),
          ],
        },
        {
          text: 'App 和页面',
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
          text: '视图和布局',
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
          text: '文字、图片、颜色',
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
          text: '控件、输入和手势',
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
          ],
        },
        {
          text: '图层和动画',
          items: [
            guide('用图层画圆角、阴影、渐变和形状', 'layers'),
            guide('画一条路径', 'drawing-paths'),
            guide('让视图动起来', 'view-animations'),
            guide('做动画', 'animation'),
            guide('每一帧执行一次代码', 'frame-callback'),
          ],
        },
        {
          text: '网络和网页',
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
          text: '数据和工具',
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
          text: '系统能力',
          items: [
            guide('读设备和系统的信息', 'device-info'),
            guide('复制和粘贴文字', 'clipboard'),
            guide('让手机震一下', 'haptics'),
            guide('用面容 ID 确认身份', 'face-id'),
            guide('取用户的位置', 'get-location'),
            guide('发本地通知', 'local-notifications'),
            guide('拍一张照片', 'take-photo'),
            guide('从相册选图、把图存进相册', 'pick-photos'),
            guide('让用户选联系人', 'pick-contact'),
            guide('申请跟踪授权', 'tracking-authorization'),
          ],
        },
        {
          text: '原生模块',
          items: [
            guide('从 JS 调原生模块', 'call-native-modules'),
            guide('写自己的原生模块', 'native-modules'),
          ],
        },
      ],
      '/api/': [
        {
          text: '开始',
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
          text: 'App 和事件',
          items: [
            api('Application', 'application'),
            api('EventTarget', 'event-target'),
            api('Event', 'event'),
            api('ErrorEvent', 'error-event'),
            api('PromiseRejectionEvent', 'promise-rejection-event'),
            api('OpenURLEvent', 'open-url-event'),
            api('application.nativeModules', 'native-modules'),
            api('NativeModule', 'native-module'),
          ],
        },
        {
          text: '窗口和页面',
          items: [
            api('UIWindowScene', 'ui-window-scene'),
            api('UISceneSession', 'ui-scene-session'),
            api('UIWindow', 'ui-window'),
            api('UIViewController', 'ui-view-controller'),
            api('UINavigationController', 'ui-navigation-controller'),
            api('UINavigationItem', 'ui-navigation-item'),
            api('UIBarItem', 'ui-bar-item'),
            api('UIBarButtonItem', 'ui-bar-button-item'),
            api('UITabBarController', 'ui-tab-bar-controller'),
            api('UITabBar', 'ui-tab-bar'),
            api('UITabBarItem', 'ui-tab-bar-item'),
            api('UIAlertController', 'ui-alert-controller'),
            api('UIAlertAction', 'ui-alert-action'),
            api('UIActivityViewController', 'ui-activity-view-controller'),
          ],
        },
        {
          text: '视图和布局',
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
          text: '结构体',
          items: [
            api('CGPoint', 'cg-point'),
            api('CGSize', 'cg-size'),
            api('CGRect', 'cg-rect'),
            api('UIEdgeInsets', 'ui-edge-insets'),
            api('NSDirectionalEdgeInsets', 'ns-directional-edge-insets'),
            api('CGAffineTransform', 'cg-affine-transform'),
            api('CAFrameRateRange', 'ca-frame-rate-range'),
            api('NSRange', 'ns-range'),
          ],
        },
        {
          text: '列表',
          items: [
            api('UICollectionView', 'ui-collection-view'),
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
          text: '文字、图片、颜色',
          items: [
            api('UILabel', 'ui-label'),
            api('UIFont', 'ui-font'),
            api('UIImage', 'ui-image'),
            api('UIImageView', 'ui-image-view'),
            api('UIColor', 'ui-color'),
            api('UITraitCollection', 'ui-trait-collection'),
            api('NSAttributedString', 'ns-attributed-string'),
            api('NSMutableAttributedString', 'ns-mutable-attributed-string'),
            api('NSParagraphStyle', 'ns-paragraph-style'),
            api('NSMutableParagraphStyle', 'ns-mutable-paragraph-style'),
            api('NSShadow', 'ns-shadow'),
            api('NSTextAttachment', 'ns-text-attachment'),
          ],
        },
        {
          text: '控件和输入',
          items: [
            api('UIControl', 'ui-control'),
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
            api('NSTextContainer', 'ns-text-container'),
            api('UISearchBar', 'ui-search-bar'),
          ],
        },
        {
          text: '手势',
          items: [
            api('UIGestureRecognizer', 'ui-gesture-recognizer'),
            api('UITapGestureRecognizer', 'ui-tap-gesture-recognizer'),
            api('UILongPressGestureRecognizer', 'ui-long-press-gesture-recognizer'),
            api('UIPanGestureRecognizer', 'ui-pan-gesture-recognizer'),
            api('UIPinchGestureRecognizer', 'ui-pinch-gesture-recognizer'),
            api('UIRotationGestureRecognizer', 'ui-rotation-gesture-recognizer'),
            api('UISwipeGestureRecognizer', 'ui-swipe-gesture-recognizer'),
            api('UIScreenEdgePanGestureRecognizer', 'ui-screen-edge-pan-gesture-recognizer'),
          ],
        },
        {
          text: '图层和动画',
          items: [
            api('CALayer', 'ca-layer'),
            api('CAGradientLayer', 'ca-gradient-layer'),
            api('CAShapeLayer', 'ca-shape-layer'),
            api('UIBezierPath', 'ui-bezier-path'),
            api('CAAnimation', 'ca-animation'),
            api('CAPropertyAnimation', 'ca-property-animation'),
            api('CABasicAnimation', 'ca-basic-animation'),
            api('CAKeyframeAnimation', 'ca-keyframe-animation'),
            api('CASpringAnimation', 'ca-spring-animation'),
            api('CAAnimationGroup', 'ca-animation-group'),
            api('CAMediaTimingFunction', 'ca-media-timing-function'),
            api('CATransaction', 'ca-transaction'),
            api('CADisplayLink', 'ca-display-link'),
            api('NSRunLoop', 'ns-run-loop'),
          ],
        },
        {
          text: '网络',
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
          ],
        },
        {
          text: '网页',
          items: [
            api('WebView', 'web-view'),
            api('WebContents', 'web-contents'),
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
          text: '运行时的全局',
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
          text: '存储',
          items: [
            api('application.storage', 'storage'),
            api('application.fileSystem', 'filesystem'),
            api('NSBundle', 'ns-bundle'),
          ],
        },
        {
          text: '系统能力',
          items: [
            api('UIDevice', 'ui-device'),
            api('UIScreen', 'ui-screen'),
            api('UIScreenMode', 'ui-screen-mode'),
            api('UIPasteboard', 'ui-pasteboard'),
            api('UIFeedbackGenerator', 'ui-feedback-generator'),
            api('UIImpactFeedbackGenerator', 'ui-impact-feedback-generator'),
            api('UISelectionFeedbackGenerator', 'ui-selection-feedback-generator'),
            api('UINotificationFeedbackGenerator', 'ui-notification-feedback-generator'),
          ],
        },
        {
          text: '能力包（要单独安装）',
          items: [
            api('application.keychain', 'keychain'),
            api('LAContext', 'la-context'),
            api('CLLocationManager', 'cl-location-manager'),
            api('CLLocation', 'cl-location'),
            api('CLLocationCoordinate2D', 'cl-location-coordinate-2d'),
            api('CLLocationError', 'cl-location-error'),
            api('UNUserNotificationCenter', 'un-user-notification-center'),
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
            api('UIImagePickerController', 'ui-image-picker-controller'),
            api('PHPickerViewController', 'photos'),
            api('PHPickerConfiguration', 'ph-picker-configuration'),
            api('PHPickerFilter', 'ph-picker-filter'),
            api('PHPickerResult', 'ph-picker-result'),
            api('NSItemProvider', 'ns-item-provider'),
            api('PHPhotoLibrary', 'ph-photo-library'),
            api('CNContactPickerViewController', 'contacts'),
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
      '/internals/': [
        {
          text: '运行时',
          items: [
            internals('总览', ''),
            internals('运行时', 'runtime'),
            internals('桥的通道', 'bridge'),
            internals('参数转换', 'conversion'),
            internals('包装机制', 'wrapper'),
            internals('事件模型', 'events'),
            internals('定时器', 'timers'),
            internals('Intl', 'intl'),
            internals('地区', 'locale'),
            internals('Web 标准的五个全局', 'web-globals'),
            internals('隐私清单', 'privacy-manifest'),
            internals('验收怎么判通过', 'acceptance'),
            internals('交付物、工程和类型检查', 'delivery'),
            internals('还没做的设计和没解的问题', 'pending'),
            internals('能力包', 'capabilities'),
            internals('接入一组类', 'adding-classes'),
            internals('bindgen', 'bindgen'),
            internals('原生模块', 'native-modules'),
          ],
        },
        {
          text: '值的表示',
          items: [
            internals('结构体', 'structs'),
            internals('枚举和位掩码', 'enums'),
            internals('颜色', 'ui-color'),
            internals('图片', 'ui-image'),
            internals('动图', 'animated-image'),
          ],
        },
        {
          text: '界面',
          items: [
            internals('Auto Layout', 'auto-layout'),
            internals('滚动', 'scrolling'),
            internals('导航', 'navigation'),
            internals('系统弹窗和分享面板', 'alerts'),
            internals('外观特征', 'traits'),
            internals('毛玻璃', 'effects'),
            internals('输入框', 'text-input'),
            internals('多行输入', 'text-view'),
            internals('列表', 'collection-view'),
            internals('富文本', 'attributed-string'),
            internals('页面的出现和消失', 'appearance'),
            internals('被链接打开', 'open-url'),
            internals('图层', 'ca-layer'),
            internals('动画', 'ca-animation'),
            internals('数值控件', 'value-controls'),
            internals('转圈和进度条', 'indicators'),
            internals('工具条和搜索框', 'bars'),
          ],
        },
        {
          text: '网络和存储',
          items: [
            internals('网络', 'network'),
            internals('WebView', 'web-view'),
            internals('本地存储', 'storage'),
            internals('文件读写', 'filesystem'),
            internals('App 包', 'bundle'),
            internals('Keychain', 'keychain'),
          ],
        },
        {
          text: '系统能力',
          items: [
            internals('设备、剪贴板、触感反馈', 'system'),
            internals('跟踪授权和广告标识', 'app-tracking-transparency'),
            internals('随机数', 'crypto'),
            internals('面容 ID 认证', 'local-authentication'),
            internals('拍照', 'camera'),
            internals('相册', 'photos'),
            internals('通讯录选择器', 'contacts'),
            internals('定位', 'core-location'),
            internals('通知', 'user-notifications'),
          ],
        },
      ],
      '/': [
        {
          text: '项目',
          items: [
            { text: '文档首页', link: '/' },
            { text: '项目说明', link: '/project' },
            { text: '文档写法', link: '/writing-guide' },
          ],
        },
      ],
    },

    // The docs are generally long, so the on-this-page outline on the right goes down to level-3
    // headings
    outline: { level: [2, 3], label: '本页目录' },

    search: {
      provider: 'local',
      options: {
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

    docFooter: { prev: '上一篇', next: '下一篇' },
    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '目录',
    darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切换到浅色',
    darkModeSwitchTitle: '切换到深色',
  },
});

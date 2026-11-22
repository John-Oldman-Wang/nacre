// Style changes on top of the default theme: colors, fonts, corner radii. The structure and
// components of doc pages are untouched; the home page is our own NacreHome component, which is
// all that both the Chinese and English index.md contain
import DefaultTheme from 'vitepress/theme';
import NacreHome from './home/NacreHome.vue';
import './custom.css';

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('NacreHome', NacreHome);
  },
};

/**
 * Quick-Clip 主题注册表
 *
 * 新增自定义主题只需两步（无需修改 Go 后端或设置页面）：
 * 1. 在 `frontend/src/themes/<id>.css` 中使用 `:root[data-theme="<id>"]` 覆写 CSS 变量，
 *    或直接编写更深度的组件样式覆写（例如 `:root[data-theme="<id>"] .slot-item { ... }`）。
 * 2. 在本文件顶部引入该 CSS，并在下方 `THEMES` 数组中添加对应的主题元数据。
 */

import './default.css';
import './dark.css';
import './warm.css';
import './optical-glass.css';
import './silver-film.css';

import { writable } from 'svelte/store';
import { WindowSetDarkTheme, WindowSetLightTheme } from '../../wailsjs/runtime/runtime';

export const DEFAULT_THEME_ID = 'default';
const THEME_STORAGE_KEY = 'quick-clip-theme';

export const THEMES = [
    {
        id: 'default',
        name: '默认浅霜',
        description: '原始通透浅色磨砂风格',
        colorScheme: 'light',
        preview: {
            bg: '#eef3f8',
            header: '#f4f8fb',
            surface: '#ffffff',
            border: '#cbd5e1',
            accent: '#2563eb',
            text: '#334155',
            muted: '#94a3b8',
        },
    },
    {
        id: 'dark',
        name: '暗夜磨砂',
        description: '低眩光深色玻璃质感',
        colorScheme: 'dark',
        preview: {
            bg: '#131924',
            header: '#192231',
            surface: '#222d3f',
            border: '#334155',
            accent: '#60a5fa',
            text: '#e2e8f0',
            muted: '#64748b',
        },
    },
    {
        id: 'warm',
        name: '暖调素纸',
        description: '柔和米白纸感与暖棕点缀',
        colorScheme: 'light',
        preview: {
            bg: '#f5f0e6',
            header: '#f8f4ec',
            surface: '#fffdf9',
            border: '#dcd1be',
            accent: '#c26d2d',
            text: '#3c3128',
            muted: '#a09382',
        },
    },
    {
        id: 'optical-glass',
        name: '极简玻璃',
        description: '空气网格底色、同心白卡片、墨黑胶囊与克制翠绿信号',
        colorScheme: 'light',
        preview: {
            bg: 'linear-gradient(135deg, #e4ecf4 0%, #f3f4f6 52%, #e3f0ea 100%)',
            header: 'rgba(255, 255, 255, 0.78)',
            surface: '#ffffff',
            border: 'rgba(17, 17, 20, 0.1)',
            accent: '#111114',
            text: '#111114',
            muted: '#63636a',
        },
    },
    {
        id: 'silver-film',
        name: '富士相纸',
        description: '暖白相纸底色、哑光黑机身顶盖、胶片盒鲜绿与刻度红标',
        colorScheme: 'light',
        preview: {
            bg: '#f4f2ec',
            header: '#161616',
            surface: '#eae7df',
            border: '#d6d2c8',
            accent: '#00995a',
            text: '#121212',
            muted: '#8a8883',
        },
    },
];

export const currentTheme = writable(DEFAULT_THEME_ID);

export function resolveTheme(themeId) {
    return THEMES.find((theme) => theme.id === themeId) || THEMES[0];
}

export function applyTheme(themeId) {
    const theme = resolveTheme(themeId);
    const root = document.documentElement;
    root.dataset.theme = theme.id;
    root.style.colorScheme = theme.colorScheme || 'light';
    currentTheme.set(theme.id);

    try {
        localStorage.setItem(THEME_STORAGE_KEY, theme.id);
    } catch (_) {
        // 忽略隐私模式或存储受限异常
    }

    if (typeof window !== 'undefined' && window.runtime) {
        try {
            if (theme.colorScheme === 'dark') {
                WindowSetDarkTheme();
            } else {
                WindowSetLightTheme();
            }
        } catch (_) {
            // 非 Wails 原生容器环境（如浏览器开发预览）安全跳过
        }
    }

    return theme;
}

export function initTheme() {
    let cached = '';
    try {
        cached = localStorage.getItem(THEME_STORAGE_KEY) || '';
    } catch (_) {
        cached = '';
    }
    return applyTheme(cached || DEFAULT_THEME_ID);
}

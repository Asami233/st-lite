// 手机减负：关闭模糊、动画、阴影、背景等吃 GPU 的视觉效果
// 设置存在本机 localStorage 里，只影响这台设备，电脑上打开酒馆不受影响
// 兼容原版 SillyTavern 与 TauriTavern（TT 酒馆）

const STORE_KEY = 'st-lite-settings';
const isTT = () => !!(window.__TAURITAVERN__ || window.__TAURI_RUNNING__);

const OPTIONS = [
    { key: 'noBlur', cls: 'lite-no-blur', def: true, label: '关闭毛玻璃模糊', hint: '效果最明显，主题里的半透明模糊会变成纯色半透明' },
    { key: 'noShadow', cls: 'lite-no-shadow', def: true, label: '关闭文字和面板阴影', hint: '长消息滚动、流式输出时更顺' },
    { key: 'noAnim', cls: 'lite-no-anim', def: true, label: '关闭动画和过渡', hint: '面板开合直接出现，加载转圈图标保留' },
    { key: 'noBg', cls: 'lite-no-bg', def: false, label: '隐藏聊天背景图', hint: '用动图或大图背景时建议打开', ttHint: 'TT 里状态栏和导航栏的颜色由原生绘制，这一项只隐藏页面里的背景' },
    { key: 'noChatAvatar', cls: 'lite-no-chat-avatar', def: false, label: '隐藏聊天里的头像', hint: '楼层多时能少一些图片渲染' },
    { key: 'lazyMes', cls: 'lite-lazy-mes', def: false, label: '屏幕外的楼层先不渲染', hint: '长聊天滚动更顺，往上翻时可能轻微跳动', ttHint: '已开 TT 自带的「聊天 DOM 虚拟化」就不需要这一项' },
];

function loadSettings() {
    const defaults = Object.fromEntries(OPTIONS.map(o => [o.key, o.def]));
    try {
        return { ...defaults, ...JSON.parse(localStorage.getItem(STORE_KEY)) };
    } catch {
        return defaults;
    }
}

function saveSettings(settings) {
    try {
        localStorage.setItem(STORE_KEY, JSON.stringify(settings));
    } catch { /* 忽略 */ }
}

function applySettings(settings) {
    const root = document.documentElement;
    for (const o of OPTIONS) root.classList.toggle(o.cls, !!settings[o.key]);
    root.classList.toggle('lite-tt', isTT());
}

function ttTips() {
    if (!isTT()) return '';
    return `
        <div class="st-lite-tip">
            <b>TT 酒馆自带的优化，建议一起打开：</b><br>
            · 用户设置 →「聊天 DOM 虚拟化」：超长聊天只挂载屏幕附近的楼层，效果最大<br>
            · 用户设置 →「流式传输帧速率」：调到 15～20，流式输出时更省电不发烫
        </div>`;
}

function buildSettingsPanel(container, settings) {
    if (container.querySelector('.st-lite-settings')) return;
    const tt = isTT();
    const rows = OPTIONS.map(o => `
        <label class="checkbox_label">
            <input type="checkbox" data-key="${o.key}" ${settings[o.key] ? 'checked' : ''}>
            <span>${o.label}</span>
        </label>
        <div class="st-lite-hint">${tt && o.ttHint ? o.ttHint : o.hint}</div>`).join('');

    const panel = document.createElement('div');
    panel.className = 'st-lite-settings';
    panel.innerHTML = `
        <div class="inline-drawer">
            <div class="inline-drawer-toggle inline-drawer-header">
                <b>手机减负${tt ? '（TT 版）' : ''}</b>
                <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
            </div>
            <div class="inline-drawer-content">
                ${rows}
                <div class="st-lite-hint" style="margin-left:0">设置只对本机生效，切换后立即生效，无需刷新。</div>
                ${ttTips()}
            </div>
        </div>`;

    panel.addEventListener('change', (e) => {
        const key = e.target.dataset?.key;
        if (!key) return;
        settings[key] = e.target.checked;
        saveSettings(settings);
        applySettings(settings);
    });

    container.appendChild(panel);
}

// TT 用 ES 模块加载扩展，而且不等扩展跑完就开始启动界面，所以设置区可能还没准备好，等它出现再挂
function whenContainer(fn) {
    const find = () => document.getElementById('extensions_settings2') || document.getElementById('extensions_settings');
    const found = find();
    if (found) return fn(found);
    const observer = new MutationObserver(() => {
        const el = find();
        if (!el) return;
        observer.disconnect();
        fn(el);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), 30000);
}

const settings = loadSettings();
applySettings(settings);
whenContainer(container => buildSettingsPanel(container, settings));
// TT 的宿主对象可能比扩展晚一点就绪，就绪后补上 TT 专属的说明
Promise.resolve(window.__TAURITAVERN__?.ready ?? window.__TAURITAVERN_MAIN_READY__).then(() => {
    if (!isTT()) return;
    applySettings(settings);
    const old = document.querySelector('.st-lite-settings');
    if (old && !old.querySelector('.st-lite-tip')) {
        old.remove();
        whenContainer(container => buildSettingsPanel(container, settings));
    }
}).catch(() => {});

import {
    getMidFromLiveUpItem,
    getMidFromReactionItem,
    getMidFromVueProps,
    getOpusAuthorUid,
    getUidFromVueInstance,
    SPACE_UID_REGEX,
} from "@/core/dom/uid-extractor";
import { preserveMentionDisplay } from "@/core/dom/text-utils";
import { type RawConfig, StyleScope } from "./rule-types";

export { StyleScope, } from "./rule-types";
const COMMON_REG = /^https:\/\/[a-z0-9.]+\.bilibili\.com\/.*/;
const VIDEO_REG = /^https:\/\/www\.bilibili\.com\/(video|list)\/.*/;

const VIDEO_CARD_A_SELECTOR = /* css-selector*/ "a.bili-video-card__info--owner:is([href*='space.bilibili.com'], [href*='/list/']) /* 兼容BiliFix脚本 */, .bili-video-card__author, a.up-name";
const VIDEO_CARD_TEXT_SELECTOR = ".bili-video-card__info--author, .bili-video-card__text span[title], .up-name__text";
const NEW_DYNAMIC_OPUS_ONE = /^https:\/\/www\.bilibili\.com\/opus\/\d+/
const USER_SPACE_DYNAMIC = /^https:\/\/space\.bilibili\.com\/\d+\/dynamic/;
const DYNAMIC_PAGE = /^https:\/\/t\.bilibili\.com\/(?:\?[^#]*)?$/;
const OLD_DYNAMIC_PAGE = /^https:\/\/t\.bilibili\.com\/\d+(?:\?[^#]*)?(?:#.*)?$/;
// 投票弹窗的 iframe（space 页打开它时是跨域，扫描只能由 frame 自己跑）
export const VOTE_PAGE = /^https:\/\/t\.bilibili\.com\/vote\//;

const rawConfig: RawConfig[] = [
    {
        urlPattern: VIDEO_REG,
        rule: { name: "视频页面", styleScope: StyleScope.Editable, aSelector: ".up-name" }
    },
    {
        urlPattern: VIDEO_REG,
        rule: { name: "视频页面-Staff", styleScope: StyleScope.Minimal, aSelector: "a.staff-name" }
    },
    {
        urlPattern: VIDEO_REG,
        rule: {
            name: "视频页面-推荐",
            styleScope: StyleScope.Minimal,
            aSelector: ".upname a",
            textSelector: "span.name",
            container: "div.rec-list"
        }
    },
    {
        urlPattern: /^https:\/\/space\.bilibili\.com\/.*/,
        rule: { name: "空间", styleScope: StyleScope.Editable, aSelector: ".nickname" }
    },
    {
        urlPattern: /^https:\/\/space\.bilibili\.com\/\d+\/relation\/(follow|fans)(?:[/?#].*)?$/,
        rule: {
            name: "空间关注/粉丝",
            styleScope: StyleScope.Editable,
            aSelector: "a.relation-card-info__uname",
            container: "main.space-main",
        }
    },
    {
        urlPattern:
            /^https:\/\/space\.bilibili\.com\/\d+(?:\?.*)?$/,
        rule: {
            name: "空间-最近投币/点赞",
            styleScope: StyleScope.Minimal,
            aSelector: "a.bili-video-card__author",
            textSelector: ".bili-video-card__text span[title]",
            container: "section.home-section",
        }
    },
    {
        urlPattern:
            /^https:\/\/space\.bilibili\.com\/\d+\/favlist\?(?=[^#]*\bfid=\d+\b)(?=[^#]*\bftype=create\b)[^#]*(?:#.*)?$/,
        rule: {
            name: "空间收藏夹",
            styleScope: StyleScope.Minimal,
            aSelector: ".bili-video-card__author",
            textSelector: ".bili-video-card__text span[title]",
            container: ".favlist-main",
        }
    },
    {
        urlPattern:
            /^https:\/\/www\.bilibili\.com\/watchlater\/list(?:\?[^#]*)?(?:#.*)?$/,
        rule: {
            name: "稍后再看",
            styleScope: StyleScope.Minimal,
            aSelector: ".bili-video-card__author",
            textSelector: ".bili-video-card__text span[title]",
            container: "body",
        }
    },
    {
        urlPattern: /^https:\/\/www\.bilibili\.com\/?(?:index\.html)?(?:\?[^#]*)?(?:#.*)?$/,
        rule: {
            name: "首页",
            styleScope: StyleScope.Minimal,
            aSelector: VIDEO_CARD_A_SELECTOR,
            textSelector: VIDEO_CARD_TEXT_SELECTOR,
            container: "#app",
        }
    },
    {
        urlPattern: /^https:\/\/search\.bilibili\.com\/(all|video|article)/,
        rule: {
            name: "搜索",
            styleScope: StyleScope.Minimal,
            aSelector: `${VIDEO_CARD_A_SELECTOR}, a.flex_start.flex_inline`,
            textSelector: `${VIDEO_CARD_TEXT_SELECTOR}, span.lh_xs`,
        }
    },
    {
        urlPattern: /^https:\/\/www\.bilibili\.com\/v\/popular(?:\/[a-z_]+)?\/?(?:\?[^#]*)?(?:#.*)?$/,
        rule: {
            name: "热门",
            styleScope: StyleScope.Minimal,
            aSelector: ".up-name",
            container: "div.popular-container",
            uidResolver: el =>
                (el.closest(".video-card") as HTMLElement | null)?.__vue__?.$props?.videoData
                    ?.owner?.mid?.toString() ||
                null,
        }
    },
    {
        urlPattern: /^https:\/\/www\.bilibili\.com\/v\/[a-z]+\/?(?:\?[^#]*)?(?:#.*)?$/,
        rule: {
            name: "分区",
            styleScope: StyleScope.Minimal,
            aSelector: VIDEO_CARD_A_SELECTOR,
            textSelector: VIDEO_CARD_TEXT_SELECTOR,
            container: "#app",
        }
    },
    {
        urlPattern: /^https:\/\/www\.bilibili\.com\/c\/[a-z0-9_-]+\/?(?:\?[^#]*)?(?:#.*)?$/,
        rule: {
            name: "频道",
            styleScope: StyleScope.Minimal,
            aSelector: VIDEO_CARD_A_SELECTOR,
            textSelector: VIDEO_CARD_TEXT_SELECTOR,
            container: "#app",
        }
    },
    {
        urlPattern: COMMON_REG,
        rule: {
            name: "评论区",
            styleScope: StyleScope.Editable,
            aSelector: "#user-name a",
            container: "div#info",
        }
    },
    {
        urlPattern: /^https:\/\/message\.bilibili\.com\/(?:[^#]*)?(?:#\/)?whisper(?:\/|$)/,
        rule: {
            name: "私信-侧边栏",
            styleScope: StyleScope.Minimal,
            aSelector: 'div[data-id^="contact"]',
            textSelector: 'div[class*="_SessionItem__Name"]',
            container: 'div[class^="_Sidebar_"]',
            uidResolver: el =>
                el.closest('[data-id^="contact_"]')?.getAttribute("data-id")?.split("_")?.[1] || null,
        }
    },
    {
        urlPattern: /^https:\/\/message\.bilibili\.com\/(?:[^#]*)?(?:#\/)?whisper(?:\/|$)/,
        rule: {
            name: "私信-当前",
            styleScope: StyleScope.Minimal,
            textSelector: 'div[class^="_ContactName_"]',
            container: 'div[class^="_ChatHeader_"]',
            uidResolver: () => location.href.match(/#\/whisper\/mid(\d+)/)?.[1] || null,
            originalNameResolver: () => {
                const uid = location.href.match(/#\/whisper\/mid(\d+)/)?.[1];
                if (!uid) return null;
                const sessionName = document
                    .querySelector(`[data-id="contact_${uid}"] div[class*="_SessionItem__Name"]`) as
                    | HTMLElement
                    | null;
                return (
                    sessionName?.dataset.bilimemoOriginal?.trim() ||
                    sessionName?.textContent?.trim() ||
                    null
                );
            },
        }
    },
    {
        urlPattern: USER_SPACE_DYNAMIC,
        rule: {
            name: "个人空间动态",
            styleScope: StyleScope.Minimal,
            aSelector: "div.bili-dyn-title span.bili-dyn-title__text",
            container: ".bili-dyn-list",
        }
    },
    {
        urlPattern: USER_SPACE_DYNAMIC,
        rule: {
            name: "个人空间动态-点赞-悬停",
            styleScope: StyleScope.Minimal,
            aSelector: "a.bili-user-profile-view__info__uname",
            container: "div.bili-user-profile",
        }
    },
    // <bili-user-profile> 的昵称在 shadow DOM 里（#title > a#name），uid 只在同根 #avatar 的 href 上
    {
        urlPattern: COMMON_REG,
        rule: {
            name: "悬停用户卡-评论组件",
            styleScope: StyleScope.Minimal,
            aSelector: "a#name",
            container: "#title",
            uidResolver: el => {
                const href = el.closest("#view")?.querySelector("a#avatar")?.getAttribute("href");
                return href?.match(SPACE_UID_REGEX)?.[1] ?? null;
            },
        }
    },
    {
        urlPattern:
            /^https:\/\/message\.bilibili\.com\/(?:[^#]*)?(?:#\/)?(?:reply|love|at)(?:\/|$)/,
        rule: {
            name: "回复/赞/AT",
            styleScope: StyleScope.Minimal,
            aSelector: "a.interaction-item__uname",
            container: "div.message-content",
        }
    },
    {
        urlPattern: DYNAMIC_PAGE,
        rule: {
            name: "动态页（所有动态）",
            styleScope: StyleScope.Editable,
            textSelector: "span.bili-dyn-title__text",
            container: "div.bili-dyn-item__main",
            uidResolver: el => getUidFromVueInstance(el.parentElement),
        }
    },
    {
        urlPattern: new RegExp(`${USER_SPACE_DYNAMIC.source}|${NEW_DYNAMIC_OPUS_ONE.source}|${DYNAMIC_PAGE.source}|${OLD_DYNAMIC_PAGE.source}`),
        rule: {
            name: "动态正文-提及",
            styleScope: StyleScope.Minimal,
            aSelector: /* css selector */`
p a[href*='space.bilibili.com'], /* 动态主页 */
[data-type='at'] /* 个人主页/动态页面的at */
`,
            container: ["div.bili-dyn-content", "div.opus-module-content"],
            displayTextResolver: preserveMentionDisplay,
            directText: true
        }
    },
    // 弹出层规则
    {
        urlPattern: COMMON_REG,
        rule: {
            name: "最近-UP动态",
            styleScope: StyleScope.Minimal,
            aSelector: "div.user-name a",
            container: "div.header-dynamic-list-item",
        }
    },
    {
        urlPattern: COMMON_REG,
        rule: {
            name: "最近-收藏夹",
            styleScope: StyleScope.Minimal,
            aSelector: "span.header-fav-card__info--name",
            textSelector: "span.header-fav-card__info--name span",
            container: "div.favorite-panel-popover",
        }
    },
    {
        urlPattern: COMMON_REG,
        rule: {
            name: "最近-历史",
            styleScope: StyleScope.Minimal,
            textSelector: "div.header-history-card__info--name span",
            container: "div.history-panel-popover",
            uidResolver: getMidFromVueProps,
            matchByName: true, // 兜底
        }
    },
    {
        urlPattern: COMMON_REG,
        rule: {
            name: "最近-正在直播",
            styleScope: StyleScope.Minimal,
            aSelector: "a.up-item",
            textSelector: "div.up-name",
            container: "div.living-up-list",
            uidResolver: getMidFromLiveUpItem, // href 是直播间ID不是UID，mid 只能在组件 props 里取
            matchByName: true,
        }
    },
    {
        urlPattern: NEW_DYNAMIC_OPUS_ONE,
        rule: {
            name: "动态（新）",
            styleScope: StyleScope.Editable,
            aSelector: "div.opus-module-author__name",
            uidResolver: getOpusAuthorUid,
        }
    },
    {
        urlPattern: OLD_DYNAMIC_PAGE,
        rule: {
            name: "动态（旧）",
            styleScope: StyleScope.Minimal,
            textSelector: "span.bili-dyn-title__text",
            uidResolver: el => getUidFromVueInstance(el.parentElement),
        }
    }, {
        urlPattern: new RegExp(`${USER_SPACE_DYNAMIC.source}|${NEW_DYNAMIC_OPUS_ONE.source}|${DYNAMIC_PAGE.source}|${OLD_DYNAMIC_PAGE.source}`),
        rule: {
            name: "动态-转发",
            styleScope: StyleScope.Minimal,
            textSelector: "span.dyn-orig-author__name",
            container: "div.dyn-orig-author",
            uidResolver: el => getOpusAuthorUid(el.parentElement) || getOpusAuthorUid(el),
        }
    },
    {
        urlPattern: new RegExp(`${USER_SPACE_DYNAMIC.source}|${DYNAMIC_PAGE.source}`),
        rule: {
            name: "动态-点赞",
            styleScope: StyleScope.Minimal,
            aSelector: 'span[data-module="desc"]',
            container: "div.bili-dyn-interaction__item",
        }
    },
    {
        urlPattern: OLD_DYNAMIC_PAGE,
        rule: {
            name: "动态详情-赞与转发",
            styleScope: StyleScope.Minimal,
            aSelector: ".reaction-item__name",
            directText: true,
            uidResolver: getMidFromReactionItem,
        }
    },
    {
        urlPattern: VOTE_PAGE,
        rule: {
            name: "投票-发起人",
            styleScope: StyleScope.Minimal,
            aSelector: ".row.main-info .vote-creator > .vote-user-name",
            container: "#bp-app",
            uidResolver: el => {
                const uid = (el.closest(".vote-info-wrapper") as any)?.__vue__?.$props?.uid;
                return uid ? String(uid) : null;
            },
        }
    },
    {
        urlPattern: VOTE_PAGE,
        rule: {
            name: "投票-关注人",
            styleScope: StyleScope.Minimal,
            aSelector: ".user-list.expanded > .user-li .user-name > span",
            container: "#bp-app",
            uidResolver: el => {
                const row = el.closest(".user-li");
                const rows = row?.parentElement;
                if (!row || !rows) return null;
                const index = Array.prototype.indexOf.call(rows.children, row);
                const users = (el.closest(".my-followee") as any)?.__vue__?.$props?.userList;
                const uid = users?.[index]?.uid;
                return uid ? String(uid) : null;
            },
        }
    }, {
        urlPattern: /^https:\/\/search\.bilibili\.com\/(all|live|upuser)/,
        rule: {
            name: "搜索页面-UP主",
            styleScope: StyleScope.Minimal, //⬇️ ext install Kaesinol.inline-css-selector-comments
            aSelector: /* css selector */ `
a.user-name /* all */,
a.p_relative /* upuser */,
a.live-title /* live/全部 | 主播 */,
a.bili-live-card__info--uname /* live/直播间 */`,
            textSelector: /* css selector */ `
a.user-name /* all */,
a.live-title span/* live/全部 | 主播 */,
span.bili-live-card__info--author/* live/直播间 */`,
            directText: true,
            matchByName: true, // 因为搜索结果的UP主链接也可能不是UID
        }
    }, {
        urlPattern: VIDEO_REG,
        rule: { name: "视频简介-提及", styleScope: StyleScope.Minimal, aSelector: '.basic-desc-info a.mention-user', displayTextResolver: preserveMentionDisplay }
    },
    {
        urlPattern: VIDEO_REG,
        rule: { name: "视频-提及", styleScope: StyleScope.Minimal, aSelector: 'a[data-type="mention"]', displayTextResolver: preserveMentionDisplay }
    }, {
        urlPattern: /https:\/\/www\.bilibili\.com\/history/,
        rule: {
            name: "历史记录",
            styleScope: StyleScope.Minimal,
            aSelector: 'a.bili-video-card__author',
            textSelector: "div.bili-video-card__text span:not(:empty)"
        }
    }
];
export const config = rawConfig;

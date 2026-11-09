import { describe, expect, it } from "vitest";
import { SPACE_UID_REGEX } from "../core/dom/uid-extractor";
import { getMatchedRules } from "../core/injection/rule-runtime";
import { BILI_LOCALE_CODES, stripBiliLocale } from "./bili-url";

const VIDEO_URL = "https://www.bilibili.com/video/BV1x5kiYtEmo/";

describe("stripBiliLocale", () => {
  it.each(BILI_LOCALE_CODES)("strips the /%s/ segment", (code) => {
    expect(
      stripBiliLocale(`https://www.bilibili.com/${code}/video/BV1x5kiYtEmo/`),
    ).toBe(VIDEO_URL);
  });

  it("strips a bare locale root and keeps query/hash", () => {
    expect(stripBiliLocale("https://www.bilibili.com/zh-Hans")).toBe(
      "https://www.bilibili.com/",
    );
    expect(
      stripBiliLocale("https://www.bilibili.com/en/opus/123?spm=x#reply"),
    ).toBe("https://www.bilibili.com/opus/123?spm=x#reply");
  });

  it.each(["all", "video", "v", "c", "fr", "xx", "EN", "en-US", "zh-hans"])(
    "keeps non-locale first segment %s",
    (segment) => {
      const url = `https://search.bilibili.com/${segment}?keyword=x`;
      expect(stripBiliLocale(url)).toBe(url);
    },
  );

  it("keeps an ordinary URL untouched", () => {
    expect(stripBiliLocale(VIDEO_URL)).toBe(VIDEO_URL);
  });
});

describe("locale-prefixed pages match the same rules", () => {
  const urls = [
    VIDEO_URL,
    "https://www.bilibili.com/",
    "https://www.bilibili.com/watchlater/list",
    "https://space.bilibili.com/336742326/dynamic",
    "https://search.bilibili.com/all?keyword=x",
    "https://t.bilibili.com/",
    "https://message.bilibili.com/#/whisper/mid123",
  ];

  it.each(urls)("%s", (url) => {
    const plain = getMatchedRules(url).map((rule) => rule.name);
    const localized = url.replace(/^(https:\/\/[^/]+)\//, "$1/en/");

    expect(plain.length).toBeGreaterThan(0);
    expect(getMatchedRules(localized).map((rule) => rule.name)).toEqual(plain);
  });
});

describe("SPACE_UID_REGEX", () => {
  it.each([
    ["//space.bilibili.com/336742326/", "336742326"],
    ["//space.bilibili.com/en/336742326/?spm_id_from=333.788", "336742326"],
    ["https://www.bilibili.com/list/123", "123"],
    ["https://www.bilibili.com/en/list/123", "123"],
    ["https://space.bilibili.com/ja/456/dynamic", "456"],
  ])("extracts uid from %s", (href, uid) => {
    expect(href.match(SPACE_UID_REGEX)?.[1]).toBe(uid);
  });

  it("does not treat a locale-only path as a uid", () => {
    expect(
      "https://www.bilibili.com/en/video/BV1x5kiYtEmo/".match(SPACE_UID_REGEX),
    ).toBeNull();
  });
});

# Writing 文章头版

日常发文只需填写封面路径和替代文字。已知作者时填写署名，有作品原始链接时优先用作品页。沿用现有图片流程，为位图准备 640 和 1200 两种 WebP 文件。

```yaml
header-img: "img/illustrations/autumn-park.jpg"
header-img-alt: "秋日的城市公园，橘红色树冠下，人们在阳光里散步。"
header-img-credit: "Yukiko Noritake"
header-img-credit-href: "https://www.yukikonoritake.com/"
```

## 什么时候手动切换

发文时写上 `hero_layout`。页面生成时就按这个排法输出，首屏不用等封面加载完再改布局。

* `hero_layout: split` 适合人物、方图和竖版插画。桌面左侧标题，右侧封面。
* `hero_layout: stacked` 适合风景、横向叙事、长标题和较长导语。先显示标题，再显示封面。
* 省略这一行或设为 `auto` 时，浏览器仍会在封面加载后选择排法。小于 960px 的屏幕统一上下排。无封面只显示文字头版，Asides 独立排版。

左右排要求图片宽高比不超过 1.25，标题不超过 64 个单位，导语不超过 180 个单位。英文字符和空格各计 1，汉字等非 ASCII 字符各计 2。导语优先用 subtitle，其次用 dek。

## 发布前检查

检查桌面和手机预览。标题超过三行、人物被裁掉或图中文字不完整时，试另一种排法。封面可以点击查看完整原图。不要把署名写进图片。没有可靠出处时留空。

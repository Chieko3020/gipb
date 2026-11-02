# Struna · 原神个人代肝

个人代肝服务的静态宣传与价目网站。

- 网站：[gipb.chieko3020.cn](https://gipb.chieko3020.cn/)
- 仅支持米哈游官方天空岛服务器。
- 提供日常代理、高难挑战、地图探索、其它任务、养成代理和材料采集六类价目。
- 八地区价目包含主线、地图与其它服务页面；支持保存完整价目长图。
- 网站不包含在线下单、支付、登录、后台或交互计算器。

## 本地开发

需要Node.js 22.23.4或更高版本，以及npm 9.6.5或更高版本。正式依赖版本以锁文件为准。

```bash
npm --prefix web ci
cd web
npx playwright install chromium
cd ..
npm run dev
```

本地地址为 `http://127.0.0.1:4327`。

## 构建与检查

```bash
npm run check
npm run build
npm test
```

`npm run build`生成静态网页，并通过无头Chromium从同一份价目数据导出完整PNG长图；产物位于 `web/dist/`。构建长图需要可运行的Chromium、系统依赖及中文字体。Linux环境若缺少依赖，可在 `web/` 下运行 `npx playwright install --with-deps chromium`。

本地预览使用 `npm run preview`。部署时由静态HTTP服务器提供 `web/dist/`，支持目录中的独立HTML地址；网站无需Node.js生产服务。

## 内容维护

- 公开价目、任务列表、联系方式与服务说明维护在 `web/src/data/catalog.json`。
- 最近更新维护在 `web/src/data/news.json`，首页与 `/news/` 使用同一正式价目组件完整展示；回归检查确保更新报价与正式价目一致。
- 页面和长图读取同一份数据；价格按千分之一元整数保存，例如0.125元保存为125。
- 修改数据后重新运行完整构建和检查，确保地区合计、版本分项、优惠及长图一致。
- 传说与邀约每幕30元；部族纪闻每组三幕30元；邀约按全结局交付，不按全成就交付。
- 至冬主线7.0、7.1、7.2长期九折，地图7.0、7.2长期九折；7.2主线第五、六幕各30元及子任务已列价，7.2地图原价160元、九折144元，具体任务待更新；主线180元优惠162元，地图425元优惠382.5元，地区605元优惠544.5元。
- `web/public/images/` 为网页使用的地区主题插画，不代表真实游戏地图。
- 内部需求、调研、执行与验收记录不随源码发布。

## 技术与目录

采用Astro、TypeScript与静态CSS；浏览器脚本用于复制联系方式等简单交互。Playwright用于无头浏览器验证及长图导出。

```text
web/src/               页面、组件、样式与公开数据
web/public/images/     优化后的主题图片
web/public/downloads/  完整价目PNG
web/scripts/           构建辅助、长图导出与验证
web/dist/              构建产物（不入库）
```

部署配置与证书由站点环境单独维护，不存入源码仓库。

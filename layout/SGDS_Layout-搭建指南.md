# SGDS_Layout：ODC 布局区块搭建指南

> **更新（SGDS 3.34.0）**：`sgds-layout.css` 已并入 `dist/sgds-odc.css`，`sgds-layout.js` 已并入 `dist/sgds-odc.js`，不需要再单独导入。新建 Library 时，请以 `blocks/CATALOGUE.md` 里的 `SGDS_Layout` 为准。

做好以后，每个新项目都自带新加坡政府网站的标准页头和页脚：

```
┌─────────────────────────────────────────────────────┐
│ 🦁 A Singapore Government Agency Website   (Masthead)│  ← 固定，政府网站必需
├─────────────────────────────────────────────────────┤
│ AppName   首页  申请  我的申请  资源 ▾       [登录]  │  ← Mainnav：由参数生成，手机端自动折叠
├─────────────────────────────────────────────────────┤
│  [Breadcrumbs 占位符]                               │
│  [Title 占位符]                    [Actions 占位符] │
│  [MainContent 占位符]                               │
├─────────────────────────────────────────────────────┤
│  Footer：标题、描述、链接栏、Contact/Feedback/Privacy │  ← 由参数生成
└─────────────────────────────────────────────────────┘
```

效果图：`preview-desktop.png`、`preview-mobile-menu.png`、`preview-night.png`；本地可以打开 `demo.html` 预览。

> **为什么页头和页脚用 JS 生成？**
> `<sgds-mainnav>` 和 `<sgds-footer>` 要求菜单项是它们的**直接子元素**。ODC 的 Placeholder、List 可能会额外包一层 `<div>`，导致菜单错位。所以页头和页脚由 `sgds-layout.js` 根据区块参数生成，页面正文仍然用普通的 ODC Placeholder，可以照常拖拽。

> **注意**：ODC Studio 的菜单和属性名称是按常见版本写的，你的界面可能略有差别。第一次搭完后，请先在一个测试 App 里确认效果。

---

## A. 在 SGDS Library 里搭建（只做一次）

### A1. 样式
把 `sgds-layout.css` 粘贴到 SGDS Theme 样式表的**最后面**，放在 `sgds-odc.css` 之后。

### A2. 脚本
**Interface → Scripts → Import Script**，导入 `sgds-layout.js`，并设为 **Public**。
（`sgds-web-components.umd.min.js` 之前已经导入过。）

### A3. 两个 Structure（Data → Structures，都设为 Public）

| Structure | 属性（都是 Text） | 说明 |
|---|---|---|
| `SGDS_MenuItem` | `Label`、`Url`、`Group` | `Group` 留空就是普通菜单项；`Group` 相同的项会合并成一个下拉菜单 |
| `SGDS_FooterLink` | `Column`、`Label`、`Url` | 按 `Column` 分组，显示成页脚的链接栏 |

### A4. 新建区块 `SGDS_Layout`（Interface → UI Flows → 新建 Block，设为 Public）

**Required Scripts**：按顺序添加 `sgds-web-components`、`sgds-layout`。

**Input Parameters**（除 AppName 外都不是必填）：

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `AppName` | Text | — | 没有 Logo 时，显示为品牌文字 |
| `HomeUrl` | Text | `"./"` | 点击品牌跳转的地址；`"./"` 表示 App 首页 |
| `LogoUrl` | Text | `""` | Logo 图片地址；填了就显示图片 |
| `LogoAlt` | Text | `""` | Logo 图片的替代文字；留空则用 AppName |
| `MenuItems` | SGDS_MenuItem List | — | 主菜单 |
| `ActiveItem` | Text | `""` | 当前页面菜单项的 Label 或 Url，用来高亮 |
| `ActionLabel` | Text | `""` | 右上角按钮文字，例如 "Log in"；留空就不显示 |
| `ActionUrl` | Text | `""` | 按钮链接；留空则点击时触发 `OnActionClick` 事件 |
| `ActionVariant` | Text | `"primary"` | 按钮样式：`"primary"` 或 `"outline"` |
| `Fluid` | Boolean | `False` | True 时页头占满屏幕宽度 |
| `FooterTitle` | Text | `""` | 页脚标题 |
| `FooterDescription` | Text | `""` | 页脚描述 |
| `FooterLinks` | SGDS_FooterLink List | — | 页脚链接栏 |
| `ContactUrl` / `FeedbackUrl` / `PrivacyUrl` / `TermsUrl` | Text | `"#"` | 政府网站必需的固定链接 |
| `FaqUrl` / `SitemapUrl` | Text | `""` | 可选；留空就不显示 |
| `CopyrightLiner` | Text | `"Government of Singapore"` | 版权文字 |

**Event**：`OnActionClick`（Is Mandatory = No）

**Placeholders**：`Breadcrumbs`、`Title`、`Actions`、`MainContent`

### A5. 区块的控件结构
按下面的层级拖控件。括号里是要设置的属性。

```
Container  (Style Classes = "sgds-layout")
├─ HTML Element  Name=SkipLink  Tag=a  (Attributes: class = "sgds-layout__skip")
│     └─ Text  "Skip to main content"
├─ Container  Name=HeaderHost  (Style Classes = "sgds-layout__header";  Attributes: role = "banner")
│     ← 保持空，由 JS 填充
├─ Container  Name=MainArea  (Style Classes = "sgds-layout__main";  Attributes: role = "main")
│  └─ Container  (Style Classes = "sgds-container")
│     ├─ Container  (Style Classes = "sgds-layout__breadcrumbs")
│     │     └─ Placeholder  Breadcrumbs
│     ├─ Container  (Style Classes = "sgds-layout__title-row")
│     │  ├─ Container  (Style Classes = "sgds-layout__title")    └─ Placeholder  Title
│     │  └─ Container  (Style Classes = "sgds-layout__actions")  └─ Placeholder  Actions
│     └─ Placeholder  MainContent
└─ Container  Name=FooterHost  (Style Classes = "sgds-layout__footer";  Attributes: role = "contentinfo")
      ← 保持空，由 JS 填充
```

### A6. 区块逻辑

**① Client Action `TriggerActionClick`**：只有一个节点，Trigger Event → `OnActionClick`。

**② Client Action `Render`**：先拖两个 JSON Serialize 节点（`SerializeMenu`、`SerializeFooter`），再拖一个 JavaScript 节点。

JS 节点的输入参数和赋值：

| JS 参数 | 赋值 |
|---|---|
| `HeaderId` | `HeaderHost.Id` |
| `FooterId` | `FooterHost.Id` |
| `SkipId` | `SkipLink.Id` |
| `MainId` | `MainArea.Id` |
| `MenuJSON` | `SerializeMenu.JSON`（ODC 表达式里没有 `JSONSerialize()`，请在 JS 节点前加一个 JSON Serialize 节点，数据为 `MenuItems`） |
| `FooterJSON` | `SerializeFooter.JSON`（同上，数据为 `FooterLinks`） |
| 其他参数 | 同名的区块参数直接传入（AppName、HomeUrl、LogoUrl、LogoAlt、ActiveItem、ActionLabel、ActionUrl、ActionVariant、Fluid、FooterTitle、FooterDescription、ContactUrl、FeedbackUrl、FaqUrl、SitemapUrl、PrivacyUrl、TermsUrl、CopyrightLiner） |

JS 代码：
```js
SGDSLayout.renderHeader($parameters.HeaderId, {
  AppName: $parameters.AppName,
  HomeUrl: $parameters.HomeUrl,
  LogoUrl: $parameters.LogoUrl,
  LogoAlt: $parameters.LogoAlt,
  MenuItems: $parameters.MenuJSON,
  ActiveItem: $parameters.ActiveItem,
  ActionLabel: $parameters.ActionLabel,
  ActionUrl: $parameters.ActionUrl,
  ActionVariant: $parameters.ActionVariant,
  Fluid: $parameters.Fluid,
  onAction: function () { $actions.TriggerActionClick(); }
});

SGDSLayout.renderFooter($parameters.FooterId, {
  Title: $parameters.FooterTitle,
  Description: $parameters.FooterDescription,
  Links: $parameters.FooterJSON,
  ContactUrl: $parameters.ContactUrl,
  FeedbackUrl: $parameters.FeedbackUrl,
  FaqUrl: $parameters.FaqUrl,
  SitemapUrl: $parameters.SitemapUrl,
  PrivacyUrl: $parameters.PrivacyUrl,
  TermsUrl: $parameters.TermsUrl,
  CopyrightLiner: $parameters.CopyrightLiner
});

SGDSLayout.wireSkipLink($parameters.SkipId, $parameters.MainId);
```

**③ 区块事件**：
- **OnReady** → 调用 `Render`
- **OnParametersChanged** → 调用 `Render`（参数变化时，例如当前菜单项变了，就重新生成）

**④ 可选：夜间模式切换**。新建一个 Public Client Action `SGDS_SetNightMode`，输入参数 `IsNight`（Boolean），JS 节点代码：
```js
SGDSLayout.setNightMode($parameters.IsNight);
```
用户的选择会存在 localStorage 里，下次打开自动恢复。

### A7. 发布 Library

---

## B. 新项目里使用

### B1. 添加依赖
**Manage Dependencies** → SGDS Library，勾选以下项目，然后点 **Apply**：
- SGDS Theme
- `SGDS_Layout`
- `SGDS_MenuItem`、`SGDS_FooterLink`
- `SGDS_SetNightMode`（如果做了 A6 ④）

再把 App 主题的 **Base Theme** 设为 `SGDS`。

### B2. 推荐：在 App 里包一层 `AppLayout`，菜单只写一次
在 App 的 Common 流程里新建 Block `AppLayout`：
- 输入参数：`ActiveItem`（Text）
- Placeholders：`Breadcrumbs`、`Title`、`Actions`、`MainContent`
- 内部只放一个 `SGDS_Layout`，把 4 个占位符一一透传进去
- 在 `SGDS_Layout` 上填写：
  - `AppName = "GrantPortal"`
  - `MenuItems`：用 List 字面量填写

    | Label | Url | Group |
    |---|---|---|
    | Home | `Home` | |
    | Apply | `Apply` | |
    | My applications | `MyApplications` | |
    | Eligibility | `Eligibility` | Resources |
    | FAQ | `FAQ` | Resources |

  - `ActiveItem = ActiveItem`
  - `FooterTitle`、`FooterLinks`、`ContactUrl` 等页脚参数

> **Url 写屏幕名即可**（例如 `Apply`）。`sgds-layout.js` 会把它补成 App 根路径下的地址 `/YourApp/Apply`，所以无论当前地址是 `…/YourApp`、`…/YourApp/` 还是 `…/YourApp/Home`，都会跳到同一个页面。以 `/`、`#`、`?` 或 `https:` 等开头的地址会原样使用。
>
> 如果 App 不是部署在 `/YourApp/` 这样的一级路径下（例如用了自定义域名），在 JS 代码的 `renderHeader` 和 `renderFooter` 配置里加上 `BaseUrl: "/"`（或实际的根路径）。
>
> 出于安全考虑，`javascript:`、`data:` 等脚本地址会被替换成 `#`。

### B3. 每个页面
1. 新建一个 **Empty** 屏幕。
2. 拖入 `AppLayout`，把 `ActiveItem` 设为 `"Apply"`（当前页面对应的菜单项）。
3. 在占位符里放内容：
   - **Title** 放一个 Text，Style Classes 写 `heading1`，或者用 `sgds:text-heading-lg sgds:font-bold`。
   - **Actions** 放按钮。
   - **MainContent** 放正文，可以用 `sgds-grid` / `sgds-col-*` 排版。

### B4. 登录按钮
- 跳转到登录页：`ActionLabel = "Log in"`，`ActionUrl = "Login"`。
- 执行自定义逻辑：`ActionUrl` 留空，然后处理 `AppLayout` 里 `SGDS_Layout` 的 `OnActionClick` 事件。
- 已登录时隐藏按钮：`ActionLabel = If(GetUserId() = NullIdentifier(), "Log in", "")`。

---

## 已知限制
- 菜单链接是普通 `<a href>`，点击会**整页刷新**跳转，不走 ODC 的单页路由，所以比 ODC 的 Link 控件稍慢，但功能正常。
- 页头和页脚是由 JS 生成的，ODC Studio 设计视图里显示为空白，运行时才会出现。
- 在 Studio 里预览，以及控件属性名称，可能因 ODC 版本不同而略有差别。

# Canvas Split Arrows

Split a double-headed arrow on an Obsidian Canvas (`A ↔ B`) into two one-way arrows (`A → B` and `B → A`) drawn side by side, so you can click, label, recolor or delete each direction on its own.

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/JianyuLi)

[中文说明](#中文说明)

## Features

- **Split a double-headed arrow.** Right-click the edge and choose **Split double-headed arrow**, or select it and run the same command from the command palette.
- **Separate two overlapping arrows.** If you already drew `A → B` and `B → A` between the same two sides, Canvas paints them on top of each other. Right-click either one and choose the same item to pull them apart.
- The forward arrow keeps the original label and connection points. The reverse arrow keeps the original color.
- Works with Canvas's own undo and redo.
- Both arrows are saved as ordinary edges in the `.canvas` file ([JSON Canvas 1.0](https://jsoncanvas.org/spec/1.0/)). The plugin adds one extra field, `"canvasSplitArrowsLane": 1` or `-1`, to remember which side each arrow is drawn on. If you disable the plugin, both arrows stay in the file and remain editable; they are just drawn on the same line again.

## Installation

Search for **Canvas Split Arrows** in **Settings → Community plugins → Browse**, then install and enable it. The core **Canvas** plugin must be enabled.

Manual install: download `main.js` and `manifest.json` from the [latest release](../../releases/latest) into `<your vault>/.obsidian/plugins/canvas-split-arrows/`, then enable the plugin under **Settings → Community plugins**.

## Compatibility

- Desktop only. Requires Obsidian 1.15.1 or later.
- Tested on Obsidian desktop 1.15.1.
- Obsidian does not offer a public API for drawing Canvas edges, so this plugin relies on Canvas's internal (undocumented) interfaces: the `canvas:edge-menu` event and the edge's `updatePath` / `setData` methods. A future Obsidian update could break the side-by-side drawing. If that happens, your `.canvas` files are not affected; please [open an issue](../../issues).
- No network access, no telemetry, and no access to files outside your vault.

## About the author

Made by Self_Distiller ([after-image.com](https://after-image.com)).

I built this plugin while studying AI with Obsidian Canvas, where I draw how ideas connect and often need arrows in both directions. I also make a course, **Single-Agent Building: Beginner Course** (单一智能体搭建初级课程). It teaches you to learn AI one lesson at a time with your own AI tool and an Obsidian vault, and to finish by building an agent that does real work for you, without writing code. This plugin comes bundled with the course vault. Course details will be posted at [after-image.com](https://after-image.com).

This plugin is free and always will be. It does not require the course.

## Support

If this plugin saves you time, you can [buy me a coffee](https://buymeacoffee.com/JianyuLi). Thank you!

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/JianyuLi)

## License

[MIT](LICENSE)

---

## 中文说明

把 Obsidian 白板（Canvas）上的一条双向箭头 `A ↔ B` 拆成两条并排的单向箭头 `A → B` 和 `B → A`，每条都可以单独点选、改标签、改颜色或删除。

### 使用

- **拆分双向箭头**：右键点击白板上的双向连线，选择「拆分双向箭头」；也可以先选中连线，再从命令面板运行同名命令。
- **分开重叠的两条箭头**：如果在同一对连接点之间已经画了 `A → B` 和 `B → A`，白板会把它们画在同一条线上。右键其中任意一条，选同一个菜单项即可分开。
- 正向箭头保留原来的标签和连接点，反向箭头沿用原颜色。支持白板自带的撤销和重做。
- 两条箭头都以普通连线保存在 `.canvas` 文件里，插件只多写一个字段 `"canvasSplitArrowsLane": 1` 或 `-1` 记录并排方向。关闭插件后连线仍然保留、可以编辑，只是会重新画在同一条线上。

### 兼容性

- 仅限桌面版，需要 Obsidian 1.15.1 或更新版本，并启用核心插件「白板」。已在桌面版 1.15.1 上测试。
- 白板没有公开的连线绘制接口，插件用到了白板的内部接口，Obsidian 以后更新可能导致并排显示失效，但不会影响 `.canvas` 文件内容。
- 不联网，不收集数据，不读写知识库以外的文件。

### 关于作者

作者 Self_Distiller（[after-image.com](https://after-image.com)）。

这个插件是我用 Obsidian 白板学 AI、画知识之间的关系时做的，经常需要两个方向的箭头。我还做了一门课「单一智能体搭建初级课程」：用你自己的 AI 工具和一个 Obsidian 知识库，每天一节学 AI，最后不写代码、搭出一个能帮你干活的智能体。课程的知识库里自带这个插件。课程信息之后会放在 [after-image.com](https://after-image.com)。

插件永久免费，不需要购买课程也能完整使用。

### 打赏支持

如果这个插件帮到了你，欢迎[请我喝杯咖啡](https://buymeacoffee.com/JianyuLi)，谢谢！

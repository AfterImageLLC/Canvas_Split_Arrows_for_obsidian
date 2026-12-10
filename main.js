var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.js
var main_exports = {};
__export(main_exports, {
  default: () => CanvasSplitArrows
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");
var STRINGS = {
  en: {
    command: "Split double-headed arrow",
    split: "Split into two one-way arrows",
    separated: "Separated two overlapping one-way arrows"
  },
  zh: {
    command: "\u62C6\u5206\u53CC\u5411\u7BAD\u5934",
    split: "\u5DF2\u62C6\u6210\u4E24\u6761\u5355\u5411\u7BAD\u5934",
    separated: "\u5DF2\u5206\u5F00\u4E24\u6761\u91CD\u53E0\u7684\u5355\u5411\u7BAD\u5934"
  }
};
var T = (0, import_obsidian.getLanguage)().startsWith("zh") ? STRINGS.zh : STRINGS.en;
var SIDES = ["top", "bottom", "left", "right"];
var ICON = "arrow-left-right";
var LANE_KEY = "canvasSplitArrowsLane";
var MAX_ENDPOINT_OFFSET = 150;
var EDGE_PADDING = 10;
function readLane(data) {
  const lane = data?.[LANE_KEY];
  return lane === 1 || lane === -1 ? lane : 0;
}
function getAnchor(connection) {
  const { minX, minY, maxX, maxY } = connection.node.getBBox();
  const side = connection.side;
  const vertical = side === "left" || side === "right";
  const x = vertical ? side === "left" ? minX : maxX : (minX + maxX) / 2;
  const y = vertical ? (minY + maxY) / 2 : side === "top" ? minY : maxY;
  return { x, y, vertical, length: vertical ? maxY - minY : maxX - minX };
}
function getAnchorOffset(anchor, normal, amount) {
  return anchor.vertical ? { x: 0, y: (Math.sign(normal.y) || 1) * amount } : { x: (Math.sign(normal.x) || 1) * amount, y: 0 };
}
function translatePoint(point, offset) {
  return { x: point.x + offset.x, y: point.y + offset.y };
}
function translateArrowhead(end, offset) {
  if (!end?.el) return;
  const { style } = end.el;
  style.transform = `translate(${offset.x}px, ${offset.y}px) ${style.transform}`;
}
function renderLane(edge) {
  const lane = readLane(edge.unknownData);
  const curve = edge.bezier;
  if (!lane || !curve?.path || !edge.path) return;
  const start = getAnchor(edge.from);
  const finish = getAnchor(edge.to);
  const shorterSide = Math.min(start.length, finish.length);
  const distance = Math.max(0, Math.min(
    shorterSide * 0.2,
    shorterSide / 2 - EDGE_PADDING,
    MAX_ENDPOINT_OFFSET
  ));
  if (!distance) return;
  const direction = edge.from.node.id < edge.to.node.id ? 1 : -1;
  const normal = {
    x: (curve.from.y - curve.to.y) * direction,
    y: (curve.to.x - curve.from.x) * direction
  };
  const startOffset = getAnchorOffset(start, normal, lane * distance);
  const finishOffset = getAnchorOffset(finish, normal, lane * distance);
  const from = translatePoint(curve.from, startOffset);
  const to = translatePoint(curve.to, finishOffset);
  const cp1 = translatePoint(curve.cp1, startOffset);
  const cp2 = translatePoint(curve.cp2, finishOffset);
  const path = `M${from.x},${from.y} C${cp1.x},${cp1.y} ${cp2.x},${cp2.y} ${to.x},${to.y}`;
  const startPoint = translatePoint(start, startOffset);
  const endPoint = translatePoint(finish, finishOffset);
  const startSegment = edge.fromLineEnd ? "" : `M${startPoint.x},${startPoint.y} L${from.x},${from.y} `;
  const endSegment = edge.toLineEnd ? "" : ` L${endPoint.x},${endPoint.y}`;
  const painted = startSegment + path + endSegment;
  edge.path.display.setAttribute("d", painted);
  edge.path.interaction.setAttribute("d", painted);
  translateArrowhead(edge.fromLineEnd, startOffset);
  translateArrowhead(edge.toLineEnd, finishOffset);
  edge.bezier = { ...curve, from, to, cp1, cp2, path };
}
function getSplitTarget(canvas, edge) {
  if (!canvas || canvas.readonly || typeof canvas.importData !== "function" || typeof canvas.requestSave !== "function" || typeof canvas.markDirty !== "function" || canvas.edges?.get?.(edge?.id) !== edge || typeof edge?.getData !== "function") return null;
  const data = edge.getData();
  if (data.fromNode === data.toNode || !SIDES.includes(data.fromSide) || !SIDES.includes(data.toSide) || !canvas.nodes?.has?.(data.fromNode) || !canvas.nodes.has(data.toNode)) return null;
  if (data.fromEnd === "arrow" && (data.toEnd ?? "arrow") === "arrow") {
    return { data, overlapping: null };
  }
  const direction = getArrowDirection(data);
  if (!direction || readLane(data)) return null;
  for (const candidate of canvas.edges.values()) {
    if (candidate === edge) continue;
    const other = candidate.getData();
    const otherDirection = getArrowDirection(other);
    if (otherDirection && !readLane(other) && direction.start === otherDirection.end && direction.end === otherDirection.start && direction.startSide === otherDirection.endSide && direction.endSide === otherDirection.startSide) return { data, overlapping: other };
  }
  return null;
}
function getArrowDirection(edge) {
  const fromArrow = edge.fromEnd === "arrow";
  const toArrow = (edge.toEnd ?? "arrow") === "arrow";
  if (fromArrow === toArrow) return null;
  return fromArrow ? { start: edge.toNode, startSide: edge.toSide, end: edge.fromNode, endSide: edge.fromSide } : { start: edge.fromNode, startSide: edge.fromSide, end: edge.toNode, endSide: edge.toSide };
}
function newEdgeId(canvas) {
  const bytes = new Uint8Array(8);
  let id;
  do {
    window.crypto.getRandomValues(bytes);
    id = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  } while (canvas.edges.has(id) || canvas.nodes.has(id));
  return id;
}
var CanvasSplitArrows = class extends import_obsidian.Plugin {
  onload() {
    this.patched = /* @__PURE__ */ new Set();
    this.renderLanes = true;
    const refresh = () => this.refreshOpenCanvases();
    this.app.workspace.onLayoutReady(refresh);
    this.registerEvent(this.app.workspace.on("layout-change", refresh));
    this.registerEvent(this.app.workspace.on("file-open", refresh));
    this.registerEvent(this.app.workspace.on("canvas:edge-menu", (menu, edge) => {
      if (!getSplitTarget(edge?.canvas, edge)) return;
      menu.addItem((item) => item.setSection("canvas").setTitle(T.command).setIcon(ICON).onClick(() => this.split(edge.canvas, edge)));
    }));
    this.addCommand({
      id: "split-selected-arrow",
      name: T.command,
      icon: ICON,
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(import_obsidian.ItemView);
        if (view?.getViewType() !== "canvas") return false;
        const canvas = view.canvas;
        if (canvas?.selection?.size !== 1) return false;
        const [edge] = canvas.selection;
        if (!getSplitTarget(canvas, edge)) return false;
        if (!checking) this.split(canvas, edge);
        return true;
      }
    });
  }
  patchEdgePrototype(edge) {
    const proto = Object.getPrototypeOf(edge);
    if (this.patched.has(proto)) return true;
    const { updatePath, setData } = proto;
    if (typeof updatePath !== "function" || typeof setData !== "function") return false;
    const isActive = () => this.renderLanes;
    function updateWithLane(...args) {
      const result = updatePath.apply(this, args);
      if (isActive()) renderLane(this);
      return result;
    }
    function setDataWithLane(...args) {
      const before = readLane(this.unknownData);
      const result = setData.apply(this, args);
      if (isActive() && before !== readLane(this.unknownData)) {
        this.canvas.markDirty(this);
      }
      return result;
    }
    proto.updatePath = updateWithLane;
    proto.setData = setDataWithLane;
    this.patched.add(proto);
    this.register(() => {
      if (proto.updatePath === updateWithLane) proto.updatePath = updatePath;
      if (proto.setData === setDataWithLane) proto.setData = setData;
    });
    return true;
  }
  refreshOpenCanvases() {
    for (const { view } of this.app.workspace.getLeavesOfType("canvas")) {
      const canvas = view.canvas;
      if (!canvas?.edges || typeof canvas.markDirty !== "function") continue;
      for (const edge of canvas.edges.values()) {
        if (!readLane(edge.unknownData)) continue;
        if (this.renderLanes) this.patchEdgePrototype(edge);
        canvas.markDirty(edge);
      }
    }
  }
  onunload() {
    this.renderLanes = false;
    this.refreshOpenCanvases();
  }
  split(canvas, edge) {
    const target = getSplitTarget(canvas, edge);
    if (!target || !this.patchEdgePrototype(edge)) return;
    const { data, overlapping } = target;
    const forward = overlapping ? data : { ...data, fromEnd: "none", toEnd: "arrow" };
    const reverse = overlapping ?? {
      id: newEdgeId(canvas),
      fromNode: data.toNode,
      fromSide: data.toSide,
      fromEnd: "none",
      toNode: data.fromNode,
      toSide: data.fromSide,
      toEnd: "arrow",
      color: data.color
    };
    canvas.requestPushHistory?.run?.();
    canvas.importData({ nodes: [], edges: [
      { ...forward, [LANE_KEY]: 1 },
      { ...reverse, [LANE_KEY]: -1 }
    ] }, false);
    canvas.requestSave();
    canvas.requestPushHistory?.run?.();
    new import_obsidian.Notice(overlapping ? T.separated : T.split);
  }
};

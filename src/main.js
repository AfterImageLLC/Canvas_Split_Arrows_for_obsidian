import { ItemView, Notice, Plugin, getLanguage } from "obsidian";

const STRINGS = {
  en: {
    command: "Split double-headed arrow",
    split: "Split into two one-way arrows",
    separated: "Separated two overlapping one-way arrows",
  },
  zh: {
    command: "拆分双向箭头",
    split: "已拆成两条单向箭头",
    separated: "已分开两条重叠的单向箭头",
  },
};
const T = getLanguage().startsWith("zh") ? STRINGS.zh : STRINGS.en;
const SIDES = ["top", "bottom", "left", "right"];
const ICON = "arrow-left-right";
const LANE_KEY = "canvasSplitArrowsLane";
const MAX_ENDPOINT_OFFSET = 150;
const EDGE_PADDING = 10;

function readLane(data) {
  const lane = data?.[LANE_KEY];
  return lane === 1 || lane === -1 ? lane : 0;
}

function getAnchor(connection) {
  const { minX, minY, maxX, maxY } = connection.node.getBBox();
  const side = connection.side;
  const vertical = side === "left" || side === "right";
  const x = vertical ? (side === "left" ? minX : maxX) : (minX + maxX) / 2;
  const y = vertical ? (minY + maxY) / 2 : (side === "top" ? minY : maxY);
  return { x, y, vertical, length: vertical ? maxY - minY : maxX - minX };
}

function getAnchorOffset(anchor, normal, amount) {
  return anchor.vertical
    ? { x: 0, y: (Math.sign(normal.y) || 1) * amount }
    : { x: (Math.sign(normal.x) || 1) * amount, y: 0 };
}

function translatePoint(point, offset) {
  return { x: point.x + offset.x, y: point.y + offset.y };
}

function translateArrowhead(end, offset) {
  if (!end?.el) return;
  // The native update restores the original transform before each call.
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
    MAX_ENDPOINT_OFFSET,
  ));
  if (!distance) return;

  // Both travel directions use the same perpendicular and the same gap at both ends.
  const direction = edge.from.node.id < edge.to.node.id ? 1 : -1;
  const normal = {
    x: (curve.from.y - curve.to.y) * direction,
    y: (curve.to.x - curve.from.x) * direction,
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
  // Canvas positions its edge label from this curve.
  edge.bezier = { ...curve, from, to, cp1, cp2, path };
}

function getSplitTarget(canvas, edge) {
  if (
    !canvas || canvas.readonly ||
    typeof canvas.importData !== "function" ||
    typeof canvas.requestSave !== "function" ||
    typeof canvas.markDirty !== "function" ||
    canvas.edges?.get?.(edge?.id) !== edge ||
    typeof edge?.getData !== "function"
  ) return null;

  const data = edge.getData();
  if (
    data.fromNode === data.toNode ||
    !SIDES.includes(data.fromSide) || !SIDES.includes(data.toSide) ||
    !canvas.nodes?.has?.(data.fromNode) || !canvas.nodes.has(data.toNode)
  ) return null;

  if (data.fromEnd === "arrow" && (data.toEnd ?? "arrow") === "arrow") {
    return { data, overlapping: null };
  }

  const direction = getArrowDirection(data);
  if (!direction || readLane(data)) return null;

  // Canvas can draw opposite edges over each other when both share the same anchors.
  for (const candidate of canvas.edges.values()) {
    if (candidate === edge) continue;
    const other = candidate.getData();
    const otherDirection = getArrowDirection(other);
    if (
      otherDirection && !readLane(other) &&
      direction.start === otherDirection.end &&
      direction.end === otherDirection.start &&
      direction.startSide === otherDirection.endSide &&
      direction.endSide === otherDirection.startSide
    ) return { data, overlapping: other };
  }
  return null;
}

function getArrowDirection(edge) {
  const fromArrow = edge.fromEnd === "arrow";
  const toArrow = (edge.toEnd ?? "arrow") === "arrow";
  if (fromArrow === toArrow) return null;
  return fromArrow
    ? { start: edge.toNode, startSide: edge.toSide, end: edge.fromNode, endSide: edge.fromSide }
    : { start: edge.fromNode, startSide: edge.fromSide, end: edge.toNode, endSide: edge.toSide };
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

export default class CanvasSplitArrows extends Plugin {
  onload() {
    this.patched = new Set();
    this.renderLanes = true;
    const refresh = () => this.refreshOpenCanvases();
    this.app.workspace.onLayoutReady(refresh);
    this.registerEvent(this.app.workspace.on("layout-change", refresh));
    this.registerEvent(this.app.workspace.on("file-open", refresh));

    this.registerEvent(this.app.workspace.on("canvas:edge-menu", (menu, edge) => {
      if (!getSplitTarget(edge?.canvas, edge)) return;
      menu.addItem((item) => item
        .setSection("canvas")
        .setTitle(T.command)
        .setIcon(ICON)
        .onClick(() => this.split(edge.canvas, edge)));
    }));

    this.addCommand({
      id: "split-selected-arrow",
      name: T.command,
      icon: ICON,
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(ItemView);
        if (view?.getViewType() !== "canvas") return false;
        const canvas = view.canvas;
        if (canvas?.selection?.size !== 1) return false;
        const [edge] = canvas.selection;
        if (!getSplitTarget(canvas, edge)) return false;
        if (!checking) this.split(canvas, edge);
        return true;
      },
    });
  }

  patchEdgePrototype(edge) {
    const proto = Object.getPrototypeOf(edge);
    if (this.patched.has(proto)) return true;
    const { updatePath, setData } = proto;
    if (typeof updatePath !== "function" || typeof setData !== "function") return false;

    const isActive = () => this.renderLanes;
    // Keep Canvas responsible for anchors and arrowheads. Adjust only the drawn curve.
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
      color: data.color,
    };

    // Use Canvas's live model, its autosave, and its native undo stack.
    canvas.requestPushHistory?.run?.();
    canvas.importData({ nodes: [], edges: [
      { ...forward, [LANE_KEY]: 1 },
      { ...reverse, [LANE_KEY]: -1 },
    ] }, false);
    canvas.requestSave();
    canvas.requestPushHistory?.run?.();
    new Notice(overlapping ? T.separated : T.split);
  }
}

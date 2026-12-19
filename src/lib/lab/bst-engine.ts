/**
 * Port of Arif1138/Binary-Search-Tree-C/BinarySearchTree.c
 * Original C functions: createNode, insert, findMin, findMax, deleteNode (0/1/2-child), inorder.
 * Browser-demo extensions: search, preorder, postorder, step-by-step comparison path traces,
 * height/node-count metrics, and deterministic SVG coordinate layout.
 */

export interface BstNode {
  data: number;
  left: BstNode | null;
  right: BstNode | null;
}

export interface BstStepTrace {
  visitedPath: number[];
  activeNode: number | null;
  note: string;
  found?: boolean;
}

export const BST_MAIN_SAMPLE = [50, 30, 20, 40, 70, 60, 80] as const;

export function cloneBst(node: BstNode | null): BstNode | null {
  if (!node) return null;
  return {
    data: node.data,
    left: cloneBst(node.left),
    right: cloneBst(node.right),
  };
}

export function bstInsert(root: BstNode | null, value: number): BstNode {
  if (!root) {
    return { data: value, left: null, right: null };
  }
  if (value < root.data) {
    return { data: root.data, left: bstInsert(root.left, value), right: cloneBst(root.right) };
  }
  if (value > root.data) {
    return { data: root.data, left: cloneBst(root.left), right: bstInsert(root.right, value) };
  }
  return cloneBst(root)!;
}

export function bstInsertWithTrace(
  root: BstNode | null,
  value: number
): { root: BstNode; trace: BstStepTrace[] } {
  const trace: BstStepTrace[] = [];
  const path: number[] = [];

  const insertRec = (node: BstNode | null): BstNode => {
    if (!node) {
      trace.push({
        visitedPath: [...path, value],
        activeNode: value,
        note: `Inserted ${value} at NULL leaf position.`,
        found: true,
      });
      return { data: value, left: null, right: null };
    }

    path.push(node.data);
    if (value < node.data) {
      trace.push({
        visitedPath: [...path],
        activeNode: node.data,
        note: `${value} < ${node.data}: descending left.`,
      });
      return { data: node.data, left: insertRec(node.left), right: cloneBst(node.right) };
    }
    if (value > node.data) {
      trace.push({
        visitedPath: [...path],
        activeNode: node.data,
        note: `${value} > ${node.data}: descending right.`,
      });
      return { data: node.data, left: cloneBst(node.left), right: insertRec(node.right) };
    }
    trace.push({
      visitedPath: [...path],
      activeNode: node.data,
      note: `${value} already exists (duplicates ignored).`,
      found: true,
    });
    return cloneBst(node)!;
  };

  return { root: insertRec(root), trace };
}

export function bstFindMin(root: BstNode | null): BstNode | null {
  if (!root) return null;
  let curr = root;
  while (curr.left) curr = curr.left;
  return curr;
}

export function bstFindMax(root: BstNode | null): BstNode | null {
  if (!root) return null;
  let curr = root;
  while (curr.right) curr = curr.right;
  return curr;
}

export function bstDelete(root: BstNode | null, value: number): BstNode | null {
  if (!root) return null;
  if (value < root.data) {
    return { data: root.data, left: bstDelete(root.left, value), right: cloneBst(root.right) };
  }
  if (value > root.data) {
    return { data: root.data, left: cloneBst(root.left), right: bstDelete(root.right, value) };
  }
  if (!root.left) return cloneBst(root.right);
  if (!root.right) return cloneBst(root.left);
  const successor = bstFindMin(root.right)!;
  return {
    data: successor.data,
    left: cloneBst(root.left),
    right: bstDelete(root.right, successor.data),
  };
}

export function bstDeleteWithTrace(
  root: BstNode | null,
  value: number
): { root: BstNode | null; trace: BstStepTrace[] } {
  const trace: BstStepTrace[] = [];
  const path: number[] = [];

  const deleteRec = (node: BstNode | null): BstNode | null => {
    if (!node) {
      trace.push({
        visitedPath: [...path],
        activeNode: null,
        note: `${value} not found; tree unchanged.`,
        found: false,
      });
      return null;
    }
    path.push(node.data);
    if (value < node.data) {
      trace.push({
        visitedPath: [...path],
        activeNode: node.data,
        note: `${value} < ${node.data}: searching left.`,
      });
      return { data: node.data, left: deleteRec(node.left), right: cloneBst(node.right) };
    }
    if (value > node.data) {
      trace.push({
        visitedPath: [...path],
        activeNode: node.data,
        note: `${value} > ${node.data}: searching right.`,
      });
      return { data: node.data, left: cloneBst(node.left), right: deleteRec(node.right) };
    }
    if (!node.left && !node.right) {
      trace.push({
        visitedPath: [...path],
        activeNode: node.data,
        note: `Deleted leaf node ${node.data} (0 children).`,
        found: true,
      });
      return null;
    }
    if (!node.left || !node.right) {
      trace.push({
        visitedPath: [...path],
        activeNode: node.data,
        note: `Bypassed 1-child node ${node.data}.`,
        found: true,
      });
      return cloneBst(node.left ?? node.right);
    }
    const successor = bstFindMin(node.right)!;
    trace.push({
      visitedPath: [...path, successor.data],
      activeNode: successor.data,
      note: `Replaced 2-child node ${node.data} with inorder successor ${successor.data}.`,
      found: true,
    });
    return {
      data: successor.data,
      left: cloneBst(node.left),
      right: bstDelete(node.right, successor.data),
    };
  };

  return { root: deleteRec(root), trace };
}

export function bstSearchWithTrace(
  root: BstNode | null,
  value: number
): { found: boolean; trace: BstStepTrace[] } {
  const trace: BstStepTrace[] = [];
  const path: number[] = [];
  let curr = root;

  while (curr) {
    path.push(curr.data);
    if (value === curr.data) {
      trace.push({
        visitedPath: [...path],
        activeNode: curr.data,
        note: `Found ${value}!`,
        found: true,
      });
      return { found: true, trace };
    }
    if (value < curr.data) {
      trace.push({
        visitedPath: [...path],
        activeNode: curr.data,
        note: `${value} < ${curr.data}: go left.`,
      });
      curr = curr.left;
    } else {
      trace.push({
        visitedPath: [...path],
        activeNode: curr.data,
        note: `${value} > ${curr.data}: go right.`,
      });
      curr = curr.right;
    }
  }

  trace.push({
    visitedPath: [...path],
    activeNode: null,
    note: `${value} not found in BST.`,
    found: false,
  });
  return { found: false, trace };
}

export function bstInorder(root: BstNode | null): number[] {
  if (!root) return [];
  return [...bstInorder(root.left), root.data, ...bstInorder(root.right)];
}

export function bstPreorder(root: BstNode | null): number[] {
  if (!root) return [];
  return [root.data, ...bstPreorder(root.left), ...bstPreorder(root.right)];
}

export function bstPostorder(root: BstNode | null): number[] {
  if (!root) return [];
  return [...bstPostorder(root.left), ...bstPostorder(root.right), root.data];
}

export function bstCountNodes(root: BstNode | null): number {
  if (!root) return 0;
  return 1 + bstCountNodes(root.left) + bstCountNodes(root.right);
}

export function bstGetHeight(root: BstNode | null): number {
  if (!root) return 0;
  return 1 + Math.max(bstGetHeight(root.left), bstGetHeight(root.right));
}

export function buildSampleBst(): BstNode {
  let root: BstNode | null = null;
  for (const val of BST_MAIN_SAMPLE) {
    root = bstInsert(root, val);
  }
  return root!;
}

export interface BstLayoutNode {
  value: number;
  x: number;
  y: number;
  parentX: number | null;
  parentY: number | null;
}

export function computeBstLayout(root: BstNode | null): BstLayoutNode[] {
  const result: BstLayoutNode[] = [];
  if (!root) return result;
  const maxDepth = Math.max(1, bstGetHeight(root));
  const yStep = Math.min(58, Math.max(38, 220 / Math.max(1, maxDepth - 0.3)));

  const traverse = (
    node: BstNode | null,
    depth: number,
    minX: number,
    maxX: number,
    parentX: number | null,
    parentY: number | null
  ) => {
    if (!node) return;
    const x = (minX + maxX) / 2;
    const y = 34 + depth * yStep;
    result.push({ value: node.data, x, y, parentX, parentY });
    traverse(node.left, depth + 1, minX, x, x, y);
    traverse(node.right, depth + 1, x, maxX, x, y);
  };

  traverse(root, 0, 24, 536, null, null);
  return result;
}

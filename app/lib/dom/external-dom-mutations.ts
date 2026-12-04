/**
 * Keeps React's commit phase alive when a browser extension moves DOM nodes.
 *
 * Translation tools (Chrome/Edge "Translate this page", the Google Translate
 * extension) and other DOM-mutating extensions rewrite text nodes that React
 * owns, e.g. by wrapping them in `<font>`/`<span>` elements. React then calls
 * `removeChild` / `insertBefore` with a node whose real parent is no longer the
 * one it remembers and the whole tree crashes with:
 *
 *   NotFoundError: Failed to execute 'removeChild' on 'Node':
 *   The node to be removed is not a child of this node.
 *
 * The app opts out of machine translation at the HTML level (`translate="no"`
 * plus the `notranslate` meta), but an extension can still force a
 * translation. These guards never throw for an externally moved node, so the
 * reconciler can finish the commit and the next render repairs the subtree.
 */

const GUARD_FLAG = "__langoExternalDomGuard";

type GuardedWindow = Window & { [GUARD_FLAG]?: boolean };

const warned = new Set<string>();

function warnOnce(method: string) {
  if (process.env.NODE_ENV === "production" || warned.has(method)) return;
  warned.add(method);
  console.warn(
    `[lango] Skipped a ${method} on a node moved by a browser extension. The app will repair the subtree on the next render.`,
  );
}

export function installExternalDomMutationGuard() {
  if (typeof window === "undefined") return;

  const guardedWindow = window as GuardedWindow;
  if (guardedWindow[GUARD_FLAG]) return;
  guardedWindow[GUARD_FLAG] = true;

  const nativeRemoveChild = Node.prototype.removeChild;
  const nativeInsertBefore = Node.prototype.insertBefore;
  const nativeReplaceChild = Node.prototype.replaceChild;

  Node.prototype.removeChild = function removeChild<T extends Node>(
    this: Node,
    child: T,
  ): T {
    if (child.parentNode !== this) {
      warnOnce("removeChild");
      return child;
    }
    return nativeRemoveChild.call(this, child) as T;
  } as typeof Node.prototype.removeChild;

  Node.prototype.insertBefore = function insertBefore<T extends Node>(
    this: Node,
    node: T,
    reference: Node | null,
  ): T {
    if (reference && reference.parentNode !== this) {
      warnOnce("insertBefore");
      return this.appendChild(node) as T;
    }
    return nativeInsertBefore.call(this, node, reference) as T;
  } as typeof Node.prototype.insertBefore;

  Node.prototype.replaceChild = function replaceChild<T extends Node>(
    this: Node,
    node: T,
    child: Node,
  ): T {
    if (child.parentNode !== this) {
      warnOnce("replaceChild");
      this.appendChild(node);
      return child as T;
    }
    return nativeReplaceChild.call(this, node, child) as T;
  } as typeof Node.prototype.replaceChild;
}

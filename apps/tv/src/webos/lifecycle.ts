/**
 * Ciclo de vida do app na TV.
 * - visibilitychange: o app vai para segundo plano ao abrir Netflix etc.
 * - webOSRelaunch: o usuário abriu o Jarvis OS de novo com ele já em execução
 *   (handlesRelaunch=false → o sistema traz o app à frente sozinho).
 */
export type LifecycleHandlers = {
  onHidden: () => void;
  onVisible: (hiddenForMs: number) => void;
  onRelaunch: () => void;
};

export function installLifecycle(doc: Document, h: LifecycleHandlers): void {
  let hiddenAt = 0;
  doc.addEventListener(
    'visibilitychange',
    function () {
      if (doc.hidden) {
        hiddenAt = new Date().getTime();
        h.onHidden();
      } else {
        const ms = hiddenAt ? new Date().getTime() - hiddenAt : 0;
        hiddenAt = 0;
        h.onVisible(ms);
      }
    },
    false,
  );
  doc.addEventListener(
    'webOSRelaunch',
    function () {
      h.onRelaunch();
    },
    false,
  );
}

// Go full screen on the first tap (browsers do not allow it without one).
// iPhone Safari has no full screen for pages, so nothing happens there.
(() => {
    const root = document.documentElement;
    const request = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!request) return;

    let armed = true, retries = 1, enteredAt = 0;
    addEventListener('click', () => {
        if (!armed || document.fullscreenElement) return;
        armed = false;
        enteredAt = Date.now();
        Promise.resolve(request.call(root, { navigationUI: 'hide' })).catch(() => { armed = true; });
    }, true);

    // The camera permission prompt can drop full screen right away: try once more on the next tap.
    // Leaving later is the viewer's choice and is respected.
    document.addEventListener('fullscreenchange', () => {
        if (!document.fullscreenElement && retries && Date.now() - enteredAt < 10000) {
            retries--;
            armed = true;
        }
    });
})();

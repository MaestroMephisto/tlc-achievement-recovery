const appPath = "/tlc-achievement-recovery/";

export function canCountVisit(page: {
    origin: string;
    pathname: string;
    framed: boolean;
    automated: boolean;
    doNotTrack: string | null;
    globalPrivacyControl: boolean;
}) {
    return page.origin === "https://maestromephisto.github.io"
        && (page.pathname === appPath || page.pathname === appPath + "index.html")
        && !page.framed && !page.automated && page.doNotTrack !== "1" && !page.globalPrivacyControl;
}

// Called once before React starts. Never pass the current URL, referrer, or app state.
export function countVisit(endpoint: string) {
    if (!canCountVisit({
        origin: location.origin, pathname: location.pathname, framed: window.top !== window,
        automated: navigator.webdriver || /HeadlessChrome|PhantomJS/i.test(navigator.userAgent),
        doNotTrack: navigator.doNotTrack,
        globalPrivacyControl: "globalPrivacyControl" in navigator && navigator.globalPrivacyControl === true,
    })) return;

    function count() {
        if (document.visibilityState !== "visible") return;
        document.removeEventListener("visibilitychange", count);
        const pixel = new Image();
        pixel.crossOrigin = "anonymous";
        pixel.referrerPolicy = "no-referrer";
        pixel.src = endpoint + "?p=/tlc-achievement-recovery";
    }
    if (document.visibilityState === "visible") count();
    else document.addEventListener("visibilitychange", count);
}

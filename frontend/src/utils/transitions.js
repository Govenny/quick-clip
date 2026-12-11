import { cubicOut } from 'svelte/easing';

/**
 * Create a CSS cubic-bezier easing function solved with Newton-Raphson.
 */
export function cubicBezier(p1x, p1y, p2x, p2y) {
    return (t) => {
        if (t <= 0) return 0;
        if (t >= 1) return 1;

        let u = t;
        for (let i = 0; i < 8; i++) {
            const inv = 1 - u;
            const x = 3 * p1x * u * inv * inv + 3 * p2x * u * u * inv + u * u * u;
            const dx = 3 * p1x * inv * inv - 6 * p1x * u * inv + 3 * p2x * u * (2 - 3 * u) + 3 * u * u;
            if (Math.abs(dx) < 1e-6) break;
            u = Math.max(0, Math.min(1, u - (x - t) / dx));
            if (Math.abs(x - t) < 1e-5) break;
        }

        const inv = 1 - u;
        return 3 * p1y * u * inv * inv + 3 * p2y * u * u * inv + u * u * u;
    };
}

/** Matches Auto Paste toggle's cubic-bezier(0.34, 1.56, 0.64, 1) spring curve. */
export const autoPasteElastic = cubicBezier(0.34, 1.56, 0.64, 1);

function readBoxMetrics(node) {
    const style = getComputedStyle(node);
    return {
        opacity: +style.opacity || 1,
        height: parseFloat(style.height) || 0,
        paddingTop: parseFloat(style.paddingTop) || 0,
        paddingBottom: parseFloat(style.paddingBottom) || 0,
        marginTop: parseFloat(style.marginTop) || 0,
        marginBottom: parseFloat(style.marginBottom) || 0,
        borderTopWidth: parseFloat(style.borderTopWidth) || 0,
        borderBottomWidth: parseFloat(style.borderBottomWidth) || 0,
    };
}

function formatSlideCss(metrics, heightPx, boxRatio, opacityValue, transformValue) {
    return (
        `overflow: hidden;` +
        `transform-origin: top center;` +
        `opacity: ${opacityValue};` +
        `height: ${heightPx}px;` +
        `padding-top: ${boxRatio * metrics.paddingTop}px;` +
        `padding-bottom: ${boxRatio * metrics.paddingBottom}px;` +
        `margin-top: ${boxRatio * metrics.marginTop}px;` +
        `margin-bottom: ${boxRatio * metrics.marginBottom}px;` +
        `border-top-width: ${boxRatio * metrics.borderTopWidth}px;` +
        `border-bottom-width: ${boxRatio * metrics.borderBottomWidth}px;` +
        `transform: ${transformValue};`
    );
}

/**
 * Elastic spring expansion matching the Auto Paste toggle feel.
 */
export function elasticSlide(node, { delay = 0, duration = 420, maxOvershoot = 14 } = {}) {
    const metrics = readBoxMetrics(node);
    return {
        delay,
        duration,
        easing: autoPasteElastic,
        css: (t) => {
            const safeT = Math.max(0, t);
            const clamped = Math.min(safeT, 1);
            const overshoot = Math.max(0, safeT - 1);

            const animatedHeight =
                safeT <= 1
                    ? safeT * metrics.height
                    : metrics.height + Math.min(overshoot * metrics.height, maxOvershoot);
            const translateY =
                safeT <= 1 ? (1 - safeT) * -8 : Math.min(overshoot * 28, 3.2);
            const scaleY =
                safeT <= 1 ? 0.94 + 0.06 * safeT : 1 + Math.min(overshoot * 0.24, 0.024);
            const animatedOpacity = Math.min(1, safeT * 1.35) * metrics.opacity;

            return formatSlideCss(
                metrics,
                animatedHeight,
                clamped,
                animatedOpacity,
                `translateY(${translateY.toFixed(2)}px) scaleY(${scaleY.toFixed(4)})`
            );
        },
    };
}

/**
 * Monotonic smooth collapse paired with elasticSlide so closing never bounces open first.
 */
export function elasticCollapse(node, { delay = 0, duration = 230 } = {}) {
    const metrics = readBoxMetrics(node);
    return {
        delay,
        duration,
        easing: cubicOut,
        css: (t) => {
            const safeT = Math.max(0, Math.min(1, t));
            const animatedOpacity = Math.min(1, safeT * 1.25) * metrics.opacity;
            const translateY = (1 - safeT) * -6;

            return formatSlideCss(
                metrics,
                safeT * metrics.height,
                safeT,
                animatedOpacity,
                `translateY(${translateY.toFixed(2)}px)`
            );
        },
    };
}

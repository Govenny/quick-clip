<script>
    import { onDestroy, tick } from 'svelte';

    export let scrollEl = null;
    export let visible = true;

    const WHEEL_HEIGHT = 34;
    const WHEEL_HALF = WHEEL_HEIGHT / 2;
    const PITCH = 4;
    const STIFFNESS = 280;
    const DAMPING = 21;
    const ROW_SELECTOR = '.folder-btn, .item-line, .search-result-item';

    let trackEl = null;
    let boundEl = null;
    let rafId = null;
    let lastFrameTime = 0;

    let currentY = WHEEL_HALF + 8;
    let targetY = WHEEL_HALF + 8;
    let velocity = 0;
    let knurlOffset = 0;

    let isActive = false;
    let pointerInside = false;
    let hasPositioned = false;
    let lastClientX = -1;
    let lastClientY = -1;
    let lastScrollTop = 0;

    $: knurlShift = ((knurlOffset % PITCH) + PITCH) % PITCH - PITCH;

    function clampY(y) {
        const trackHeight = trackEl ? trackEl.clientHeight : 0;
        if (trackHeight <= WHEEL_HEIGHT) {
            return WHEEL_HALF;
        }
        return Math.max(WHEEL_HALF, Math.min(trackHeight - WHEEL_HALF, y));
    }

    function alignToRow(row) {
        if (!row || !trackEl) return false;
        const trackRect = trackEl.getBoundingClientRect();
        if (trackRect.height <= 0) return false;
        const rowRect = row.getBoundingClientRect();
        const centerY = rowRect.top + rowRect.height / 2 - trackRect.top;
        targetY = clampY(centerY);
        hasPositioned = true;
        startSpring();
        return true;
    }

    function startSpring() {
        if (rafId !== null) return;
        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(step);
    }

    function stopSpring() {
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
    }

    function step(now) {
        const dt = Math.min(Math.max((now - lastFrameTime) / 1000, 0.001), 0.032);
        lastFrameTime = now;

        const prevY = currentY;
        const force = (targetY - currentY) * STIFFNESS;
        velocity = (velocity + force * dt) * Math.exp(-DAMPING * dt);
        currentY += velocity * dt;
        knurlOffset += (currentY - prevY) * 1.45;

        if (Math.abs(targetY - currentY) < 0.08 && Math.abs(velocity) < 0.08) {
            currentY = targetY;
            velocity = 0;
            rafId = null;
            return;
        }

        rafId = requestAnimationFrame(step);
    }

    async function initRestingPosition() {
        if (!visible || !scrollEl || hasPositioned) return;
        await tick();
        if (!visible || !scrollEl || !trackEl || hasPositioned) return;

        const trackRect = trackEl.getBoundingClientRect();
        if (trackRect.height <= 0) return;

        const firstRow = scrollEl.querySelector(ROW_SELECTOR);
        const initialY = firstRow
            ? clampY(firstRow.getBoundingClientRect().top + firstRow.getBoundingClientRect().height / 2 - trackRect.top)
            : clampY(WHEEL_HALF + 8);

        currentY = initialY;
        targetY = initialY;
        velocity = 0;
        hasPositioned = true;
    }

    function handleMouseMove(e) {
        if (!visible || !scrollEl || !trackEl) return;
        pointerInside = true;
        lastClientX = e.clientX;
        lastClientY = e.clientY;

        const row = e.target && typeof e.target.closest === 'function'
            ? e.target.closest(ROW_SELECTOR)
            : null;

        if (row && scrollEl.contains(row)) {
            alignToRow(row);
            isActive = true;
        } else {
            isActive = false;
        }
    }

    function handleMouseLeave() {
        pointerInside = false;
        isActive = false;
    }

    function handleScroll() {
        if (!visible || !scrollEl) return;
        const currentScrollTop = scrollEl.scrollTop;
        const scrollDelta = currentScrollTop - lastScrollTop;
        lastScrollTop = currentScrollTop;
        knurlOffset += scrollDelta * 0.55;

        if (pointerInside && lastClientX >= 0 && lastClientY >= 0) {
            const el = document.elementFromPoint(lastClientX, lastClientY);
            const row = el && typeof el.closest === 'function' ? el.closest(ROW_SELECTOR) : null;
            if (row && scrollEl.contains(row)) {
                alignToRow(row);
                isActive = true;
                return;
            }
        }

        if (trackEl) {
            const maxScroll = scrollEl.scrollHeight - scrollEl.clientHeight;
            if (maxScroll > 0) {
                const ratio = Math.max(0, Math.min(1, currentScrollTop / maxScroll));
                const minY = WHEEL_HALF;
                const maxY = Math.max(WHEEL_HALF, trackEl.clientHeight - WHEEL_HALF);
                targetY = minY + ratio * (maxY - minY);
                hasPositioned = true;
                startSpring();
            }
        }
    }

    function detach() {
        if (boundEl) {
            boundEl.removeEventListener('mousemove', handleMouseMove);
            boundEl.removeEventListener('mouseleave', handleMouseLeave);
            boundEl.removeEventListener('scroll', handleScroll);
            boundEl = null;
        }
    }

    function attach(el) {
        detach();
        if (!el) return;
        boundEl = el;
        lastScrollTop = el.scrollTop || 0;
        el.addEventListener('mousemove', handleMouseMove, { passive: true });
        el.addEventListener('mouseleave', handleMouseLeave, { passive: true });
        el.addEventListener('scroll', handleScroll, { passive: true });
    }

    $: if (scrollEl !== boundEl) {
        attach(scrollEl);
    }

    $: if (visible && scrollEl && trackEl && !hasPositioned) {
        initRestingPosition();
    }

    $: if (!visible) {
        stopSpring();
        hasPositioned = false;
        isActive = false;
    }

    onDestroy(() => {
        detach();
        stopSpring();
    });
</script>

{#if visible}
    <div class="dial-track" class:active={isActive} bind:this={trackEl} aria-hidden="true">
        <div class="dial-groove"></div>
        <div
            class="dial-carriage"
            style="transform: translate3d(0, {(currentY - WHEEL_HALF).toFixed(2)}px, 0);"
        >
            <div class="dial-wheel">
                <div
                    class="dial-knurl"
                    style="transform: translate3d(0, {knurlShift.toFixed(2)}px, 0);"
                ></div>
                <div class="dial-cylinder-shade"></div>
            </div>
            <span class="dial-pointer"></span>
        </div>
    </div>
{/if}

<style>
    .dial-track {
        position: absolute;
        left: 5px;
        top: 6px;
        bottom: 8px;
        width: 14px;
        pointer-events: none;
        user-select: none;
        z-index: 5;
    }

    .dial-groove {
        position: absolute;
        left: 4px;
        top: 2px;
        bottom: 2px;
        width: 2px;
        border-radius: 1px;
        background: rgba(18, 18, 18, 0.08);
        box-shadow: inset 1px 0 0 rgba(18, 18, 18, 0.08);
    }

    .dial-groove::before {
        content: "";
        position: absolute;
        left: 3px;
        top: 4px;
        bottom: 4px;
        width: 3px;
        background-image: repeating-linear-gradient(
            180deg,
            #d6d2c8 0 1px,
            transparent 1px 6px
        );
        opacity: 0.9;
    }

    .dial-carriage {
        position: absolute;
        left: 0;
        top: 0;
        width: 14px;
        height: 34px;
        display: flex;
        align-items: center;
        will-change: transform;
    }

    .dial-wheel {
        position: relative;
        width: 10px;
        height: 34px;
        border-radius: 3px;
        background: #161616;
        border: 1px solid #2e2e2b;
        box-sizing: border-box;
        overflow: hidden;
        box-shadow:
            0 2px 5px rgba(18, 18, 18, 0.24),
            inset 0 0 0 0.5px rgba(242, 242, 238, 0.12);
        transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }

    .dial-track.active .dial-wheel {
        border-color: #4a4a47;
        box-shadow:
            0 3px 7px rgba(18, 18, 18, 0.3),
            inset 0 0 0 0.5px rgba(242, 242, 238, 0.22);
    }

    .dial-knurl {
        position: absolute;
        left: 0;
        right: 0;
        top: 0;
        height: calc(100% + 8px);
        background-image: repeating-linear-gradient(
            180deg,
            rgba(242, 242, 238, 0.34) 0 1px,
            rgba(18, 18, 18, 0.88) 1px 4px
        );
        will-change: transform;
    }

    .dial-cylinder-shade {
        position: absolute;
        inset: 0;
        background: linear-gradient(
            180deg,
            rgba(0, 0, 0, 0.45) 0%,
            rgba(255, 255, 255, 0.14) 28%,
            rgba(255, 255, 255, 0.06) 50%,
            rgba(0, 0, 0, 0.5) 100%
        );
        pointer-events: none;
    }

    .dial-pointer {
        position: absolute;
        left: 11px;
        top: 50%;
        width: 0;
        height: 0;
        border-top: 3px solid transparent;
        border-bottom: 3px solid transparent;
        border-left: 3.5px solid #e5002d;
        transform: translate(0, -50%);
        opacity: 0.42;
        transition: opacity 0.2s ease, transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    .dial-track.active .dial-pointer {
        opacity: 1;
        transform: translate(1px, -50%);
    }
</style>

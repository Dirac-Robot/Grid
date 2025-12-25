<script>
    import {
        selectedCard,
        updateCardPosition,
        returnCardToDeck,
        rotateCard,
    } from "./stores.js";
    import { createEventDispatcher } from "svelte";
    import { showToast } from "./toastStore.js";

    export let card;
    export let x = 0;
    export let y = 0;

    const dispatch = createEventDispatcher();

    let isDragging = false;
    let startX, startY, startPosX, startPosY;
    let showTooltip = false;

    $: rotation = card.rotation || 0;

    function handleMouseDown(e) {
        if (e.target.classList.contains("return-btn")) return;
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        startPosX = x;
        startPosY = y;
        window.addEventListener("mousemove", handleMouseMove);
        window.addEventListener("mouseup", handleMouseUp);
    }

    function handleMouseMove(e) {
        if (!isDragging) return;
        x = startPosX + (e.clientX - startX);
        y = startPosY + (e.clientY - startY);
    }

    function handleMouseUp() {
        isDragging = false;
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
        updateCardPosition(card.id, x, y);
    }

    function handleClick() {
        selectedCard.set(card);
    }

    function handleContextMenu(e) {
        e.preventDefault();
        rotateCard(card.id);
    }

    function handleMouseEnter() {
        showTooltip = true;
    }

    function handleMouseLeave() {
        showTooltip = false;
    }

    function handleReturn(e) {
        e.stopPropagation();
        returnCardToDeck(card.id);
        showToast("카드를 덱으로 되돌렸습니다", "info");
    }
</script>

<div
    class="draggable-card"
    class:dragging={isDragging}
    style="left: {x}px; top: {y}px; transform: rotate({rotation}deg);"
    on:mousedown={handleMouseDown}
    on:click={handleClick}
    on:contextmenu={handleContextMenu}
    on:mouseenter={handleMouseEnter}
    on:mouseleave={handleMouseLeave}
    role="button"
    tabindex="0"
>
    <button class="return-btn" on:click={handleReturn} title="덱으로 되돌리기">
        ×
    </button>
    <img src={card.imageUrl} alt={card.card.name} />
    {#if showTooltip && !isDragging}
        <div class="tooltip">{card.card.name}</div>
    {/if}
</div>

<style>
    .draggable-card {
        position: absolute;
        width: 120px;
        cursor: grab;
        user-select: none;
        border-radius: 8px;
        overflow: visible;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        transition: box-shadow 0.1s ease;
    }

    .draggable-card:hover {
        box-shadow: 0 8px 24px rgba(100, 100, 255, 0.3);
    }

    .draggable-card:hover img {
        transform: scale(1.05);
    }

    .draggable-card.dragging {
        cursor: grabbing;
        box-shadow: 0 12px 32px rgba(100, 100, 255, 0.5);
        z-index: 1000;
    }

    .draggable-card.dragging img {
        transform: scale(1.1);
    }

    .return-btn {
        position: absolute;
        top: -8px;
        right: -8px;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: linear-gradient(135deg, #ff6b6b, #ee5a5a);
        border: 2px solid rgba(255, 255, 255, 0.3);
        color: white;
        font-size: 16px;
        font-weight: bold;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0;
        transition: all 0.2s;
        z-index: 10;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
    }

    .draggable-card:hover .return-btn {
        opacity: 1;
    }

    .return-btn:hover {
        transform: scale(1.15);
        background: linear-gradient(135deg, #ff5252, #e53935);
        box-shadow: 0 4px 12px rgba(255, 100, 100, 0.5);
    }

    img {
        width: 100%;
        height: auto;
        display: block;
        pointer-events: none;
        border-radius: 8px;
        transition: transform 0.1s ease;
    }

    .tooltip {
        position: absolute;
        top: 100%;
        left: 50%;
        transform: translateX(-50%);
        margin-top: 8px;
        padding: 6px 12px;
        background: rgba(20, 20, 40, 0.95);
        color: #e0e0ff;
        font-size: 12px;
        border-radius: 6px;
        white-space: nowrap;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
        border: 1px solid rgba(100, 100, 255, 0.3);
        pointer-events: none;
        animation: fadeIn 0.15s ease;
    }

    .tooltip::after {
        content: "";
        position: absolute;
        bottom: 100%;
        left: 50%;
        transform: translateX(-50%);
        border: 6px solid transparent;
        border-bottom-color: rgba(20, 20, 40, 0.95);
    }

    @keyframes fadeIn {
        from {
            opacity: 0;
            transform: translateX(-50%) translateY(-4px);
        }
        to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
    }
</style>

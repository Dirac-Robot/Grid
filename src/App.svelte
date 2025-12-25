<script>
  import DeckManager from "./lib/DeckManager.svelte";
  import DraggableCard from "./lib/DraggableCard.svelte";
  import Sidebar from "./lib/Sidebar.svelte";
  import Toast from "./lib/Toast.svelte";
  import html2canvas from "html2canvas";
  import {
    placedCards,
    selectedCard,
    backgroundImage,
    zoomLevel,
    zoomIn,
    zoomOut,
    resetZoom,
  } from "./lib/stores.js";
  import { showToast } from "./lib/toastStore.js";

  let canvasElement;

  async function captureCards() {
    if ($placedCards.length === 0) {
      showToast("캡쳐할 카드가 없습니다", "warning");
      return;
    }

    try {
      const canvas = await html2canvas(canvasElement, {
        scale: 2,
        useCORS: true,
      });

      const link = document.createElement("a");
      const timestamp = new Date().toISOString().slice(0, 10);
      link.download = "tarot-reading-" + timestamp + ".png";
      link.href = canvas.toDataURL("image/png");
      link.click();

      showToast("캡쳐가 저장되었습니다", "success");
    } catch (err) {
      console.error("Capture failed:", err);
      showToast("캡쳐에 실패했습니다", "error");
    }
  }
</script>

<Toast />

<main>
  <DeckManager />

  <div class="canvas-wrapper" class:sidebar-open={$selectedCard}>
    <div class="zoom-controls">
      <button class="zoom-btn" on:click={zoomIn} title="확대">+</button>
      <button class="zoom-btn zoom-reset" on:click={resetZoom} title="리셋">
        {Math.round($zoomLevel * 100)}%
      </button>
      <button class="zoom-btn" on:click={zoomOut} title="축소">−</button>
      <div class="divider-v"></div>
      <button class="zoom-btn capture-btn" on:click={captureCards} title="캡쳐">
        📷
      </button>
    </div>

    <div
      class="canvas"
      bind:this={canvasElement}
      style:background-image={$backgroundImage
        ? `url(${$backgroundImage})`
        : null}
    >
      <div class="canvas-content" style:transform="scale({$zoomLevel})">
        {#each $placedCards as card (card.id)}
          <DraggableCard {card} x={card.x} y={card.y} />
        {/each}
      </div>

      {#if $placedCards.length === 0}
        <div class="empty-state">
          <div class="empty-icon">🔮</div>
          <p>덱을 업로드하고 카드를 뽑아보세요</p>
          <p class="hint">카드를 드래그하여 자유롭게 배치할 수 있습니다</p>
        </div>
      {/if}
    </div>
  </div>

  <Sidebar />
</main>

<style>
  :global(*) {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  :global(body) {
    font-family:
      "Segoe UI",
      system-ui,
      -apple-system,
      sans-serif;
    background: linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #16213e 100%);
    color: #e0e0ff;
    min-height: 100vh;
    overflow: hidden;
  }

  main {
    display: flex;
    flex-direction: row;
    height: 100vh;
  }

  .canvas-wrapper {
    flex: 1;
    position: relative;
    transition: margin-right 0.3s ease;
  }

  .canvas-wrapper.sidebar-open {
    margin-right: 320px;
  }

  .zoom-controls {
    position: absolute;
    top: 16px;
    left: 16px;
    z-index: 100;
    display: flex;
    gap: 4px;
    background: rgba(20, 20, 40, 0.9);
    backdrop-filter: blur(10px);
    border-radius: 10px;
    padding: 4px;
    border: 1px solid rgba(100, 100, 255, 0.2);
  }

  .zoom-btn {
    width: 36px;
    height: 36px;
    background: rgba(255, 255, 255, 0.05);
    border: none;
    border-radius: 6px;
    color: #e0e0ff;
    font-size: 1.2rem;
    cursor: pointer;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .zoom-btn:hover {
    background: rgba(100, 100, 255, 0.2);
  }

  .zoom-reset {
    width: auto;
    padding: 0 12px;
    font-size: 0.85rem;
    font-weight: 600;
  }

  .divider-v {
    width: 1px;
    height: 24px;
    background: rgba(100, 100, 255, 0.3);
    margin: 6px 4px;
  }

  .capture-btn {
    font-size: 1rem;
  }

  .canvas {
    width: 100%;
    height: 100%;
    position: relative;
    overflow: hidden;
    background-color: #12121f;
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
  }

  .canvas::before {
    content: "";
    position: absolute;
    inset: 0;
    background: radial-gradient(
        circle at 20% 80%,
        rgba(120, 0, 255, 0.1) 0%,
        transparent 50%
      ),
      radial-gradient(
        circle at 80% 20%,
        rgba(255, 0, 150, 0.08) 0%,
        transparent 50%
      ),
      radial-gradient(
        circle at 50% 50%,
        rgba(0, 100, 255, 0.05) 0%,
        transparent 70%
      );
    pointer-events: none;
  }

  .canvas-content {
    width: 100%;
    height: 100%;
    position: relative;
    transform-origin: center center;
    transition: transform 0.2s ease;
  }

  .empty-state {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    text-align: center;
    color: #606080;
    z-index: 10;
  }

  .empty-icon {
    font-size: 64px;
    margin-bottom: 20px;
    animation: float 3s ease-in-out infinite;
  }

  @keyframes float {
    0%,
    100% {
      transform: translateY(0);
    }
    50% {
      transform: translateY(-10px);
    }
  }

  .empty-state p {
    font-size: 1.1rem;
    margin-bottom: 8px;
  }

  .hint {
    font-size: 0.9rem !important;
    opacity: 0.6;
  }
</style>

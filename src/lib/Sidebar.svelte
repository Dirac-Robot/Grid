<script>
    import { selectedCard } from "./stores.js";

    function close() {
        selectedCard.set(null);
    }
</script>

{#if $selectedCard}
    <aside class="sidebar">
        <button class="close-btn" on:click={close}>×</button>
        <div class="card-preview">
            <img src={$selectedCard.imageUrl} alt={$selectedCard.card.name} />
        </div>
        <h2>{$selectedCard.card.name}</h2>
        <p class="description">
            {$selectedCard.card.description || "설명이 없습니다."}
        </p>
    </aside>
{/if}

<style>
    .sidebar {
        position: fixed;
        right: 0;
        top: 0;
        width: 320px;
        height: 100vh;
        background: linear-gradient(180deg, #1e1e2f 0%, #12121a 100%);
        border-left: 1px solid rgba(100, 100, 255, 0.2);
        padding: 24px;
        box-shadow: -8px 0 32px rgba(0, 0, 0, 0.5);
        z-index: 100;
        overflow-y: auto;
        animation: slideIn 0.3s ease;
    }

    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    .close-btn {
        position: absolute;
        top: 12px;
        right: 12px;
        width: 32px;
        height: 32px;
        border: none;
        background: rgba(255, 100, 100, 0.2);
        color: #ff6b6b;
        font-size: 20px;
        border-radius: 50%;
        cursor: pointer;
        transition: background 0.2s;
    }

    .close-btn:hover {
        background: rgba(255, 100, 100, 0.4);
    }

    .card-preview {
        margin-top: 20px;
        border-radius: 12px;
        overflow: hidden;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    }

    .card-preview img {
        width: 100%;
        height: auto;
        display: block;
    }

    h2 {
        margin: 20px 0 12px;
        color: #e0e0ff;
        font-size: 1.4rem;
        text-align: center;
    }

    .description {
        color: #a0a0c0;
        font-size: 0.95rem;
        line-height: 1.6;
        white-space: pre-wrap;
    }
</style>

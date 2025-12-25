<script>
    import { toasts, dismissToast, resolveConfirm } from "./toastStore.js";
    import { flip } from "svelte/animate";
    import { fly, fade } from "svelte/transition";
</script>

<div class="toast-container">
    {#each $toasts as toast (toast.id)}
        <div
            class="toast toast-{toast.type}"
            animate:flip={{ duration: 200 }}
            in:fly={{ x: 300, duration: 300 }}
            out:fade={{ duration: 200 }}
        >
            <div class="toast-icon">
                {#if toast.type === "success"}
                    ✓
                {:else if toast.type === "error"}
                    ✕
                {:else if toast.type === "warning"}
                    ⚠
                {:else if toast.type === "confirm"}
                    ?
                {:else}
                    ℹ
                {/if}
            </div>
            <div class="toast-content">
                <span class="toast-message">{toast.message}</span>
                {#if toast.type === "confirm"}
                    <div class="toast-actions">
                        <button
                            class="btn-yes"
                            on:click={() => resolveConfirm(toast.id, true)}
                        >
                            예
                        </button>
                        <button
                            class="btn-no"
                            on:click={() => resolveConfirm(toast.id, false)}
                        >
                            아니오
                        </button>
                    </div>
                {/if}
            </div>
            {#if toast.type !== "confirm"}
                <button
                    class="toast-close"
                    on:click={() => dismissToast(toast.id)}
                >
                    ×
                </button>
            {/if}
        </div>
    {/each}
</div>

<style>
    .toast-container {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 10000;
        display: flex;
        flex-direction: column;
        gap: 12px;
        max-width: 360px;
    }

    .toast {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 14px 16px;
        border-radius: 12px;
        background: rgba(30, 30, 50, 0.95);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(100, 100, 255, 0.2);
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
    }

    .toast-icon {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
        font-weight: bold;
        flex-shrink: 0;
    }

    .toast-info .toast-icon {
        background: linear-gradient(135deg, #667eea, #764ba2);
        color: white;
    }

    .toast-success .toast-icon {
        background: linear-gradient(135deg, #11998e, #38ef7d);
        color: white;
    }

    .toast-error .toast-icon {
        background: linear-gradient(135deg, #eb3349, #f45c43);
        color: white;
    }

    .toast-warning .toast-icon {
        background: linear-gradient(135deg, #f7971e, #ffd200);
        color: #1a1a2e;
    }

    .toast-confirm .toast-icon {
        background: linear-gradient(135deg, #667eea, #764ba2);
        color: white;
    }

    .toast-content {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    .toast-message {
        color: #e0e0ff;
        font-size: 0.95rem;
        line-height: 1.4;
    }

    .toast-actions {
        display: flex;
        gap: 8px;
    }

    .toast-actions button {
        padding: 6px 16px;
        border-radius: 6px;
        font-size: 0.85rem;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
        border: none;
    }

    .btn-yes {
        background: linear-gradient(135deg, #667eea, #764ba2);
        color: white;
    }

    .btn-yes:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
    }

    .btn-no {
        background: rgba(255, 255, 255, 0.1);
        color: #a0a0c0;
        border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .btn-no:hover {
        background: rgba(255, 100, 100, 0.1);
        border-color: rgba(255, 100, 100, 0.3);
        color: #ff6b6b;
    }

    .toast-close {
        background: transparent;
        border: none;
        color: #606080;
        font-size: 20px;
        cursor: pointer;
        padding: 0;
        line-height: 1;
        transition: color 0.2s;
    }

    .toast-close:hover {
        color: #ff6b6b;
    }
</style>

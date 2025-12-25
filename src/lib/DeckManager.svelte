<script>
    import {
        decks,
        currentDeckId,
        currentDeckCards,
        remainingCards,
        placedCards,
        backgroundImage,
        drawCard,
        clearBoard,
        shuffleDeck,
        getRemainingCount,
        setBackgroundImage,
        setBackgroundFromBlob,
        clearBackgroundImage,
        getPlacedPositions,
        drawBySpread,
    } from "./stores.js";
    import { parseZipFile } from "./deckManager.js";
    import {
        saveCards,
        getAllDecks,
        getCardsByDeck,
        deleteDeck,
        saveSpread,
        getAllSpreads,
        deleteSpread,
        saveBackground,
        getAllBackgrounds,
        deleteBackground,
        getBackground,
    } from "./storage.js";
    import { showToast, showConfirm } from "./toastStore.js";
    import { onMount } from "svelte";

    let fileInput;
    let bgFileInput;
    let isUploading = false;
    let spreads = [];
    let selectedSpreadId = null;
    let isDrawingSpread = false;
    let backgrounds = [];
    let selectedBgId = null;
    let pendingBgFile = null;

    onMount(async () => {
        const savedDecks = await getAllDecks();
        decks.set(savedDecks);
        if (savedDecks.length > 0) {
            await selectDeck(savedDecks[0].id);
        }
        spreads = await getAllSpreads();
        backgrounds = await getAllBackgrounds();
    });

    async function handleFileUpload(e) {
        const file = e.target.files?.[0];
        if (!file) return;

        isUploading = true;
        try {
            const { deckId, deckName, cards } = await parseZipFile(file);
            await saveCards(deckId, deckName, cards);
            const savedDecks = await getAllDecks();
            decks.set(savedDecks);
            await selectDeck(deckId);
            showToast(`"${deckName}" 덱이 업로드되었습니다`, "success");
        } catch (err) {
            console.error("Upload failed:", err);
            showToast("덱 업로드에 실패했습니다", "error");
        } finally {
            isUploading = false;
            fileInput.value = "";
        }
    }

    function handleBgUpload(e) {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            showToast("이미지 파일만 업로드 가능합니다", "error");
            return;
        }

        pendingBgFile = file;
        setBackgroundImage(file);
        showToast(
            "배경이 설정되었습니다. 저장하려면 '배경 저장' 버튼을 누르세요.",
            "info",
        );
        bgFileInput.value = "";
    }

    async function handleSaveBg() {
        if (!pendingBgFile) {
            showToast("저장할 배경이 없습니다", "warning");
            return;
        }

        const name = prompt("배경 이름을 입력하세요:");
        if (!name) return;

        await saveBackground(name, pendingBgFile);
        backgrounds = await getAllBackgrounds();
        pendingBgFile = null;
        showToast(`"${name}" 배경이 저장되었습니다`, "success");
    }

    async function handleBgSelect(e) {
        const bgId = e.target.value;
        selectedBgId = bgId;

        if (!bgId) {
            clearBackgroundImage();
            return;
        }

        const bg = await getBackground(bgId);
        if (bg?.imageBlob) {
            setBackgroundFromBlob(bg.imageBlob);
            showToast(`"${bg.name}" 배경이 적용되었습니다`, "info");
        }
    }

    async function handleDeleteBg() {
        if (!selectedBgId) return;
        const bg = backgrounds.find((b) => b.id === selectedBgId);

        const confirmed = await showConfirm(
            `"${bg?.name}" 배경을 삭제하시겠습니까?`,
        );
        if (!confirmed) return;

        await deleteBackground(selectedBgId);
        backgrounds = await getAllBackgrounds();
        selectedBgId = null;
        clearBackgroundImage();
        showToast("배경이 삭제되었습니다", "success");
    }

    function handleClearBg() {
        clearBackgroundImage();
        selectedBgId = null;
        pendingBgFile = null;
        showToast("배경이 제거되었습니다", "info");
    }

    async function selectDeck(deckId) {
        if (deckId === $currentDeckId) return;

        let hasPlacedCards = false;
        placedCards.subscribe((cards) => (hasPlacedCards = cards.length > 0))();

        if (hasPlacedCards) {
            const confirmed = await showConfirm(
                "배열이 사라집니다. 계속하시겠습니까?",
            );
            if (!confirmed) return;
            clearBoard();
        }

        currentDeckId.set(deckId);
        const cards = await getCardsByDeck(deckId);
        currentDeckCards.set(cards);
        shuffleDeck();

        const deck = $decks.find((d) => d.id === deckId);
        showToast(`"${deck?.name}" 덱 선택됨 (${cards.length}장)`, "info");
    }

    async function handleDeckChange(e) {
        const deckId = e.target.value;
        if (deckId) {
            await selectDeck(deckId);
        }
    }

    async function handleDeleteDeck() {
        if (!$currentDeckId) return;
        const currentDeck = $decks.find((d) => d.id === $currentDeckId);

        const confirmed = await showConfirm(
            `"${currentDeck?.name}" 덱을 삭제하시겠습니까?`,
        );
        if (!confirmed) return;

        await deleteDeck($currentDeckId);
        const savedDecks = await getAllDecks();
        decks.set(savedDecks);
        currentDeckId.set(null);
        currentDeckCards.set([]);
        remainingCards.set([]);
        clearBoard();

        showToast(`"${currentDeck?.name}" 덱이 삭제되었습니다`, "success");

        if (savedDecks.length > 0) {
            await selectDeck(savedDecks[0].id);
        }
    }

    function handleDrawCard() {
        if ($remainingCards.length === 0) {
            showToast(
                "모든 카드를 뽑았습니다! 보드를 정리하면 다시 셔플됩니다.",
                "warning",
            );
            return;
        }
        const card = drawCard();
        if (card) {
            const remaining = getRemainingCount();
            if (remaining === 0) {
                showToast("마지막 카드입니다!", "info");
            }
        }
    }

    function handleClearBoard() {
        clearBoard();
        showToast("보드가 정리되고 덱이 셔플되었습니다", "success");
    }

    async function handleSaveSpread() {
        const positions = getPlacedPositions();
        if (positions.length === 0) {
            showToast("저장할 카드 배열이 없습니다", "warning");
            return;
        }

        const name = prompt("배열법 이름을 입력하세요:");
        if (!name) return;

        await saveSpread(name, positions);
        spreads = await getAllSpreads();
        showToast(`"${name}" 배열법이 저장되었습니다`, "success");
    }

    async function handleDeleteSpread() {
        if (!selectedSpreadId) return;
        const spread = spreads.find((s) => s.id === selectedSpreadId);

        const confirmed = await showConfirm(
            `"${spread?.name}" 배열법을 삭제하시겠습니까?`,
        );
        if (!confirmed) return;

        await deleteSpread(selectedSpreadId);
        spreads = await getAllSpreads();
        selectedSpreadId = null;
        showToast("배열법이 삭제되었습니다", "success");
    }

    async function handleDrawBySpread() {
        if (!selectedSpreadId) {
            showToast("배열법을 선택해주세요", "warning");
            return;
        }

        const spread = spreads.find((s) => s.id === selectedSpreadId);
        if (!spread) return;

        if ($remainingCards.length < spread.positions.length) {
            showToast(
                `카드가 부족합니다. (필요: ${spread.positions.length}장, 남은: ${$remainingCards.length}장)`,
                "error",
            );
            return;
        }

        isDrawingSpread = true;
        const result = await drawBySpread(spread.positions);
        isDrawingSpread = false;

        if (result.success) {
            showToast(
                `"${spread.name}" 배열법으로 ${spread.positions.length}장을 뽑았습니다`,
                "success",
            );
        }
    }
</script>

<aside class="deck-sidebar">
    <div class="sidebar-header">
        <h2>🎴 덱 관리</h2>
    </div>

    <div class="sidebar-content">
        <section class="section">
            <label class="section-label">덱 선택</label>
            <div class="deck-select-wrapper">
                <select
                    class="deck-select"
                    value={$currentDeckId || ""}
                    on:change={handleDeckChange}
                    disabled={$decks.length === 0}
                >
                    {#if $decks.length === 0}
                        <option value="">덱이 없습니다</option>
                    {:else}
                        {#each $decks as deck (deck.id)}
                            <option value={deck.id}>{deck.name}</option>
                        {/each}
                    {/if}
                </select>
                {#if $currentDeckId}
                    <button
                        class="delete-deck-btn"
                        on:click={handleDeleteDeck}
                        title="덱 삭제"
                    >
                        🗑️
                    </button>
                {/if}
            </div>
            {#if $currentDeckCards.length > 0}
                <div class="card-stats">
                    <span class="remaining-count">
                        남은 카드: <strong>{$remainingCards.length}</strong> / {$currentDeckCards.length}장
                    </span>
                    <div class="progress-bar">
                        <div
                            class="progress-fill"
                            style="width: {($remainingCards.length /
                                $currentDeckCards.length) *
                                100}%"
                        ></div>
                    </div>
                </div>
            {/if}
        </section>

        <section class="section">
            <label class="section-label">덱 업로드</label>
            <input
                type="file"
                accept=".zip"
                bind:this={fileInput}
                on:change={handleFileUpload}
                hidden
            />
            <button
                class="upload-btn"
                on:click={() => fileInput.click()}
                disabled={isUploading}
            >
                {isUploading ? "업로드 중..." : "📁 ZIP 파일 선택"}
            </button>
        </section>

        <section class="section">
            <label class="section-label">배경 설정</label>
            <div class="spread-select-wrapper">
                <select
                    class="deck-select"
                    value={selectedBgId || ""}
                    on:change={handleBgSelect}
                >
                    <option value="">배경 없음</option>
                    {#each backgrounds as bg (bg.id)}
                        <option value={bg.id}>{bg.name}</option>
                    {/each}
                </select>
                {#if selectedBgId}
                    <button
                        class="delete-deck-btn"
                        on:click={handleDeleteBg}
                        title="배경 삭제"
                    >
                        🗑️
                    </button>
                {/if}
            </div>
            <input
                type="file"
                accept="image/*"
                bind:this={bgFileInput}
                on:change={handleBgUpload}
                hidden
            />
            <div class="bg-controls">
                <button class="upload-btn" on:click={() => bgFileInput.click()}>
                    🖼️ 새 배경 업로드
                </button>
                {#if pendingBgFile}
                    <button class="save-bg-btn" on:click={handleSaveBg}>
                        💾
                    </button>
                {/if}
                {#if $backgroundImage}
                    <button
                        class="clear-bg-btn"
                        on:click={handleClearBg}
                        title="배경 제거"
                    >
                        ✕
                    </button>
                {/if}
            </div>
        </section>

        <div class="divider"></div>

        <section class="section actions">
            <button
                class="draw-btn"
                on:click={handleDrawCard}
                disabled={$currentDeckCards.length === 0}
            >
                🎴 카드 1장 뽑기
            </button>
            <button
                class="clear-btn"
                on:click={handleClearBoard}
                disabled={$currentDeckCards.length === 0}
            >
                🧹 보드 정리 & 셔플
            </button>
        </section>

        <div class="divider"></div>

        <section class="section">
            <label class="section-label">배열법</label>
            <div class="spread-select-wrapper">
                <select
                    class="deck-select"
                    bind:value={selectedSpreadId}
                    disabled={spreads.length === 0}
                >
                    {#if spreads.length === 0}
                        <option value={null}>저장된 배열법 없음</option>
                    {:else}
                        <option value={null}>배열법 선택...</option>
                        {#each spreads as spread (spread.id)}
                            <option value={spread.id}>
                                {spread.name} ({spread.positions.length}장)
                            </option>
                        {/each}
                    {/if}
                </select>
                {#if selectedSpreadId}
                    <button
                        class="delete-deck-btn"
                        on:click={handleDeleteSpread}
                        title="배열법 삭제"
                    >
                        🗑️
                    </button>
                {/if}
            </div>
            <button
                class="spread-draw-btn"
                on:click={handleDrawBySpread}
                disabled={!selectedSpreadId ||
                    $currentDeckCards.length === 0 ||
                    isDrawingSpread}
            >
                {isDrawingSpread ? "뽑는 중..." : "✨ 배열법에 따라 뽑기"}
            </button>
            <button
                class="save-spread-btn"
                on:click={handleSaveSpread}
                disabled={$placedCards.length === 0}
            >
                💾 현재 배열 저장
            </button>
        </section>
    </div>
</aside>

<style>
    .deck-sidebar {
        width: 280px;
        height: 100vh;
        background: linear-gradient(180deg, #1a1a2e 0%, #0f0f1a 100%);
        border-right: 1px solid rgba(100, 100, 255, 0.15);
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
    }

    .sidebar-header {
        padding: 20px;
        border-bottom: 1px solid rgba(100, 100, 255, 0.15);
        background: rgba(100, 100, 255, 0.05);
    }

    .sidebar-header h2 {
        margin: 0;
        font-size: 1.2rem;
        font-weight: 600;
        color: #e0e0ff;
    }

    .sidebar-content {
        flex: 1;
        padding: 20px;
        display: flex;
        flex-direction: column;
        gap: 20px;
        overflow-y: auto;
    }

    .section {
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    .section-label {
        font-size: 0.8rem;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: #808090;
        font-weight: 600;
    }

    .deck-select-wrapper {
        display: flex;
        gap: 8px;
    }

    .deck-select {
        flex: 1;
        padding: 12px 14px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(100, 100, 255, 0.2);
        border-radius: 10px;
        color: #e0e0ff;
        font-size: 0.95rem;
        cursor: pointer;
        transition: all 0.2s;
        appearance: none;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23808090' d='M6 8L1 3h10z'/%3E%3C/svg%3E");
        background-repeat: no-repeat;
        background-position: right 12px center;
        padding-right: 36px;
    }

    .deck-select:hover:not(:disabled) {
        border-color: rgba(100, 100, 255, 0.4);
        background-color: rgba(255, 255, 255, 0.08);
    }

    .deck-select:focus {
        outline: none;
        border-color: rgba(100, 100, 255, 0.5);
        box-shadow: 0 0 0 3px rgba(100, 100, 255, 0.1);
    }

    .deck-select:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }

    .deck-select option {
        background: #1a1a2e;
        color: #e0e0ff;
        padding: 8px;
    }

    .delete-deck-btn {
        padding: 10px 12px;
        background: rgba(255, 100, 100, 0.1);
        border: 1px solid rgba(255, 100, 100, 0.2);
        border-radius: 10px;
        cursor: pointer;
        transition: all 0.2s;
    }

    .delete-deck-btn:hover {
        background: rgba(255, 100, 100, 0.2);
        border-color: rgba(255, 100, 100, 0.4);
    }

    .card-stats {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .remaining-count {
        font-size: 0.85rem;
        color: #a0a0c0;
    }

    .remaining-count strong {
        color: #667eea;
    }

    .progress-bar {
        height: 4px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 2px;
        overflow: hidden;
    }

    .progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #667eea, #764ba2);
        border-radius: 2px;
        transition: width 0.3s ease;
    }

    .upload-btn {
        padding: 12px 16px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px dashed rgba(100, 100, 255, 0.3);
        border-radius: 10px;
        color: #a0a0c0;
        font-size: 0.9rem;
        cursor: pointer;
        transition: all 0.2s;
    }

    .upload-btn:hover:not(:disabled) {
        background: rgba(100, 100, 255, 0.1);
        border-color: rgba(100, 100, 255, 0.5);
        color: #e0e0ff;
    }

    .upload-btn:disabled {
        opacity: 0.6;
        cursor: not-allowed;
    }

    .divider {
        height: 1px;
        background: linear-gradient(
            90deg,
            transparent,
            rgba(100, 100, 255, 0.2),
            transparent
        );
        margin: 10px 0;
    }

    .actions {
        gap: 12px;
    }

    .draw-btn {
        padding: 14px 20px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border: none;
        border-radius: 10px;
        color: white;
        font-weight: 600;
        font-size: 1rem;
        cursor: pointer;
        transition: all 0.2s;
    }

    .draw-btn:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
    }

    .draw-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        transform: none;
        box-shadow: none;
    }

    .clear-btn {
        padding: 12px 16px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        color: #808090;
        font-size: 0.9rem;
        cursor: pointer;
        transition: all 0.2s;
    }

    .clear-btn:hover:not(:disabled) {
        background: rgba(255, 100, 100, 0.1);
        border-color: rgba(255, 100, 100, 0.3);
        color: #ff6b6b;
    }

    .clear-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }

    .bg-controls {
        display: flex;
        gap: 8px;
    }

    .bg-controls .upload-btn {
        flex: 1;
    }

    .clear-bg-btn {
        padding: 10px 14px;
        background: rgba(255, 100, 100, 0.1);
        border: 1px solid rgba(255, 100, 100, 0.2);
        border-radius: 10px;
        color: #ff6b6b;
        cursor: pointer;
        transition: all 0.2s;
    }

    .clear-bg-btn:hover {
        background: rgba(255, 100, 100, 0.2);
        border-color: rgba(255, 100, 100, 0.4);
    }

    .save-bg-btn {
        padding: 10px 14px;
        background: linear-gradient(135deg, #667eea, #764ba2);
        border: none;
        border-radius: 10px;
        color: white;
        cursor: pointer;
        transition: all 0.2s;
    }

    .save-bg-btn:hover {
        transform: scale(1.05);
        box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
    }

    .spread-select-wrapper {
        display: flex;
        gap: 8px;
    }

    .spread-draw-btn {
        padding: 12px 16px;
        background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
        border: none;
        border-radius: 10px;
        color: white;
        font-weight: 600;
        font-size: 0.9rem;
        cursor: pointer;
        transition: all 0.2s;
    }

    .spread-draw-btn:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(56, 239, 125, 0.4);
    }

    .spread-draw-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        transform: none;
    }

    .save-spread-btn {
        padding: 10px 14px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px dashed rgba(100, 100, 255, 0.3);
        border-radius: 10px;
        color: #a0a0c0;
        font-size: 0.85rem;
        cursor: pointer;
        transition: all 0.2s;
    }

    .save-spread-btn:hover:not(:disabled) {
        background: rgba(100, 100, 255, 0.1);
        border-color: rgba(100, 100, 255, 0.5);
        color: #e0e0ff;
    }

    .save-spread-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }
</style>

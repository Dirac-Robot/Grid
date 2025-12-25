import { writable, derived, get } from 'svelte/store'

export const decks = writable([])
export const currentDeckId = writable(null)
export const currentDeckCards = writable([])
export const remainingCards = writable([])
export const placedCards = writable([])
export const selectedCard = writable(null)
export const backgroundImage = writable(null)
export const zoomLevel = writable(1)

export const currentDeck = derived(
    [decks, currentDeckId],
    ([$decks, $currentDeckId]) => $decks.find(d => d.id === $currentDeckId) || null
)

let cardIdCounter = 0

export function shuffleDeck() {
    const allCards = get(currentDeckCards)
    const shuffled = [...allCards].sort(() => Math.random() - 0.5)
    remainingCards.set(shuffled)
}

export function drawCard() {
    const remaining = get(remainingCards)
    if (remaining.length === 0) return null

    const randomIndex = Math.floor(Math.random() * remaining.length)
    const card = remaining[randomIndex]

    remainingCards.update(cards => cards.filter((_, i) => i !== randomIndex))

    const canvas = document.querySelector('.canvas-content')
    const rect = canvas?.getBoundingClientRect()
    const centerX = rect ? rect.width / 2 - 75 : 300
    const centerY = rect ? rect.height / 2 - 100 : 200

    const placed = {
        id: ++cardIdCounter,
        card,
        x: centerX + (Math.random() - 0.5) * 100,
        y: centerY + (Math.random() - 0.5) * 100,
        rotation: 0,
        imageUrl: URL.createObjectURL(card.imageBlob)
    }
    placedCards.update(cards => [...cards, placed])
    return placed
}

export function getRemainingCount() {
    return get(remainingCards).length
}

export function updateCardPosition(cardId, x, y) {
    placedCards.update(cards =>
        cards.map(c => c.id === cardId ? { ...c, x, y } : c)
    )
}

export function rotateCard(cardId) {
    placedCards.update(cards =>
        cards.map(c => c.id === cardId ? { ...c, rotation: (c.rotation || 0) + 45 } : c)
    )
}

export function removeCard(cardId) {
    placedCards.update(cards => {
        const card = cards.find(c => c.id === cardId)
        if (card?.imageUrl) URL.revokeObjectURL(card.imageUrl)
        return cards.filter(c => c.id !== cardId)
    })
}

export function returnCardToDeck(cardId) {
    let returnedCard = null
    placedCards.update(cards => {
        const card = cards.find(c => c.id === cardId)
        if (card) {
            returnedCard = card.card
            if (card.imageUrl) URL.revokeObjectURL(card.imageUrl)
        }
        return cards.filter(c => c.id !== cardId)
    })
    if (returnedCard) {
        remainingCards.update(cards => [...cards, returnedCard])
    }
    selectedCard.update(s => s?.id === cardId ? null : s)
}

export function clearBoard() {
    placedCards.update(cards => {
        cards.forEach(c => {
            if (c.imageUrl) URL.revokeObjectURL(c.imageUrl)
        })
        return []
    })
    selectedCard.set(null)
    shuffleDeck()
}

export function getPlacedPositions() {
    const cards = get(placedCards)
    return cards.map((c, index) => ({
        order: index,
        x: c.x,
        y: c.y,
        rotation: c.rotation || 0
    }))
}

export async function drawBySpread(positions) {
    const remaining = get(remainingCards)
    if (remaining.length < positions.length) {
        return { success: false, needed: positions.length, available: remaining.length }
    }

    clearBoard()

    for (const pos of positions.sort((a, b) => a.order - b.order)) {
        const currentRemaining = get(remainingCards)
        if (currentRemaining.length === 0) break

        const randomIndex = Math.floor(Math.random() * currentRemaining.length)
        const card = currentRemaining[randomIndex]

        remainingCards.update(cards => cards.filter((_, i) => i !== randomIndex))

        const placed = {
            id: ++cardIdCounter,
            card,
            x: pos.x,
            y: pos.y,
            rotation: pos.rotation || 0,
            imageUrl: URL.createObjectURL(card.imageBlob)
        }
        placedCards.update(cards => [...cards, placed])

        await new Promise(r => setTimeout(r, 300))
    }

    return { success: true }
}

export function setBackgroundImage(file) {
    const current = get(backgroundImage)
    if (current) URL.revokeObjectURL(current)

    if (file) {
        const url = URL.createObjectURL(file)
        backgroundImage.set(url)
    } else {
        backgroundImage.set(null)
    }
}

export function setBackgroundFromBlob(blob) {
    const current = get(backgroundImage)
    if (current) URL.revokeObjectURL(current)

    if (blob) {
        const url = URL.createObjectURL(blob)
        backgroundImage.set(url)
    } else {
        backgroundImage.set(null)
    }
}

export function clearBackgroundImage() {
    const current = get(backgroundImage)
    if (current) URL.revokeObjectURL(current)
    backgroundImage.set(null)
}

export function zoomIn() {
    zoomLevel.update(z => Math.min(z + 0.25, 3))
}

export function zoomOut() {
    zoomLevel.update(z => Math.max(z - 0.25, 0.5))
}

export function resetZoom() {
    zoomLevel.set(1)
}

import { openDB } from 'idb'

const DB_NAME = 'divination-cards'
const DB_VERSION = 3

async function getDB() {
    return openDB(DB_NAME, DB_VERSION, {
        upgrade(db, oldVersion) {
            if (!db.objectStoreNames.contains('decks')) {
                db.createObjectStore('decks', { keyPath: 'id' })
            }
            if (!db.objectStoreNames.contains('cards')) {
                const cardStore = db.createObjectStore('cards', { keyPath: 'id' })
                cardStore.createIndex('deckId', 'deckId')
            }
            if (!db.objectStoreNames.contains('spreads')) {
                db.createObjectStore('spreads', { keyPath: 'id' })
            }
            if (!db.objectStoreNames.contains('backgrounds')) {
                db.createObjectStore('backgrounds', { keyPath: 'id' })
            }
        }
    })
}

export async function saveCards(deckId, deckName, cards) {
    const db = await getDB()
    const tx = db.transaction(['decks', 'cards'], 'readwrite')
    const deckStore = tx.objectStore('decks')
    const cardStore = tx.objectStore('cards')
    await deckStore.put({
        id: deckId,
        name: deckName,
        createdAt: Date.now()
    })
    for (const card of cards) {
        await cardStore.put({
            id: `${deckId}:${card.name}`,
            deckId,
            name: card.name,
            description: card.description || '',
            imageBlob: card.imageBlob
        })
    }
    await tx.done
}

export async function getAllDecks() {
    const db = await getDB()
    return db.getAll('decks')
}

export async function getCardsByDeck(deckId) {
    const db = await getDB()
    const tx = db.transaction('cards', 'readonly')
    const index = tx.store.index('deckId')
    return index.getAll(deckId)
}

export async function deleteDeck(deckId) {
    const db = await getDB()
    const tx = db.transaction(['decks', 'cards'], 'readwrite')
    await tx.objectStore('decks').delete(deckId)
    const cardStore = tx.objectStore('cards')
    const index = cardStore.index('deckId')
    const cards = await index.getAllKeys(deckId)
    for (const key of cards) {
        await cardStore.delete(key)
    }
    await tx.done
}

export async function saveSpread(name, positions) {
    const db = await getDB()
    const id = `spread-${Date.now()}`
    await db.put('spreads', {
        id,
        name,
        positions,
        createdAt: Date.now()
    })
    return id
}

export async function getAllSpreads() {
    const db = await getDB()
    return db.getAll('spreads')
}

export async function getSpread(spreadId) {
    const db = await getDB()
    return db.get('spreads', spreadId)
}

export async function deleteSpread(spreadId) {
    const db = await getDB()
    await db.delete('spreads', spreadId)
}

export async function saveBackground(name, imageBlob) {
    const db = await getDB()
    const id = `bg-${Date.now()}`
    await db.put('backgrounds', {
        id,
        name,
        imageBlob,
        createdAt: Date.now()
    })
    return id
}

export async function getAllBackgrounds() {
    const db = await getDB()
    return db.getAll('backgrounds')
}

export async function getBackground(bgId) {
    const db = await getDB()
    return db.get('backgrounds', bgId)
}

export async function deleteBackground(bgId) {
    const db = await getDB()
    await db.delete('backgrounds', bgId)
}

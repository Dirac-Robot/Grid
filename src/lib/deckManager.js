import JSZip from 'jszip'
import YAML from 'yaml'

export async function parseZipFile(file) {
    const zip = await JSZip.loadAsync(file)
    const deckId = `deck-${Date.now()}`
    const deckName = file.name.replace(/\.zip$/i, '')
    let metadata = null
    const metaFile = zip.file(/metadata\.(ya?ml|json)$/i)[0]
    if (metaFile) {
        const content = await metaFile.async('string')
        if (metaFile.name.endsWith('.json')) {
            metadata = JSON.parse(content)
        } else {
            metadata = YAML.parse(content)
        }
    }
    const imageFiles = zip.file(/\.(png|jpe?g|gif|webp|svg)$/i)
        .filter(f => {
            const name = f.name.split('/').pop()
            return !name.startsWith('._') && !f.name.includes('__MACOSX')
        })
    const cards = []
    for (const imgFile of imageFiles) {
        const fileName = imgFile.name.split('/').pop()
        const baseName = fileName.replace(/\.[^.]+$/, '')
        const blob = await imgFile.async('blob')
        let cardMeta = null
        if (metadata && Array.isArray(metadata)) {
            cardMeta = metadata.find(m => {
                if (m.file === imgFile.name || m.file === fileName) return true
                if (m.name === baseName) return true
                const metaFileName = m.file?.split('/').pop()?.replace(/\.[^.]+$/, '')
                return metaFileName === baseName
            })
        }
        cards.push({
            name: cardMeta?.name || baseName,
            description: cardMeta?.description || '',
            imageBlob: blob
        })
    }
    return { deckId, deckName, cards }
}

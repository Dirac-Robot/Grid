import { writable } from 'svelte/store'

export const toasts = writable([])

let toastId = 0

export function showToast(message, type = 'info', duration = 3000) {
    const id = ++toastId
    const toast = { id, message, type, duration }

    toasts.update(t => [...t, toast])

    if (duration > 0) {
        setTimeout(() => {
            dismissToast(id)
        }, duration)
    }

    return id
}

export function dismissToast(id) {
    toasts.update(t => t.filter(toast => toast.id !== id))
}

export function showConfirm(message) {
    return new Promise((resolve) => {
        const id = ++toastId
        const toast = {
            id,
            message,
            type: 'confirm',
            duration: 0,
            resolve
        }
        toasts.update(t => [...t, toast])
    })
}

export function resolveConfirm(id, result) {
    toasts.update(t => {
        const toast = t.find(toast => toast.id === id)
        if (toast?.resolve) {
            toast.resolve(result)
        }
        return t.filter(toast => toast.id !== id)
    })
}

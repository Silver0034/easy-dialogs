const STORAGE_PREFIX = 'easy-dialog-seen-'

function getDialogRoot() {
	return document.getElementById('easy-dialogs-root')
}

function getSessionStorage() {
	try {
		const storage = window.sessionStorage
		const probeKey = `${STORAGE_PREFIX}probe`

		storage.setItem(probeKey, '1')
		storage.removeItem(probeKey)

		return storage
	} catch (error) {
		return null
	}
}

function getTargetContainer() {
	return (
		document.querySelector('#content') ||
		document.querySelector('main') ||
		document.querySelector('.wp-site-blocks') ||
		document.body
	)
}

function hasSeenDialog(storage, dialogId) {
	if (!storage || !dialogId) {
		return false
	}

	return storage.getItem(`${STORAGE_PREFIX}${dialogId}`) === '1'
}

function markDialogSeen(storage, dialogId) {
	if (!storage || !dialogId) {
		return
	}

	storage.setItem(`${STORAGE_PREFIX}${dialogId}`, '1')
}

function bindCloseButton(dialog) {
	const closeButton = dialog.querySelector('[data-easy-dialog-close]')

	if (closeButton) {
		closeButton.addEventListener('click', () => {
			dialog.close('close-button')
		})
	}
}

function bindBackdropClose(dialog) {
	dialog.addEventListener('click', (event) => {
		const dialogBounds = dialog.getBoundingClientRect()
		const isInsideDialog =
			event.clientX >= dialogBounds.left &&
			event.clientX <= dialogBounds.right &&
			event.clientY >= dialogBounds.top &&
			event.clientY <= dialogBounds.bottom

		if (!isInsideDialog) {
			dialog.close('backdrop')
		}
	})
}

function openDialog(dialog, storage) {
	if (dialog.open) {
		return
	}

	const dialogId = dialog.dataset.easyDialogId
	const showOnce = dialog.dataset.easyDialogShowOnce === '1'

	if (showOnce) {
		markDialogSeen(storage, dialogId)
	}

	try {
		if (typeof dialog.showModal === 'function') {
			dialog.showModal()
			return
		}
	} catch (error) {
		// Fall back to the open attribute if showModal cannot run.
	}

	dialog.setAttribute('open', 'open')
}

function initializeDialog(dialog, targetContainer, storage) {
	const dialogId = dialog.dataset.easyDialogId || ''
	const delaySeconds = Math.max(
		0,
		Number(dialog.dataset.easyDialogDelay || 0)
	)
	const showOnce = dialog.dataset.easyDialogShowOnce === '1'

	targetContainer.appendChild(dialog)
	bindCloseButton(dialog)
	bindBackdropClose(dialog)

	if (showOnce && hasSeenDialog(storage, dialogId)) {
		dialog.remove()
		return
	}

	if (delaySeconds > 0) {
		window.setTimeout(
			() => openDialog(dialog, storage),
			delaySeconds * 1000
		)
		return
	}

	openDialog(dialog, storage)
}

function initializeDialogs() {
	const root = getDialogRoot()

	if (!root) {
		return
	}

	const targetContainer = getTargetContainer()
	const storage = getSessionStorage()
	const dialogs = root.querySelectorAll('[data-easy-dialog]')

	dialogs.forEach((dialog) =>
		initializeDialog(dialog, targetContainer, storage)
	)
	root.remove()
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', initializeDialogs, {
		once: true
	})
} else {
	initializeDialogs()
}

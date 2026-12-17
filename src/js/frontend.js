const STORAGE_PREFIX = 'easy-dialog-seen-'
const SYNC_REQUEST_KEY = 'easy-dialog-sync-request'
const SYNC_RESPONSE_KEY = 'easy-dialog-sync-response'
const SYNC_WAIT_MS = 150
const TAB_ID = `${Date.now()}-${Math.random().toString(16).slice(2)}`
const COOKIE_BANNER_ID = 'CybotCookiebotDialog'
const COOKIE_BANNER_WAIT_MS = 2500
const MIN_DIALOG_SPACE_PX = 200
const dialogOpeners = new WeakMap()
const dialogsSwitchingMode = new WeakSet()
const inertElements = new Set()

// Kept in page memory only, until the visitor consents.
const unsavedCounts = new Map()
let heldEvents = []
let isConsentApplied = false
let isSyncResponderReady = false

function getDialogRoot() {
	return document.getElementById('easy-dialogs-root')
}

function isCookiebotOnPage() {
	return Boolean(
		window.Cookiebot ||
		document.querySelector('script[src*="consent.cookiebot.com"]')
	)
}

// Sites without Cookiebot have no consent to check.
function hasConsent(category) {
	return (
		!isCookiebotOnPage() || Boolean(window.Cookiebot?.consent?.[category])
	)
}

// Nothing may be stored on the visitor's device without this consent.
function getConsentedStorage() {
	return hasConsent('preferences') ? getSessionStorage() : null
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

function getDialogShowCount(storage, dialogId) {
	if (!dialogId) {
		return 0
	}

	const count = storage?.getItem(`${STORAGE_PREFIX}${dialogId}`)
	const unsavedCount = unsavedCounts.get(dialogId) || 0

	return (count ? parseInt(count, 10) : 0) + unsavedCount
}

function incrementDialogShowCount(storage, dialogId) {
	if (!dialogId) {
		return
	}

	if (!storage) {
		unsavedCounts.set(dialogId, (unsavedCounts.get(dialogId) || 0) + 1)
		return
	}

	const currentCount = getDialogShowCount(storage, dialogId)
	storage.setItem(`${STORAGE_PREFIX}${dialogId}`, String(currentCount + 1))
}

// Stored under the same prefix as the show counts so it syncs across tabs too.
function isDialogDone(storage, dialogId) {
	return getDialogShowCount(storage, `${dialogId}-done`) >= 1
}

function markDialogDone(storage, dialogId) {
	if (!isDialogDone(storage, dialogId)) {
		incrementDialogShowCount(storage, `${dialogId}-done`)
	}
}

function saveUnsavedCounts(storage) {
	if (!storage) {
		return
	}

	unsavedCounts.forEach((count, dialogId) => {
		// Includes the unsaved count
		const total = getDialogShowCount(storage, dialogId)
		storage.setItem(`${STORAGE_PREFIX}${dialogId}`, String(total))
	})
	unsavedCounts.clear()
}

function deleteSavedCounts() {
	try {
		Object.keys(window.sessionStorage)
			.filter((key) => key.startsWith(STORAGE_PREFIX))
			.forEach((key) => window.sessionStorage.removeItem(key))
	} catch (error) {
		// Storage is blocked, so nothing was saved.
	}
}

// Stands in for the saved "done" flag when nothing can be stored: only the first
// page of a visit counts. A blank referrer is treated as a new visit.
function isContinuingVisit() {
	const [navigation] = performance.getEntriesByType('navigation')

	if (['reload', 'back_forward'].includes(navigation?.type)) {
		return true
	}

	try {
		return new URL(document.referrer).origin === window.location.origin
	} catch (error) {
		return false
	}
}

function getAllDialogShowCounts(storage) {
	if (!storage) {
		return {}
	}

	const counts = {}

	for (let index = 0; index < storage.length; index += 1) {
		const key = storage.key(index)

		if (!key || !key.startsWith(STORAGE_PREFIX)) {
			continue
		}

		const dialogId = key.slice(STORAGE_PREFIX.length)
		const value = parseInt(storage.getItem(key) || '0', 10)

		if (!dialogId || Number.isNaN(value)) {
			continue
		}

		counts[dialogId] = value
	}

	return counts
}

function applyDialogShowCounts(storage, nextCounts) {
	if (!storage || !nextCounts || typeof nextCounts !== 'object') {
		return
	}

	Object.entries(nextCounts).forEach(([dialogId, rawCount]) => {
		const incomingCount = Number(rawCount)

		if (!dialogId || Number.isNaN(incomingCount) || incomingCount < 0) {
			return
		}

		const currentCount = getDialogShowCount(storage, dialogId)
		if (incomingCount > currentCount) {
			storage.setItem(
				`${STORAGE_PREFIX}${dialogId}`,
				String(incomingCount)
			)
		}
	})
}

function getLocalStorage() {
	try {
		const storage = window.localStorage
		const probeKey = `${STORAGE_PREFIX}local-probe`

		storage.setItem(probeKey, '1')
		storage.removeItem(probeKey)

		return storage
	} catch (error) {
		return null
	}
}

function parseSyncPayload(value) {
	if (!value) {
		return null
	}

	try {
		return JSON.parse(value)
	} catch (error) {
		return null
	}
}

function setupSyncSessionResponder(storage) {
	const localStorage = storage ? getLocalStorage() : null

	if (!storage || !localStorage || isSyncResponderReady) {
		return
	}

	isSyncResponderReady = true
	window.addEventListener('storage', (event) => {
		// Consent may have been withdrawn since this was set up
		if (!hasConsent('preferences')) {
			return
		}

		if (event.key !== SYNC_REQUEST_KEY || !event.newValue) {
			return
		}

		const payload = parseSyncPayload(event.newValue)
		if (!payload || payload.tabId === TAB_ID || !payload.requestId) {
			return
		}

		const response = JSON.stringify({
			type: 'sync-response',
			requestId: payload.requestId,
			tabId: TAB_ID,
			counts: getAllDialogShowCounts(storage),
			timestamp: Date.now()
		})

		localStorage.setItem(SYNC_RESPONSE_KEY, response)
		localStorage.removeItem(SYNC_RESPONSE_KEY)
	})
}

function syncSessionsAcrossTabs(storage) {
	const localStorage = storage ? getLocalStorage() : null

	if (!storage || !localStorage) {
		return Promise.resolve()
	}

	return new Promise((resolve) => {
		const requestId = `${Date.now()}-${Math.random().toString(16).slice(2)}`
		let didFinish = false

		const complete = () => {
			if (didFinish) {
				return
			}

			didFinish = true
			window.removeEventListener('storage', onStorage)
			resolve()
		}

		const onStorage = (event) => {
			if (event.key !== SYNC_RESPONSE_KEY || !event.newValue) {
				return
			}

			const payload = parseSyncPayload(event.newValue)
			if (
				!payload ||
				payload.requestId !== requestId ||
				payload.tabId === TAB_ID
			) {
				return
			}

			applyDialogShowCounts(storage, payload.counts)
		}

		window.addEventListener('storage', onStorage)

		const request = JSON.stringify({
			type: 'sync-request',
			requestId,
			tabId: TAB_ID,
			timestamp: Date.now()
		})

		localStorage.setItem(SYNC_REQUEST_KEY, request)
		localStorage.removeItem(SYNC_REQUEST_KEY)

		window.setTimeout(complete, SYNC_WAIT_MS)
	})
}

function pushDataLayerEvent(eventName, payload = {}) {
	if (typeof window === 'undefined' || !Array.isArray(window.dataLayer)) {
		return
	}

	const event = { event: eventName, plugin: 'easy-dialogs', ...payload }

	// Cookiebot sets the consent values before it tells Tag Manager about them, so
	// hold events until the choice is final to keep them in order.
	if (!isConsentApplied) {
		heldEvents.push(event)
	} else if (hasConsent('statistics')) {
		window.dataLayer.push(event)
	}
}

// Runs on every page load once the choice is known, and whenever it changes.
function applyConsentChoice() {
	isConsentApplied = true

	if (hasConsent('preferences')) {
		const storage = getConsentedStorage()

		saveUnsavedCounts(storage)
		setupSyncSessionResponder(storage)
	} else {
		deleteSavedCounts()
	}

	if (hasConsent('statistics')) {
		window.dataLayer?.push(...heldEvents)
	}

	heldEvents = []
}

function getDialogTrackingData(dialog) {
	const dialogId = dialog.dataset.easyDialogId || ''
	const delaySeconds = Math.max(
		0,
		Number(dialog.dataset.easyDialogDelay || 0)
	)
	const showOnce = dialog.dataset.easyDialogShowOnce === '1'

	return {
		dialog_id: dialogId,
		dialog_frequency: showOnce ? 'once' : 'always',
		dialog_delay_seconds: delaySeconds,
		dialog_show_count: getDialogShowCount(getConsentedStorage(), dialogId)
	}
}

function getCookieBanner() {
	const banner = document.getElementById(COOKIE_BANNER_ID)

	return banner && banner.getClientRects().length > 0 ? banner : null
}

function isCookieBannerPending() {
	return isCookiebotOnPage() && !window.Cookiebot?.hasResponse
}

// Resolves once we know whether a cookie banner is showing, or after a short
// wait if Cookiebot is slow or blocked.
function waitForCookieBanner() {
	if (getCookieBanner() || !isCookieBannerPending()) {
		return Promise.resolve()
	}

	return new Promise((resolve) => {
		window.addEventListener('CookiebotOnDialogDisplay', resolve, {
			once: true
		})
		window.addEventListener('CookiebotOnConsentReady', resolve, {
			once: true
		})
		window.setTimeout(resolve, COOKIE_BANNER_WAIT_MS)
	})
}

// Keep non-modal dialogs in the space above the cookie banner.
function updateCookieBannerSpace() {
	const banner = getCookieBanner()
	// Use its height, not its position, so its entrance animation can't skew this.
	const bannerHeight = banner ? banner.offsetHeight : 0
	const space = Math.max(
		0,
		Math.min(bannerHeight, window.innerHeight - MIN_DIALOG_SPACE_PX)
	)

	document.documentElement.style.setProperty(
		'--easy-dialog-banner-space',
		`${Math.round(space)}px`
	)
}

function watchCookieBanner() {
	const resizeObserver =
		'ResizeObserver' in window
			? new ResizeObserver(updateCookieBannerSpace)
			: null

	const onBannerDisplay = () => {
		const banner = getCookieBanner()

		if (banner) {
			resizeObserver?.observe(banner)
		}

		updateCookieBannerSpace()
		document
			.querySelectorAll('[data-easy-dialog][open]')
			.forEach(releaseModalDialog)
	}

	window.addEventListener('CookiebotOnDialogDisplay', onBannerDisplay)
	window.addEventListener('resize', updateCookieBannerSpace)
	onBannerDisplay()
}

function isModalDialog(dialog) {
	return dialog.open && !dialog.hasAttribute('data-easy-dialog-non-modal')
}

// The overlay covers the page, so block it for keyboard and screen reader users
// too. The cookie banner and the dialogs stay usable.
function blockPageBehind(dialog) {
	for (
		let element = dialog;
		element.parentElement && element !== document.body;
		element = element.parentElement
	) {
		for (const sibling of element.parentElement.children) {
			if (
				sibling !== element &&
				!sibling.inert &&
				!sibling.id.startsWith('CybotCookiebot') &&
				!sibling.matches('[data-easy-dialog], script, style, link')
			) {
				sibling.inert = true
				inertElements.add(sibling)
			}
		}
	}
}

function unblockPage() {
	if (document.querySelector('[data-easy-dialog-non-modal][open]')) {
		return
	}

	inertElements.forEach((element) => {
		element.inert = false
	})
	inertElements.clear()
}

// The open attribute is used instead of show() because show() moves focus,
// which would pull keyboard users away from the cookie banner.
function openNonModal(dialog) {
	const isFocusInBanner = document
		.getElementById(COOKIE_BANNER_ID)
		?.contains(document.activeElement)

	if (!dialogOpeners.has(dialog) && !isFocusInBanner) {
		rememberDialogOpener(dialog)
	}

	dialog.setAttribute('data-easy-dialog-non-modal', '')
	dialog.setAttribute('open', '')
	blockPageBehind(dialog)
}

// A modal dialog makes the cookie banner unusable, so reopen it as non-modal if
// the banner turns up late.
function releaseModalDialog(dialog) {
	if (!isModalDialog(dialog)) {
		return
	}

	dialogsSwitchingMode.add(dialog)
	dialog.close()
	openNonModal(dialog)
}

function closeDialog(dialog, reason) {
	// Don't pull focus out of the cookie banner when a non-modal dialog closes.
	if (
		document
			.getElementById(COOKIE_BANNER_ID)
			?.contains(document.activeElement)
	) {
		dialogOpeners.delete(dialog)
	}

	dialog.close(reason)
	unblockPage()
}

// Browsers only handle Escape and initial focus for modal dialogs.
function bindNonModalBehavior(dialog) {
	// The overlay is a pseudo-element on the body, so clicks on it target the body.
	document.addEventListener('click', (event) => {
		if (
			event.target === document.body &&
			dialog.open &&
			!isModalDialog(dialog)
		) {
			closeDialog(dialog, 'backdrop')
		}
	})

	document.addEventListener('keydown', (event) => {
		if (
			event.key !== 'Escape' ||
			event.defaultPrevented ||
			!dialog.open ||
			isModalDialog(dialog) ||
			document.getElementById(COOKIE_BANNER_ID)?.contains(event.target)
		) {
			return
		}

		closeDialog(dialog, 'dismiss')
	})

	dialog.addEventListener('focusin', (event) => {
		const previousElement = event.relatedTarget

		if (
			!isModalDialog(dialog) &&
			previousElement instanceof HTMLElement &&
			!dialog.contains(previousElement)
		) {
			dialogOpeners.set(dialog, previousElement)
		}
	})

	// Once the cookie choice is made the banner closes and focus is lost, so
	// hand it to the dialog.
	window.addEventListener('CookiebotOnConsentReady', () => {
		const focusWasInBanner = document
			.getElementById(COOKIE_BANNER_ID)
			?.contains(document.activeElement)

		if (
			dialog.open &&
			!isModalDialog(dialog) &&
			(focusWasInBanner || document.activeElement === document.body)
		) {
			focusDialog(dialog)
		}
	})
}

function bindCloseButton(dialog) {
	const closeButton = dialog.querySelector('[data-easy-dialog-close]')

	if (closeButton) {
		closeButton.addEventListener('click', () => {
			closeDialog(dialog, 'close-button')
		})
	}
}

function bindBackdropClose(dialog) {
	dialog.addEventListener('click', (event) => {
		// Backdrop clicks target the dialog itself. Keyboard clicks on buttons
		// inside it report 0,0 coordinates, so bounds alone aren't enough.
		if (event.target !== dialog || !isModalDialog(dialog)) {
			return
		}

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

function bindDialogInteractions(dialog) {
	dialog.addEventListener('click', (event) => {
		const target = event.target instanceof Element ? event.target : null
		if (!target) {
			return
		}

		// Check if clicked element or its parent is a button or link
		const clickedButton = target.closest('button, a')
		if (!clickedButton) {
			return
		}

		// Don't track the close button
		if (clickedButton.hasAttribute('data-easy-dialog-close')) {
			return
		}

		// Following a link counts as dealing with the dialog
		if (clickedButton.matches('a[href]')) {
			markDialogDone(getConsentedStorage(), dialog.dataset.easyDialogId)
		}

		// Push interaction event
		pushDataLayerEvent('easy_dialog_interacted', {
			...getDialogTrackingData(dialog),
			interaction_type: clickedButton.tagName.toLowerCase(),
			interaction_text:
				clickedButton.textContent?.trim().slice(0, 50) || ''
		})
	})
}

function focusDialog(dialog) {
	// Move initial focus to the dialog itself so keyboard users start at the modal container.
	window.setTimeout(() => {
		if (!dialog.open) {
			return
		}

		if (!dialog.hasAttribute('tabindex')) {
			dialog.setAttribute('tabindex', '-1')
		}

		dialog.focus({ preventScroll: true })
	}, 0)
}

function rememberDialogOpener(dialog) {
	const activeElement = document.activeElement

	if (activeElement instanceof HTMLElement) {
		dialogOpeners.set(dialog, activeElement)
	}
}

function restoreDialogOpener(dialog) {
	const opener = dialogOpeners.get(dialog)
	dialogOpeners.delete(dialog)

	if (!(opener instanceof HTMLElement) || !opener.isConnected) {
		return
	}

	window.setTimeout(() => {
		opener.focus({ preventScroll: true })
	}, 0)
}

async function openDialog(dialog) {
	await waitForCookieBanner()

	if (dialog.open) {
		return
	}

	const dialogId = dialog.dataset.easyDialogId

	// Increment count in both modes (only-show-once and show-every-page-visit)
	incrementDialogShowCount(getConsentedStorage(), dialogId)

	if (getCookieBanner()) {
		openNonModal(dialog)
		pushDataLayerEvent(
			'easy_dialog_open',
			getDialogTrackingData(dialog)
		)
		return
	}

	rememberDialogOpener(dialog)

	try {
		if (typeof dialog.showModal === 'function') {
			dialog.showModal()
			focusDialog(dialog)
			pushDataLayerEvent(
				'easy_dialog_open',
				getDialogTrackingData(dialog)
			)
			return
		}
	} catch (error) {
		// Fall back to the open attribute if showModal cannot run.
	}

	dialog.setAttribute('open', 'open')
	focusDialog(dialog)
	pushDataLayerEvent(
		'easy_dialog_open',
		getDialogTrackingData(dialog)
	)
}

async function initializeDialog(dialog, targetContainer) {
	const dialogId = dialog.dataset.easyDialogId || ''
	const delaySeconds = Math.max(
		0,
		Number(dialog.dataset.easyDialogDelay || 0)
	)
	const showOnce = dialog.dataset.easyDialogShowOnce === '1'

	targetContainer.appendChild(dialog)
	bindCloseButton(dialog)
	bindBackdropClose(dialog)
	bindDialogInteractions(dialog)
	bindNonModalBehavior(dialog)
	dialog.addEventListener('close', () => {
		// Not a real close: the dialog is being reopened as non-modal.
		if (dialogsSwitchingMode.delete(dialog)) {
			return
		}

		markDialogDone(getConsentedStorage(), dialogId)
		restoreDialogOpener(dialog)
		pushDataLayerEvent('easy_dialog_close', {
			...getDialogTrackingData(dialog),
			close_reason: dialog.returnValue || 'dismiss'
		})
	})

	await waitForCookieBanner()

	const storage = getConsentedStorage()
	await syncSessionsAcrossTabs(storage)

	// Check if should skip (only for show-once mode): already closed or followed,
	// or not the first page of the visit if we can't remember that
	const isDone = storage
		? isDialogDone(storage, dialogId)
		: isContinuingVisit()

	if (showOnce && isDone) {
		pushDataLayerEvent('easy_dialog_suppressed', {
			...getDialogTrackingData(dialog),
			suppression_reason: storage
				? 'session_show_once'
				: 'continuing_visit'
		})
		return
	}

	if (delaySeconds > 0) {
		window.setTimeout(() => openDialog(dialog), delaySeconds * 1000)
		return
	}

	openDialog(dialog)
}

function initializeDialogs() {
	const root = getDialogRoot()

	if (!root) {
		return
	}

	watchCookieBanner()

	const targetContainer = getTargetContainer()
	const dialogs = root.querySelectorAll('[data-easy-dialog]')

	window.addEventListener('CookiebotOnConsentReady', applyConsentChoice)

	if (!isCookieBannerPending()) {
		applyConsentChoice()
	}

	dialogs.forEach((dialog) => initializeDialog(dialog, targetContainer))
	root.remove()
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', initializeDialogs, {
		once: true
	})
} else {
	initializeDialogs()
}

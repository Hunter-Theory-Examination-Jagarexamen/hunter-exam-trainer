// Runs before every test file (see "setupFiles" in vite.config.ts).

// Adds DOM checks such as expect(element).toBeInTheDocument()
import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// Loads the translations, so components using t() show the Swedish texts
// in tests too, the same as in the app (see main.tsx)
import '../i18n/config'

// Remove whatever a test rendered, so tests don't affect each other
afterEach(() => cleanup())

// jsdom can't scroll; the app scrolls to the top on every new page (RootLayout)
window.scrollTo = () => {}

// jsdom has no showModal() and close() for <dialog>. These do the parts our tests
// need: open and close it, and give the focus back to where it was.
const focusBeforeDialog = new WeakMap<HTMLDialogElement, Element | null>()

HTMLDialogElement.prototype.showModal = function () {
  focusBeforeDialog.set(this, document.activeElement)
  this.open = true
}

HTMLDialogElement.prototype.close = function () {
  this.open = false
  const previous = focusBeforeDialog.get(this)
  if (previous instanceof HTMLElement) previous.focus()
}

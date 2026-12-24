import { PlaybackGate } from '../scenes/PlaybackGate'
import { Dom } from './Dom'
import { Icon } from './Icon'

/**
 * Pauses and plays every recording, drawing and small scene on the page. There are several of these,
 * near what moves, and they all work the same switch. Hidden by the styles where motion is off anyway.
 */
export class PauseButton {
    private static readonly CLASS = 'pause-button'

    static build(): HTMLButtonElement {
        const button = Dom.el('button', PauseButton.CLASS)
        button.type = 'button'
        button.addEventListener('click', () => {
            PlaybackGate.paused = !PlaybackGate.paused
            for (const other of document.querySelectorAll<HTMLButtonElement>(`.${PauseButton.CLASS}`)) PauseButton.label(other)
        })
        PauseButton.label(button)
        return button
    }

    private static label(button: HTMLButtonElement): void {
        const label = PlaybackGate.paused ? 'Play moving pictures' : 'Pause moving pictures'
        button.setAttribute('aria-label', label)
        button.title = label
        button.replaceChildren(PlaybackGate.paused ? Icon.play() : Icon.pause())
    }
}

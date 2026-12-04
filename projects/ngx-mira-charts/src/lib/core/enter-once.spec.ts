import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  type Type,
  inject,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core'
import { type ComponentFixture, TestBed } from '@angular/core/testing'

import { EnterOnce } from './enter-once'

const STYLES = `
  @keyframes come {
    from {
      opacity: 0;
    }
  }

  .box.mira-entering {
    animation: come 1000ms;
  }

  .box.still.mira-entering {
    animation: none;
  }

  .blink {
    display: block;
    animation: come 10ms;
  }
`

// A box that comes in over a second once it's ready, with a blink of its own
// inside it; in a part of the page that can be left undisplayed. A still box
// has no animation. The app makes it in a view of its own, as it makes a
// series' elements: it goes on the page once made, with its view.
@Component({
  imports: [EnterOnce],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (shown()) {
      <div [style.display]="displayed() ? 'block' : 'none'">
        <div
          #coming="miraEnterOnce"
          class="box"
          [class.still]="still()"
          [miraEnterOnce]="ready()"
          [attr.data-entered]="coming.entered()"
        >
          <span class="blink"></span>
        </div>
      </div>
    }
  `,
  styles: STYLES,
})
class Box {
  readonly shown = signal(true)
  readonly ready = signal(true)
  readonly displayed = signal(true)
  readonly still = signal(false)
}

// The box as the app takes it over from a page drawn on the server: on the
// page already as it's taken, its animation started as the page was painted.
// At the top of the component's view, it's on the page as soon as it's made.
@Component({
  imports: [EnterOnce],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [style.display]="displayed() ? 'block' : 'none'">
      <div
        #coming="miraEnterOnce"
        class="box"
        [class.still]="still()"
        [miraEnterOnce]="ready()"
        [attr.data-entered]="coming.entered()"
      >
        <span class="blink"></span>
      </div>
    </div>
  `,
  styles: STYLES,
})
class ServedBox extends Box {}

// An animation a script plays on its element, as an app's own may.
@Directive({ selector: '[busy]' })
class Busy {
  constructor() {
    inject<ElementRef<Element>>(ElementRef).nativeElement.animate(
      [{ opacity: 0.5 }, { opacity: 1 }],
      1000,
    )
  }
}

// A still box of a page drawn on the server, with a script's animation on it.
@Component({
  imports: [Busy, EnterOnce],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="box still" busy miraEnterOnce></div>
  `,
  styles: STYLES,
})
class BusyServedBox {}

// Three still boxes of a page drawn on the server.
@Component({
  imports: [EnterOnce],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="box still" miraEnterOnce></div>
    <div class="box still" miraEnterOnce></div>
    <div class="box still" miraEnterOnce></div>
  `,
  styles: STYLES,
})
class ServedBoxes {}

describe('EnterOnce', () => {
  async function render(
    type: Type<Box> = Box,
    { ready = true, displayed = true, still = false } = {},
  ): Promise<{
    fixture: ComponentFixture<Box>
    box: HTMLElement
  }> {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    })

    const fixture = TestBed.createComponent(type)

    fixture.componentInstance.ready.set(ready)
    fixture.componentInstance.displayed.set(displayed)
    fixture.componentInstance.still.set(still)
    await fixture.whenStable()

    return { fixture, box: fixture.nativeElement.querySelector('.box') }
  }

  // A frame, for an animation's end to be sent, and the page to follow.
  async function frame(fixture: ComponentFixture<Box>): Promise<void> {
    await new Promise((resolve) =>
      requestAnimationFrame(() => setTimeout(resolve)),
    )
    await fixture.whenStable()
  }

  it('lets its element play the animation of its class, and takes the class off once it has played', async () => {
    const { fixture, box } = await render()
    const [coming] = box.getAnimations()

    expect(box.classList).toContain('mira-entering')
    expect(coming).toBeDefined()
    expect(box.dataset['entered']).toBe('false')

    coming.finish()
    await frame(fixture)

    expect(box.classList).not.toContain('mira-entering')
    expect(box.getAnimations()).toEqual([])
    expect(box.dataset['entered']).toBe('true')
  })

  it('keeps its class as an animation inside its element ends', async () => {
    const { fixture, box } = await render()

    // The blink's 10ms are long over by then.
    await new Promise((resolve) => setTimeout(resolve, 100))
    await frame(fixture)

    expect(box.classList).toContain('mira-entering')
    expect(box.getAnimations().length).toBe(1)
  })

  it('waits for its element to be ready, and then lets it play its animation', async () => {
    const { fixture, box } = await render(Box, { ready: false })

    await frame(fixture)

    expect(box.classList).not.toContain('mira-entering')
    expect(box.getAnimations()).toEqual([])
    expect(box.dataset['entered']).toBe('false')

    fixture.componentInstance.ready.set(true)
    await fixture.whenStable()

    expect(box.classList).toContain('mira-entering')
    expect(box.getAnimations().length).toBe(1)
  })

  it('waits for the end of an element the app draws, without looking for what plays on it', async () => {
    const { fixture, box } = await render(Box, { still: true })

    await frame(fixture)

    expect(box.classList).toContain('mira-entering')
    expect(box.dataset['entered']).toBe('false')
  })

  it('takes an element of a page drawn on the server as entered, where its animation ended before the app took the page over', async () => {
    const { box } = await render(ServedBox, { still: true })

    expect(box.classList).not.toContain('mira-entering')
    expect(box.dataset['entered']).toBe('true')
  })

  it('lets an element of a page drawn on the server play on, where its animation still plays', async () => {
    const { fixture, box } = await render(ServedBox)

    expect(box.classList).toContain('mira-entering')
    expect(box.dataset['entered']).toBe('false')

    box.getAnimations()[0].finish()
    await frame(fixture)

    expect(box.classList).not.toContain('mira-entering')
    expect(box.dataset['entered']).toBe('true')
  })

  it('takes an element of a page drawn on the server as entered where the page has no animations at all, as in jsdom', async () => {
    const page = Document.prototype as Partial<Document>
    const getAnimations = page.getAnimations

    delete page.getAnimations

    try {
      const { box } = await render(ServedBox, { still: true })

      expect(box.dataset['entered']).toBe('true')
    } finally {
      page.getAnimations = getAnimations
    }
  })

  it('takes an element of a page drawn on the server as entered where only a script plays an animation on it', async () => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    })

    const fixture = TestBed.createComponent(BusyServedBox)

    await fixture.whenStable()

    const box: HTMLElement = fixture.nativeElement.querySelector('.box')

    expect(box.getAnimations().length).toBe(1)
    expect(box.classList).not.toContain('mira-entering')
  })

  it('reads what plays on the page once for all the elements of a render it takes over, and on none of them alone', async () => {
    const page = spyOn(Document.prototype, 'getAnimations').and.callThrough()
    const own = spyOn(Element.prototype, 'getAnimations').and.callThrough()

    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    })

    const fixture = TestBed.createComponent(ServedBoxes)

    await fixture.whenStable()

    expect(page).toHaveBeenCalledTimes(1)
    expect(own).not.toHaveBeenCalled()
    expect(
      fixture.nativeElement.querySelectorAll('.mira-entering').length,
    ).toBe(0)
  })

  it('reads anew what plays for each part of a page drawn on the server that the app takes over', async () => {
    // A part taken over first, with nothing playing in it.
    await render(ServedBox, { still: true })

    // Another taken over later, as a block that loads afterwards, whose
    // animation still plays.
    const later = TestBed.createComponent(ServedBox)

    await later.whenStable()

    const box: HTMLElement = later.nativeElement.querySelector('.box')

    expect(box.classList).toContain('mira-entering')
    expect(box.getAnimations().length).toBe(1)
  })

  it('lets an element of a page drawn on the server come in later, where the app has nothing for it to show yet', async () => {
    const { fixture, box } = await render(ServedBox, {
      ready: false,
      still: true,
    })

    expect(box.classList).not.toContain('mira-entering')
    expect(box.dataset['entered']).toBe('false')

    fixture.componentInstance.still.set(false)
    fixture.componentInstance.ready.set(true)
    await fixture.whenStable()

    expect(box.classList).toContain('mira-entering')
    expect(box.getAnimations().length).toBe(1)
  })

  it('lets an element of a page drawn on the server wait to play, in a part of the page that is not displayed', async () => {
    const { fixture, box } = await render(ServedBox, { displayed: false })

    await frame(fixture)

    expect(box.classList).toContain('mira-entering')
    expect(box.dataset['entered']).toBe('false')

    fixture.componentInstance.displayed.set(true)
    await fixture.whenStable()

    expect(box.getAnimations().length).toBe(1)
  })
})

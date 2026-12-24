import type { ComponentFixture } from '@angular/core/testing';

import { TestBed } from '@angular/core/testing';

import { SoundControl } from './sound-control';

describe('SoundControl', () => {
  let fixture: ComponentFixture<SoundControl>;

  beforeEach(() => {
    fixture = TestBed.createComponent(SoundControl);
    fixture.detectChanges();
  });

  afterEach(() => localStorage.clear());

  function button(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('button');
  }

  function slider(): HTMLInputElement {
    return fixture.nativeElement.querySelector('input');
  }

  function drag(level: string, event: 'input' | 'change'): void {
    slider().value = level;
    slider().dispatchEvent(new Event(event));
    fixture.detectChanges();
  }

  function press(): void {
    button().click();
    fixture.detectChanges();
  }

  it('should mute and bring the volume back, and say which comes next', () => {
    drag('40', 'change');
    expect(button().getAttribute('aria-label')).toBe('Silenciar el sonido');

    press();
    expect(slider().value).toBe('0');
    expect(button().getAttribute('aria-label')).toBe('Activar el sonido');

    press();
    expect(slider().value).toBe('40');
  });

  it('should follow the slider while it moves', () => {
    press();
    const muted = button().innerHTML;

    drag('70', 'input');

    expect(slider().getAttribute('aria-valuetext')).toBe('70 %');
    expect(button().getAttribute('aria-label')).toBe('Silenciar el sonido');
    expect(button().innerHTML).not.toBe(muted);
  });
});

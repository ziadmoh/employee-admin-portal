import { Directionality, type Direction } from '@angular/cdk/bidi';
import { TestBed } from '@angular/core/testing';

import { AppDirectionality, provideAppDirectionality } from './app-directionality';

function clearDocumentDirection(): void {
  document.documentElement.removeAttribute('dir');
  document.body?.removeAttribute('dir');
}

describe('AppDirectionality', () => {
  beforeEach(() => {
    clearDocumentDirection();
    TestBed.configureTestingModule({
      providers: [provideAppDirectionality()],
    });
  });

  afterEach(() => {
    clearDocumentDirection();
    TestBed.resetTestingModule();
  });

  it('is the same instance as the root Directionality', () => {
    const directionality = TestBed.inject(Directionality);

    expect(directionality).toBe(TestBed.inject(AppDirectionality));
    expect(directionality).toBeInstanceOf(Directionality);
  });

  it('starts as ltr when html has no dir', () => {
    expect(TestBed.inject(AppDirectionality).value).toBe('ltr');
  });

  it('starts as rtl when html dir is rtl before the first inject', () => {
    document.documentElement.setAttribute('dir', 'rtl');

    expect(TestBed.inject(AppDirectionality).value).toBe('rtl');
  });

  it('updates the direction and emits change only when the value differs', () => {
    const directionality = TestBed.inject(AppDirectionality);
    const emitted: Direction[] = [];
    directionality.change.subscribe((dir) => emitted.push(dir));

    directionality.setDirection('rtl');

    expect(directionality.value).toBe('rtl');
    expect(directionality.valueSignal()).toBe('rtl');
    expect(emitted).toEqual(['rtl']);

    directionality.setDirection('rtl');
    expect(emitted).toEqual(['rtl']);

    directionality.setDirection('ltr');
    expect(directionality.value).toBe('ltr');
    expect(directionality.valueSignal()).toBe('ltr');
    expect(emitted).toEqual(['rtl', 'ltr']);
  });

  it('completes change when the root injector is destroyed', () => {
    const directionality = TestBed.inject(AppDirectionality);
    let completed = false;
    directionality.change.subscribe({
      complete: () => {
        completed = true;
      },
    });

    TestBed.resetTestingModule();

    expect(completed).toBe(true);
  });
});

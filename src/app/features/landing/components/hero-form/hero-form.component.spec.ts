import { Animal } from '@shared/enums/animal.enum';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { mustBeAccepted } from '@shared/validators/accepted.validator';
import { TextValidators } from '@shared/validators/text.validators';
import { CreateStep } from '../../models/create-step.enum';
import { CreateOrigin } from '../../models/create-origin.enum';
import { IDLE_LANDING } from '../../models/i-landing-state';
import { HeroFormComponent, type IHeroForms } from './hero-form.component';

describe('HeroFormComponent', () => {
  function render(state = IDLE_LANDING): {
    element: HTMLElement;
    forms: IHeroForms;
    fixture: ComponentFixture<HeroFormComponent>;
  } {
    const forms: IHeroForms = {
      create: new FormGroup({
        name: new FormControl('', {
          nonNullable: true,
          validators: [TextValidators.notBlank, TextValidators.maxTrimmed(3)],
        }),
        roomName: new FormControl('', { nonNullable: true }),
        avatar: new FormControl<Animal>(Animal.Fox, { nonNullable: true }),
        facilitate: new FormControl(false, { nonNullable: true }),
        terms: new FormControl(false, {
          nonNullable: true,
          validators: [mustBeAccepted],
        }),
      }),
      code: new FormGroup({ code: new FormControl('', { nonNullable: true }) }),
    };
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(HeroFormComponent);
    fixture.componentRef.setInput('forms', forms);
    fixture.componentRef.setInput('state', state);
    fixture.componentRef.setInput('linkPrefix', 'planningpoker.test/r/');
    fixture.componentRef.setInput('slug', 'sprint-42');
    fixture.componentRef.setInput('createLabel', 'Create my room');
    fixture.componentRef.setInput('avatar', Animal.Fox);
    fixture.detectChanges();
    forms.create.markAllAsTouched();
    fixture.detectChanges();
    return { element: fixture.nativeElement as HTMLElement, forms, fixture };
  }

  it('should preview the link and explain a missing name', () => {
    const { element } = render();

    expect(element.querySelector('.panel__link')?.textContent).toContain(
      'planningpoker.test/r/sprint-42-…',
    );
    expect(element.querySelector('#hero-name-error')?.textContent).toContain('Enter a name');
  });

  it('should explain a name that is too long', () => {
    const { element, fixture } = render();
    const field = element.querySelector<HTMLInputElement>('#hero-name')!;
    field.value = 'Alexander';
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(element.querySelector('#hero-name-error')?.textContent).toContain('40 characters');
  });

  it('should show progress and the code error', () => {
    const { element } = render({
      creating: true,
      createStep: CreateStep.Setup,
      createError: null,
      createOrigin: CreateOrigin.Hero,
      joining: true,
      codeError: 'No room has that code.',
    });

    // The steps take the create button's place, and the fields lock.
    expect(element.querySelector('.panel__cta')).toBeNull();
    expect(element.querySelector<HTMLElement>('.panel__fields')?.inert).toBe(true);
    expect(element.querySelector('app-create-steps [role="status"]')?.textContent).toBe(
      'Setting up your room…',
    );
    expect(element.querySelector('#hero-code-error')?.textContent).toContain(
      'No room has that code.',
    );
  });

  it('should always ask for the terms and explain a missing tick', () => {
    const { element } = render();

    expect(element.querySelector('app-terms-check')).not.toBeNull();
    expect(element.querySelector('#hero-terms-error')?.textContent).toContain('accept the terms');
  });

  it('should move the focus to the first invalid field when submitted', () => {
    const { element, fixture } = render();

    element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();

    expect(document.activeElement?.id).toBe('hero-name');
  });

  it('should record that the organiser only facilitates when the box is ticked', () => {
    const { element, forms } = render();

    element.querySelector<HTMLInputElement>('input[type="checkbox"]')?.click();

    expect(forms.create.controls.facilitate.value).toBe(true);
  });

  it('should show why creating failed by the button when the last try failed', () => {
    const { element, fixture } = render();
    fixture.componentRef.setInput('createError', 'Could not create the room.');
    fixture.detectChanges();

    expect(element.querySelector('.panel__create-error')?.getAttribute('role')).toBe('alert');
    expect(element.querySelector('.panel__create-error')?.textContent).toContain(
      'Could not create the room.',
    );
  });
});

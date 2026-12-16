/** One section of a legal page, as its table of contents lists it. */
export interface ILegalSection {
  /** The id of the section's heading, the link's fragment. */
  readonly id: string;
  /** The heading's text. */
  readonly title: string;
}

/** The sections of the terms of use, in page order. */
export const TERMS_SECTIONS: readonly ILegalSection[] = [
  { id: 'terms-copyright', title: 'Copyright' },
  { id: 'terms-accounts', title: 'Do I need an account?' },
  { id: 'terms-data', title: 'Your rooms and data' },
  { id: 'terms-warranty', title: 'No warranty' },
];

/** The sections of the privacy policy, in page order. */
export const PRIVACY_SECTIONS: readonly ILegalSection[] = [
  { id: 'privacy-short', title: 'In short' },
  { id: 'privacy-who', title: 'Who is responsible' },
  { id: 'privacy-what', title: 'What we store' },
  { id: 'privacy-why', title: 'Why we use it' },
  { id: 'privacy-who-sees', title: 'Who can see it' },
  { id: 'privacy-where', title: 'Where it is kept' },
  { id: 'privacy-how-long', title: 'How long we keep it' },
  { id: 'privacy-rights', title: 'Deleting your data, and your other rights' },
  { id: 'privacy-browser', title: 'What your browser keeps' },
  { id: 'privacy-children', title: 'Children' },
  { id: 'privacy-changes', title: 'Changes' },
];

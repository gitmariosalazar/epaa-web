export type DateInput = Date | string | null | undefined;

export type ParsedDateResult =
  | { readonly kind: 'empty' }
  | { readonly kind: 'invalid' }
  | { readonly kind: 'valid'; readonly date: Date };

export type RelativeTimeStatus =
  | 'recent'
  | 'today'
  | 'yesterday'
  | 'week'
  | 'month'
  | 'old'
  | 'future';

export type CreationTimeTier =
  | 'new'
  | 'yesterday'
  | 'week'
  | 'month'
  | 'year'
  | 'legacy'
  | 'future';

export interface RelativeTimeSnapshot {
  readonly status: RelativeTimeStatus;
  readonly relativeLabel: string;
  readonly compactDate: string;
  readonly compactTime: string;
  readonly fullDate: string;
  readonly fullTime: string;
  readonly isoString: string;
}

export interface CreationTimeSnapshot {
  readonly tier: CreationTimeTier;
  readonly chipLabel: string;
  readonly relativeAge: string;
  readonly detailedAge: string;
  readonly compactTime: string;
  readonly fullDate: string;
  readonly fullTime: string;
  readonly isoString: string;
}

import { Fragment } from 'react';

/** Render CMS text where *words* become an emphasised serif accent. */
export function RichTitle({ text }) {
  const parts = String(text ?? '').split(/\*([^*]+)\*/g);
  return parts.map((part, index) =>
    index % 2 ? <em key={index}>{part}</em> : <Fragment key={index}>{part}</Fragment>
  );
}

/** Same text without the emphasis markers, for <title> and meta tags. */
export const plainTitle = text => String(text ?? '').replace(/\*([^*]+)\*/g, '$1');

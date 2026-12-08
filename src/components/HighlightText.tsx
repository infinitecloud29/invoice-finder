import React from 'react';

interface HighlightTextProps {
  text: string;
  tokens: string[];
}

export const HighlightText: React.FC<HighlightTextProps> = ({ text, tokens }) => {
  if (!tokens.length || !text) {
    return <>{text}</>;
  }
  const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, idx) =>
        idx % 2 === 1 ? (
          <mark key={idx}>{part}</mark>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        ),
      )}
    </>
  );
};

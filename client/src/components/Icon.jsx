import React from 'react';
import { iconSvg } from '../ui/icons.js';

// All icon paths are static hardcoded constants from ../ui/icons.js (never untrusted input).
// Render them safely via React SVG parsing or static paths.
const PATH_REGEX = /<(path|circle|rect|line|polyline|polygon)([^>]*?)\/>/g;
const ATTR_REGEX = /([a-zA-Z0-9-]+)="([^"]*)"/g;

function camelAttr(name) {
  return name.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
}

export function Icon({ name, size = 18, className = '' }) {
  const svgStr = iconSvg(name, size, className);
  const elements = [];
  let idx = 0;
  let match;
  PATH_REGEX.lastIndex = 0;
  while ((match = PATH_REGEX.exec(svgStr)) !== null) {
    const Tag = match[1];
    const attrsStr = match[2] || '';
    const props = { key: idx++ };
    let am;
    ATTR_REGEX.lastIndex = 0;
    while ((am = ATTR_REGEX.exec(attrsStr)) !== null) {
      props[camelAttr(am[1])] = am[2];
    }
    elements.push(<Tag {...props} />);
  }

  return (
    <svg
      className={className ? `dd-icon ${className}` : 'dd-icon'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {elements}
    </svg>
  );
}

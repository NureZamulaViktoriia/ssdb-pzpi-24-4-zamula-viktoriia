import React from 'react';
import { UI } from '../ui/strings.js';

export default function Loader({ text = UI.app.loading }) {
  return <div className="loader">{text}</div>;
}

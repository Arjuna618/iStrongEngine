import React from 'react';
import { openWithoutWork, restoreAgain } from './restoreDoor';

export const StuckWork: React.FC<{ tried: boolean }> = ({ tried }) => (
  <div className="k-mm-error k-mm-stuck" role="alert">
    <p className="k-mm-error-title">{tried ? 'Your work still does not come back.' : 'Your work takes too long to come back.'}</p>
    <p className="k-mm-error-text">{tried ? 'It stays safe in this browser. Go to the menu without it for now; the next time you open the app, it is tried again.' : 'It is safe. Restore starts the app again and puts your work back.'}</p>
    <button type="button" onClick={tried ? openWithoutWork : restoreAgain} className="k-btn k-btn-secondary k-btn-md k-mm-error-btn">{tried ? 'Back to Menu' : 'Restore'}</button>
  </div>
);

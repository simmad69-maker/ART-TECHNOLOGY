/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, {useEffect, useState} from 'react';

const REASSURING_MESSAGES = [
  'This can take a few minutes...',
  'The AI is hard at work...',
  'Great things take time...',
  'Polishing the pixels...',
];

interface SavingProgressPageProps {
  primaryMessage: string;
}

/**
 * A fullscreen overlay that displays a loading animation and text indicating that
 * a video remix is being created.
 */
export const SavingProgressPage: React.FC<SavingProgressPageProps> = ({
  primaryMessage,
}) => {
  const [secondaryMessage, setSecondaryMessage] = useState(
    REASSURING_MESSAGES[0],
  );

  useEffect(() => {
    let index = 0;
    const intervalId = setInterval(() => {
      index = (index + 1) % REASSURING_MESSAGES.length;
      setSecondaryMessage(REASSURING_MESSAGES[index]);
    }, 3000);

    return () => {
      clearInterval(intervalId);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 bg-gray-900 flex flex-col items-center justify-center z-50 animate-fade-in"
      aria-live="polite"
      aria-busy="true">
      <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-purple-500"></div>
      <h2 className="text-2xl font-bold text-white mt-8">{primaryMessage}</h2>
      <p className="text-gray-400 mt-2">{secondaryMessage}</p>
    </div>
  );
};

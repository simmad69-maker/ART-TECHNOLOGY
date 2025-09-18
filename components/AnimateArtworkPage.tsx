/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, {useState} from 'react';

interface AnimateArtworkPageProps {
  artwork: {
    src: string;
  };
  onGenerate: (prompt: string) => void;
  onCancel: () => void;
}

const DEFAULT_PROMPT =
  'Make this painting come to life. The scene should be animated, with characters and elements moving as if telling a story.';

/**
 * A page that allows the user to provide a prompt to animate an uploaded artwork.
 */
export const AnimateArtworkPage: React.FC<AnimateArtworkPageProps> = ({
  artwork,
  onGenerate,
  onCancel,
}) => {
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);

  const handleGenerate = () => {
    onGenerate(prompt);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans flex flex-col items-center justify-center p-4 animate-fade-in">
      <div className="w-full max-w-4xl bg-gray-800 p-6 md:p-8 rounded-lg shadow-2xl flex flex-col md:flex-row gap-8">
        <div className="flex-1">
          <header className="mb-6">
            <h1 className="text-2xl md:text-3xl font-bold text-white mb-1">
              Animate Your Artwork
            </h1>
            <p className="text-gray-400">
              Describe how you want your image to come to life.
            </p>
          </header>

          <main>
            <div className="mb-6">
              <label
                htmlFor="prompt"
                className="block text-sm font-medium text-gray-300 mb-2">
                Animation Prompt
              </label>
              <textarea
                id="prompt"
                rows={8}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-gray-200 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-shadow duration-200"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                aria-label="Animation prompt for the artwork"
              />
            </div>
          </main>

          <footer className="flex justify-end gap-4">
            <button
              onClick={onCancel}
              className="px-6 py-2 rounded-lg bg-gray-600 hover:bg-gray-700 text-white font-semibold transition-colors">
              Cancel
            </button>
            <button
              onClick={handleGenerate}
              className="px-6 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-semibold transition-colors">
              Generate video
            </button>
          </footer>
        </div>
        <div className="w-full md:w-1/2 lg:w-2/5 flex-shrink-0">
          <p className="block text-sm font-medium text-gray-300 mb-2 text-center">
            Your Artwork
          </p>
          <img
            src={artwork.src}
            alt="Uploaded artwork"
            className="w-full h-auto object-contain rounded-lg bg-gray-900/50 max-h-[400px]"
          />
        </div>
      </div>
    </div>
  );
};

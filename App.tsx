/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, {useRef, useState} from 'react';
import {AnimateArtworkPage} from './components/AnimateArtworkPage';
import {EditVideoPage} from './components/EditVideoPage';
import {ErrorModal} from './components/ErrorModal';
import {SparklesIcon, VideoCameraIcon} from './components/icons';
import {SavingProgressPage} from './components/SavingProgressPage';
import {VideoGrid} from './components/VideoGrid';
import {VideoPlayer} from './components/VideoPlayer';
import {MOCK_VIDEOS} from './constants';
import {Video} from './types';

import {GeneratedVideo, GoogleGenAI} from '@google/genai';

const VEO_MODEL_NAME = 'veo-2.0-generate-001';

const ai = new GoogleGenAI({apiKey: process.env.API_KEY});

// ---

function fileToBase64(file: File) {
  return new Promise<{base64: string; mimeType: string}>((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const [mimeInfo, base64] = result.split(';base64,');
      if (!base64) {
        reject(new Error('Invalid file format.'));
        return;
      }
      const mimeType = mimeInfo.replace('data:', '');
      resolve({base64, mimeType});
    };
    reader.onerror = (error) => reject(error);
  });
}

function blobToBase64(blob: Blob) {
  return new Promise<string>(async (resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      resolve(url.split(',')[1]);
    };
    reader.readAsDataURL(blob);
  });
}

// ---

async function generateVideo(
  prompt: string,
  image?: {base64: string; mimeType: string},
): Promise<string[]> {
  const request: {
    model: string;
    prompt: string;
    image?: {imageBytes: string; mimeType: string};
    config: {numberOfVideos: number; aspectRatio?: string};
  } = {
    model: VEO_MODEL_NAME,
    prompt,
    config: {
      numberOfVideos: 1,
    },
  };

  if (image) {
    request.image = {
      imageBytes: image.base64,
      mimeType: image.mimeType,
    };
  } else {
    // Aspect ratio is only configurable for text-to-video
    request.config.aspectRatio = '16:9';
  }

  let operation = await ai.models.generateVideos(request);

  while (!operation.done) {
    await new Promise((resolve) => setTimeout(resolve, 10000));
    console.log('...Generating...');
    operation = await ai.operations.getVideosOperation({operation});
  }

  if (operation?.response) {
    const videos = operation.response?.generatedVideos;
    if (videos === undefined || videos.length === 0) {
      throw new Error('No videos generated');
    }

    return await Promise.all(
      videos.map(async (generatedVideo: GeneratedVideo) => {
        const url = decodeURIComponent(generatedVideo.video.uri);
        const res = await fetch(`${url}&key=${process.env.API_KEY}`);
        if (!res.ok) {
          throw new Error(
            `Failed to fetch video: ${res.status} ${res.statusText}`,
          );
        }
        const blob = await res.blob();
        return blobToBase64(blob);
      }),
    );
  } else {
    throw new Error('No videos generated');
  }
}

/**
 * Main component for the Veo Gallery app.
 * It manages the state of videos, playing videos, editing videos and error handling.
 */
export const App: React.FC = () => {
  const [videos, setVideos] = useState<Video[]>(MOCK_VIDEOS);
  const [playingVideo, setPlayingVideo] = useState<Video | null>(null);
  const [editingVideo, setEditingVideo] = useState<Video | null>(null);
  const [animatingArtwork, setAnimatingArtwork] = useState<{
    src: string;
    base64: string;
    mimeType: string;
  } | null>(null);
  const [savingMessage, setSavingMessage] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string[] | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePlayVideo = (video: Video) => {
    setPlayingVideo(video);
  };

  const handleClosePlayer = () => {
    setPlayingVideo(null);
  };

  const handleStartEdit = (video: Video) => {
    setPlayingVideo(null); // Close player
    setEditingVideo(video); // Open edit page
  };

  const handleCancelEdit = () => {
    setEditingVideo(null); // Close edit page, return to grid
  };

  const handleSaveEdit = async (originalVideo: Video) => {
    setEditingVideo(null);
    setSavingMessage('Creating your remix...');
    setGenerationError(null);

    try {
      const promptText = originalVideo.description;
      console.log('Generating video...', promptText);
      const videoObjects = await generateVideo(promptText);

      if (!videoObjects || videoObjects.length === 0) {
        throw new Error('Video generation returned no data.');
      }

      console.log('Generated video data received.');

      const mimeType = 'video/mp4';
      const videoSrc = videoObjects[0];
      const src = `data:${mimeType};base64,${videoSrc}`;

      const newVideo: Video = {
        id: self.crypto.randomUUID(),
        title: `Remix of "${originalVideo.title}"`,
        description: originalVideo.description,
        videoUrl: src,
      };

      setVideos((currentVideos) => [newVideo, ...currentVideos]);
      setPlayingVideo(newVideo); // Go to the new video
    } catch (error) {
      console.error('Video generation failed:', error);
      setGenerationError([
        'Video generation failed.',
        'This may be due to an API key issue. Please check your setup.',
      ]);
    } finally {
      setSavingMessage(null);
    }
  };

  const handleAnimateArtworkClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const {base64, mimeType} = await fileToBase64(file);
        setAnimatingArtwork({src: URL.createObjectURL(file), base64, mimeType});
      } catch (error) {
        console.error('Error processing file:', error);
        setGenerationError(['Failed to read the selected image file.']);
      }
      // Reset file input value to allow selecting the same file again
      e.target.value = '';
    }
  };

  const handleCancelAnimate = () => {
    if (animatingArtwork) {
      URL.revokeObjectURL(animatingArtwork.src);
    }
    setAnimatingArtwork(null);
  };

  const handleGenerateFromArtwork = async (prompt: string) => {
    if (!animatingArtwork) return;

    setSavingMessage('Animating your artwork...');
    setGenerationError(null);

    const artworkData = {
      base64: animatingArtwork.base64,
      mimeType: animatingArtwork.mimeType,
    };
    URL.revokeObjectURL(animatingArtwork.src); // Clean up object URL
    setAnimatingArtwork(null); // Close the animation page

    try {
      console.log('Generating video from artwork...', prompt);
      const videoObjects = await generateVideo(prompt, artworkData);

      if (!videoObjects || videoObjects.length === 0) {
        throw new Error('Video generation returned no data.');
      }

      console.log('Generated video data received.');

      const mimeType = 'video/mp4';
      const videoSrc = videoObjects[0];
      const src = `data:${mimeType};base64,${videoSrc}`;

      const newVideo: Video = {
        id: self.crypto.randomUUID(),
        title: 'Animated Artwork',
        description: prompt,
        videoUrl: src,
      };

      setVideos((currentVideos) => [newVideo, ...currentVideos]);
      setPlayingVideo(newVideo);
    } catch (error) {
      console.error('Video generation failed:', error);
      setGenerationError([
        'Video generation failed.',
        'This may be due to an API key issue. Please check your setup.',
      ]);
    } finally {
      setSavingMessage(null);
    }
  };

  if (savingMessage) {
    return <SavingProgressPage primaryMessage={savingMessage} />;
  }

  if (animatingArtwork) {
    return (
      <AnimateArtworkPage
        artwork={animatingArtwork}
        onGenerate={handleGenerateFromArtwork}
        onCancel={handleCancelAnimate}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans">
      {editingVideo ? (
        <EditVideoPage
          video={editingVideo}
          onSave={handleSaveEdit}
          onCancel={handleCancelEdit}
        />
      ) : (
        <div className="mx-auto max-w-[1080px]">
          <header className="p-6 md:p-8 text-center">
            <div className="flex justify-center items-center gap-4 flex-wrap">
              <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-400 via-pink-500 to-red-500 text-transparent bg-clip-text inline-flex items-center gap-4">
                <VideoCameraIcon className="w-10 h-10 md:w-12 md:h-12" />
                <span>Veo Gallery</span>
              </h1>
              <button
                onClick={handleAnimateArtworkClick}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-semibold transition-colors">
                <SparklesIcon className="w-5 h-5" />
                Animate Artwork
              </button>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={handleFileSelected}
              />
            </div>
            <p className="text-gray-400 mt-4 text-lg">
              Select a video to generate variations or animate your own artwork
            </p>
          </header>
          <main className="px-4 md:px-8 pb-8">
            <VideoGrid videos={videos} onPlayVideo={handlePlayVideo} />
          </main>
        </div>
      )}

      {playingVideo && (
        <VideoPlayer
          video={playingVideo}
          onClose={handleClosePlayer}
          onEdit={handleStartEdit}
        />
      )}

      {generationError && (
        <ErrorModal
          message={generationError}
          onClose={() => setGenerationError(null)}
          onSelectKey={async () => await window.aistudio?.openSelectKey()}
        />
      )}
    </div>
  );
};

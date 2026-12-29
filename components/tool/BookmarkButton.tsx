'use client';

import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { isFavorite, toggleFavorite } from '@/lib/user/favorites';

interface BookmarkButtonProps {
  toolId: string;
}

export function BookmarkButton({ toolId }: BookmarkButtonProps) {
  const [fav, setFav] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFav(isFavorite(toolId));
    }, 0);

    const handleUpdate = () => {
      setFav(isFavorite(toolId));
    };

    window.addEventListener('favorites-updated', handleUpdate);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('favorites-updated', handleUpdate);
    };
  }, [toolId]);

  const handleToggle = () => {
    toggleFavorite(toolId);
  };

  return (
    <button
      onClick={handleToggle}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-all hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer ${
        fav 
          ? 'border-rose-200 bg-rose-50 text-rose-500 hover:text-rose-600 dark:border-rose-950 dark:bg-rose-950/20 dark:hover:text-rose-400' 
          : 'border-slate-200 text-slate-400 hover:text-slate-600 dark:border-slate-800'
      }`}
      aria-label={fav ? 'Remove from favorites' : 'Add to favorites'}
      title={fav ? 'Remove from favorites' : 'Add to favorites'}
    >
      <Heart className={`h-4.5 w-4.5 ${fav ? 'fill-current' : ''}`} />
    </button>
  );
}

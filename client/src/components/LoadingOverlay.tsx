import React from 'react';

type Props = {
  active: boolean;
};

export default function LoadingOverlay({ active }: Props) {
  if (!active) return null;
  return <div className="loading-overlay">Загрузка...</div>;
}

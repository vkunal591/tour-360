'use client';

import React, { useState } from 'react';
import { BespokeEarthGlobe } from './helpers/bespokeEarthScene';
import type { BespokeHubPin, BespokeStageMode } from './helpers/bespokeEarthMath';
import { BespokeMapOverlay } from './helpers/bespokeMapOverlay';
import { BespokeStageHud } from './helpers/bespokeStageHud';
import { BespokeWalkView } from './helpers/bespokeWalkView';

export function BespokeEarthStage({
  hubs,
  selectedHub,
  mode,
  zoom,
  isFormOpen,
  packageTitle,
  onModeChange,
  onZoomChange,
  onSelectHub,
  onOpenForm,
}: {
  hubs: BespokeHubPin[];
  selectedHub: BespokeHubPin;
  mode: BespokeStageMode;
  zoom: number;
  isFormOpen: boolean;
  packageTitle?: string;
  onModeChange: (next: BespokeStageMode) => void;
  onZoomChange: (next: number) => void;
  onSelectHub: (hub: BespokeHubPin) => void;
  onOpenForm: () => void;
}) {
  const [lastMapLayer, setLastMapLayer] = useState<'satellite' | 'street'>('satellite');
  const [spinEnabled, setSpinEnabled] = useState(true);
  const [wheelPinchEnabled, setWheelPinchEnabled] = useState(true);

  const handleModeChange = (next: BespokeStageMode) => {
    onModeChange(next);
    if (next === 'satellite' || next === 'street') {
      setLastMapLayer(next);
      if (zoom < 10.6) onZoomChange(16.5);
    } else if (next === 'earth' && zoom >= 10.6) {
      onZoomChange(2.35);
    }
  };

  const handleZoomChange = (nextZoom: number) => {
    onZoomChange(nextZoom);
    if (mode !== 'walk') {
      if (nextZoom >= 10.6 && mode === 'earth') onModeChange(lastMapLayer);
      else if (nextZoom < 10.6 && (mode === 'satellite' || mode === 'street')) onModeChange('earth');
    }
  };

  const showMap = (mode === 'satellite' || mode === 'street') || (mode === 'earth' && zoom >= 10.6);

  return (
    <div className="absolute inset-0 z-0 isolate overflow-hidden">
      {mode === 'walk' ? (
        <BespokeWalkView hub={selectedHub} packageTitle={packageTitle} />
      ) : showMap ? (
        <BespokeMapOverlay
          hubs={hubs}
          selectedHub={selectedHub}
          mode={mode === 'street' ? 'street' : 'satellite'}
          zoom={zoom}
          isFormOpen={isFormOpen}
          wheelPinchEnabled={wheelPinchEnabled}
          onSelectHub={onSelectHub}
          onZoomChange={handleZoomChange}
        />
      ) : (
        <BespokeEarthGlobe
          hubs={hubs}
          selectedHubId={selectedHub.id}
          zoom={zoom}
          spinEnabled={spinEnabled}
          wheelPinchEnabled={wheelPinchEnabled}
          isFormOpen={isFormOpen}
          onSelectHub={onSelectHub}
          onZoomChange={handleZoomChange}
        />
      )}

      <BespokeStageHud
        mode={mode}
        zoom={zoom}
        spinEnabled={spinEnabled}
        wheelPinchEnabled={wheelPinchEnabled}
        isFormOpen={isFormOpen}
        hubs={hubs}
        selectedHub={selectedHub}
        onModeChange={handleModeChange}
        onZoomChange={handleZoomChange}
        onToggleSpin={() => setSpinEnabled((v) => !v)}
        onToggleWheelPinch={() => setWheelPinchEnabled((v) => !v)}
        onSelectHub={onSelectHub}
        onOpenForm={onOpenForm}
      />
    </div>
  );
}

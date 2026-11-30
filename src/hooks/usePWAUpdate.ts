import { useEffect, useState } from 'react';
import { PWAUpdateState, pwaUpdateController } from '../utils/pwaUpdate';

export function usePWAUpdate() {
  const [updateState, setUpdateState] = useState<PWAUpdateState>(() =>
    pwaUpdateController.getState()
  );

  useEffect(() => {
    setUpdateState(pwaUpdateController.getState());
    return pwaUpdateController.subscribe(setUpdateState);
  }, []);

  const isChecking = updateState.status === 'checking';
  const isInstalling = updateState.status === 'installing';
  const isBusy = isChecking || isInstalling;

  return {
    ...updateState,
    isChecking,
    isInstalling,
    isBusy,
    checkForUpdate: () => pwaUpdateController.checkAndApplyUpdate(),
    resetTransientStatus: () => pwaUpdateController.resetTransientStatus(),
  };
}

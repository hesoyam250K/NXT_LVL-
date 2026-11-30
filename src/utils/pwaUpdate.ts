import { registerSW } from 'virtual:pwa-register';
import { waitForPendingDbWrites } from '../db/indexedDb';

export type PWAUpdateStatus =
  | 'idle'
  | 'checking'
  | 'installing'
  | 'up-to-date'
  | 'offline'
  | 'unavailable'
  | 'error';

export interface PWAUpdateState {
  status: PWAUpdateStatus;
  message: string;
  hasWaitingUpdate: boolean;
}

const RELOAD_TIMESTAMP_KEY = 'nxt_lvl_sw_reloaded_at';
const JUST_UPDATED_FLAG_KEY = 'nxt_lvl_sw_just_updated';

const DEFAULT_TIMEOUTS = {
  registrationMs: 1500,
  updateCheckMs: 15000,
  installMs: 45000,
  activationMs: 12000,
  dbFlushMs: 5000,
  reloadLoopGuardMs: 5000,
};

export interface PwaControllerDeps {
  getNavigator?: () => {
    onLine: boolean;
    serviceWorker?: ServiceWorkerContainer;
  };
  getStorage?: () => Storage | null;
  reloadPage?: () => void;
  waitForDbWrites?: (timeoutMs?: number) => Promise<void>;
  registerServiceWorker?: typeof registerSW;
  timeouts?: Partial<typeof DEFAULT_TIMEOUTS>;
}

function withTimeout<T>(promise: Promise<T>, ms: number, errorCode: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(errorCode)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function readStorage(storage: Storage | null, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function writeStorage(storage: Storage | null, key: string, value: string): void {
  try {
    storage?.setItem(key, value);
  } catch {
    // Ignore storage quota/privacy-mode errors
  }
}

function removeStorage(storage: Storage | null, key: string): void {
  try {
    storage?.removeItem(key);
  } catch {
    // Ignore
  }
}

export function createPwaUpdateController(deps: PwaControllerDeps = {}) {
  const timeouts = { ...DEFAULT_TIMEOUTS, ...deps.timeouts };
  const getNav =
    deps.getNavigator ??
    (() =>
      typeof navigator !== 'undefined'
        ? {
            onLine: navigator.onLine,
            serviceWorker:
              'serviceWorker' in navigator ? navigator.serviceWorker : undefined,
          }
        : { onLine: true, serviceWorker: undefined });

  const getStorage =
    deps.getStorage ??
    (() => {
      try {
        return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
      } catch {
        return null;
      }
    });

  const reloadPage =
    deps.reloadPage ??
    (() => {
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    });

  const waitForDbWrites = deps.waitForDbWrites ?? waitForPendingDbWrites;
  const registerSwImpl = deps.registerServiceWorker ?? registerSW;

  let state: PWAUpdateState = {
    status: 'idle',
    message: 'Check for and install the latest version of NXT LVL.',
    hasWaitingUpdate: false,
  };

  const listeners = new Set<(next: PWAUpdateState) => void>();
  let initialized = false;
  let swRegistration: ServiceWorkerRegistration | undefined;
  let initialRegPromise: Promise<ServiceWorkerRegistration | undefined> | null = null;
  let resolveInitialReg: ((reg: ServiceWorkerRegistration | undefined) => void) | null = null;
  let activeUpdatePromise: Promise<PWAUpdateState> | null = null;
  let hadController = false;
  let manualActivationInProgress = false;
  let hasTriggeredReload = false;

  const emit = () => {
    const snapshot = { ...state };
    listeners.forEach((listener) => listener(snapshot));
  };

  const setState = (patch: Partial<PWAUpdateState>): PWAUpdateState => {
    state = { ...state, ...patch };
    emit();
    return { ...state };
  };

  const finalizeAndReloadOnce = async (markJustUpdated: boolean): Promise<boolean> => {
    if (hasTriggeredReload) return false;

    const storage = getStorage();
    const lastReloadRaw = readStorage(storage, RELOAD_TIMESTAMP_KEY);
    if (lastReloadRaw) {
      const elapsed = Date.now() - Number(lastReloadRaw);
      if (Number.isFinite(elapsed) && elapsed >= 0 && elapsed < timeouts.reloadLoopGuardMs) {
        return false;
      }
    }

    await waitForDbWrites(timeouts.dbFlushMs);
    if (hasTriggeredReload) return false;

    hasTriggeredReload = true;
    writeStorage(storage, RELOAD_TIMESTAMP_KEY, String(Date.now()));
    if (markJustUpdated) {
      writeStorage(storage, JUST_UPDATED_FLAG_KEY, '1');
    }
    reloadPage();
    return true;
  };

  const attachRegistrationWatchers = (registration: ServiceWorkerRegistration) => {
    if (registration.waiting) {
      setState({ hasWaitingUpdate: true });
    }
    registration.addEventListener('updatefound', () => {
      const installing = registration.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        const sw = getNav().serviceWorker;
        if (installing.state === 'installed' && sw?.controller) {
          setState({ hasWaitingUpdate: true });
        }
      });
    });
  };

  const init = () => {
    if (initialized) return;
    initialized = true;

    const nav = getNav();
    const sw = nav.serviceWorker;
    if (!sw) return;

    hadController = Boolean(sw.controller);

    sw.addEventListener('controllerchange', () => {
      if (!hadController) {
        hadController = true;
        return;
      }
      if (manualActivationInProgress) {
        return;
      }
      // Never trigger an unexpected reload on passive tabs while offline.
      if (!getNav().onLine) {
        return;
      }
      void finalizeAndReloadOnce(false);
    });

    initialRegPromise = new Promise<ServiceWorkerRegistration | undefined>((resolve) => {
      resolveInitialReg = resolve;
    });

    try {
      registerSwImpl({
        immediate: true,
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            swRegistration = registration;
            attachRegistrationWatchers(registration);
          }
          resolveInitialReg?.(registration);
          resolveInitialReg = null;
        },
        onNeedRefresh() {
          setState({ hasWaitingUpdate: true });
        },
        onNeedReload() {
          // Reload is coordinated centrally after IndexedDB flush & controllerchange.
        },
        onRegisterError() {
          resolveInitialReg?.(undefined);
          resolveInitialReg = null;
        },
      });
    } catch {
      resolveInitialReg?.(undefined);
      resolveInitialReg = null;
    }
  };

  const getExistingRegistration = async (): Promise<ServiceWorkerRegistration | undefined> => {
    const sw = getNav().serviceWorker;
    if (!sw) return undefined;

    if (swRegistration) return swRegistration;

    try {
      const direct = await sw.getRegistration();
      if (direct) {
        swRegistration = direct;
        return direct;
      }
    } catch {
      // Fall through to initialRegPromise check
    }

    if (initialRegPromise) {
      const settled = await Promise.race([
        initialRegPromise,
        new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), timeouts.registrationMs)),
      ]);
      if (settled) {
        swRegistration = settled;
        return settled;
      }
    }

    try {
      const retry = await sw.getRegistration();
      if (retry) {
        swRegistration = retry;
      }
      return retry;
    } catch {
      return undefined;
    }
  };

  type InstallOutcome = 'waiting' | 'activated' | 'failed';

  const waitForWorkerInstalled = async (
    registration: ServiceWorkerRegistration,
    worker: ServiceWorker
  ): Promise<InstallOutcome> => {
    const sw = getNav().serviceWorker;

    if (worker.state === 'installed') {
      return sw?.controller ? 'waiting' : 'activated';
    }
    if (worker.state === 'activated') {
      return 'activated';
    }
    if (worker.state === 'redundant') {
      if (registration.waiting) return 'waiting';
      return 'failed';
    }

    return new Promise<InstallOutcome>((resolve) => {
      let finished = false;
      const cleanup = () => {
        clearTimeout(timer);
        worker.removeEventListener('statechange', onStateChange);
      };
      const done = (outcome: InstallOutcome) => {
        if (finished) return;
        finished = true;
        cleanup();
        resolve(outcome);
      };
      const onStateChange = () => {
        if (worker.state === 'installed') {
          done(getNav().serviceWorker?.controller ? 'waiting' : 'activated');
        } else if (worker.state === 'activated') {
          done('activated');
        } else if (worker.state === 'redundant') {
          if (registration.waiting) {
            done('waiting');
          } else {
            done('failed');
          }
        }
      };
      const timer = setTimeout(() => done('failed'), timeouts.installMs);
      worker.addEventListener('statechange', onStateChange);
      onStateChange();
    });
  };

  const activateAndAwaitControl = async (
    registration: ServiceWorkerRegistration,
    candidate: ServiceWorker,
    outcome: Exclude<InstallOutcome, 'failed'>
  ): Promise<boolean> => {
    const sw = getNav().serviceWorker;
    if (!sw) return false;

    await waitForDbWrites(timeouts.dbFlushMs);

    const targetWorker = registration.waiting || candidate;
    if (
      outcome === 'activated' &&
      targetWorker.state === 'activated' &&
      sw.controller === targetWorker
    ) {
      return true;
    }

    const prevController = sw.controller;
    manualActivationInProgress = true;

    const controlled = await new Promise<boolean>((resolve) => {
      let settled = false;
      const cleanup = () => {
        clearTimeout(timer);
        sw.removeEventListener('controllerchange', onControllerChange);
        targetWorker.removeEventListener('statechange', onStateChange);
      };
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(ok);
      };
      const onControllerChange = () => {
        finish(true);
      };
      const onStateChange = () => {
        const currentController = getNav().serviceWorker?.controller;
        if (targetWorker.state === 'activated' && currentController === targetWorker) {
          finish(true);
        } else if (targetWorker.state === 'redundant') {
          if (currentController && currentController !== prevController) {
            finish(true);
          } else {
            finish(false);
          }
        }
      };

      const timer = setTimeout(() => finish(false), timeouts.activationMs);
      sw.addEventListener('controllerchange', onControllerChange);
      targetWorker.addEventListener('statechange', onStateChange);

      const waitingWorker = registration.waiting;
      if (waitingWorker && waitingWorker.state !== 'redundant') {
        try {
          waitingWorker.postMessage({ type: 'SKIP_WAITING' });
        } catch {
          finish(false);
        }
      } else if (targetWorker.state === 'installed') {
        try {
          targetWorker.postMessage({ type: 'SKIP_WAITING' });
        } catch {
          finish(false);
        }
      } else {
        onStateChange();
      }
    });

    if (!controlled) {
      manualActivationInProgress = false;
      return false;
    }

    return true;
  };

  const runUpdateCheck = async (): Promise<PWAUpdateState> => {
    const nav = getNav();
    if (!nav.onLine) {
      return setState({
        status: 'offline',
        message: 'Connect to the internet to check for updates.',
      });
    }

    if (!nav.serviceWorker) {
      return setState({
        status: 'unavailable',
        message: 'Automatic updates are unavailable in this browser.',
      });
    }

    setState({
      status: 'checking',
      message: 'Checking for updates...',
    });

    const registration = await getExistingRegistration();
    if (!registration) {
      return setState({
        status: 'unavailable',
        message: 'Update checking is unavailable in this session.',
      });
    }

    let foundWorker: ServiceWorker | null = null;
    const onUpdateFound = () => {
      if (registration.installing) {
        foundWorker = registration.installing;
      }
    };
    registration.addEventListener('updatefound', onUpdateFound);

    try {
      await withTimeout(registration.update(), timeouts.updateCheckMs, 'UPDATE_CHECK_TIMEOUT');
      // Give the browser one short tick to dispatch any synchronous/microtask updatefound event.
      await new Promise((resolve) => setTimeout(resolve, 60));
    } catch (err) {
      registration.removeEventListener('updatefound', onUpdateFound);
      if (!getNav().onLine) {
        return setState({
          status: 'offline',
          message: 'Connect to the internet to check for updates.',
        });
      }
      const isTimeout = err instanceof Error && err.message === 'UPDATE_CHECK_TIMEOUT';
      return setState({
        status: 'error',
        message: isTimeout
          ? 'Update check timed out. Please try again on a stronger connection.'
          : 'Could not reach the server to check for updates. Your saved data is safe.',
      });
    }

    registration.removeEventListener('updatefound', onUpdateFound);

    const candidate = foundWorker || registration.installing || registration.waiting;
    if (!candidate) {
      return setState({
        status: 'up-to-date',
        message: "You're already up to date.",
        hasWaitingUpdate: false,
      });
    }

    setState({
      status: 'installing',
      message: 'Installing update...',
    });

    const installOutcome = await waitForWorkerInstalled(registration, candidate);
    if (installOutcome === 'failed') {
      return setState({
        status: 'error',
        message: 'Update could not be installed. Your current app and progress are safe.',
      });
    }

    const activeCandidate = registration.waiting || candidate;
    const controlled = await activateAndAwaitControl(registration, activeCandidate, installOutcome);
    if (!controlled) {
      return setState({
        status: 'error',
        message: 'Could not finish activating the update. Please try again.',
      });
    }

    await finalizeAndReloadOnce(true);
    return { ...state };
  };

  const checkAndApplyUpdate = (): Promise<PWAUpdateState> => {
    if (activeUpdatePromise) return activeUpdatePromise;
    activeUpdatePromise = runUpdateCheck().finally(() => {
      activeUpdatePromise = null;
    });
    return activeUpdatePromise;
  };

  const resetTransientStatus = () => {
    if (state.status === 'checking' || state.status === 'installing') return;
    if (state.status !== 'idle') {
      setState({
        status: 'idle',
        message: 'Check for and install the latest version of NXT LVL.',
      });
    }
  };

  const subscribe = (listener: (next: PWAUpdateState) => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const consumeJustUpdatedFlag = (): boolean => {
    const storage = getStorage();
    const flag = readStorage(storage, JUST_UPDATED_FLAG_KEY);
    if (flag === '1') {
      removeStorage(storage, JUST_UPDATED_FLAG_KEY);
      return true;
    }
    return false;
  };

  return {
    init,
    getState: (): PWAUpdateState => ({ ...state }),
    subscribe,
    checkAndApplyUpdate,
    resetTransientStatus,
    consumeJustUpdatedFlag,
  };
}

export const pwaUpdateController = createPwaUpdateController();

export function initPwaUpdater(): void {
  pwaUpdateController.init();
}

export function consumeJustUpdatedFlag(): boolean {
  return pwaUpdateController.consumeJustUpdatedFlag();
}

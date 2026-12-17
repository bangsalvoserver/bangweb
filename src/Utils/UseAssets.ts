import { useCallback, useEffect, useRef } from "react";
import useEvent from "react-use-event-hook";
import { getCardUrl } from "../Scenes/Game/CardView";
import { PLAYER_ROLES, SoundId } from "../Scenes/Game/Model/CardEnums";
import { PreloadAssets } from "../Scenes/Game/Model/GameUpdate";
import { loadAudio, loadImage } from "./FileUtils";
import { getRoleImage } from "../Scenes/Game/RoleView";

const cardImageCache = new Map<string, Promise<HTMLImageElement>>();
export function loadCardImage(name: string) {
    let value = cardImageCache.get(name);
    if (value === undefined) {
        value = loadImage(getCardUrl(name));
        value.catch(() => cardImageCache.delete(name));
        cardImageCache.set(name, value);
    }
    return value;
}

const soundCache = new Map<SoundId, Promise<HTMLAudioElement>>();
export function loadGameSound(name: SoundId) {
    let value = soundCache.get(name);
    if (value === undefined) {
        value = loadAudio(`/sounds/${name}.mp3`);
        value.catch(() => soundCache.delete(name));
        soundCache.set(name, value);
    }
    return value;
}

export function usePlaySound(muteSounds: boolean = false) {
    const currentAudio = useRef<HTMLAudioElement>();

    const clearCurrentAudio = useCallback(() => {
        if (currentAudio.current) {
            currentAudio.current.removeEventListener('ended', clearCurrentAudio);
            currentAudio.current.pause();
            currentAudio.current.currentTime = 0;
            currentAudio.current = undefined;
        }
    }, []);

    useEffect(() => {
        if (muteSounds) {
            clearCurrentAudio();
        }

        return clearCurrentAudio;
    }, [muteSounds, clearCurrentAudio]);

    return useEvent(async (name: SoundId) => {
        if (!muteSounds) {
            clearCurrentAudio();

            const sound = await loadGameSound(name);
            currentAudio.current = sound;

            sound.addEventListener('ended', clearCurrentAudio);
            sound.play();
        }
    });
}

async function asyncTimer(timeout: number): Promise<void> {
    return new Promise((resolve, reject) => {
       setTimeout(resolve, timeout);
    });
}

const PRELOAD_TIMEOUT = 10000;

export async function preloadAssets({ sounds }: PreloadAssets) {
    for (const role of PLAYER_ROLES) {
        loadCardImage(getRoleImage(role));
    }
    for (const sound of sounds) {
        loadGameSound(sound);
    }

    const allPromises: Promise<HTMLElement>[] = [];
    cardImageCache.forEach(promise => allPromises.push(promise));
    soundCache.forEach(promise => allPromises.push(promise));

    return Promise.race([
        Promise.allSettled(allPromises),
        asyncTimer(PRELOAD_TIMEOUT)
    ]);
}

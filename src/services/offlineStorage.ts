/**
 * Offline Storage Service for KNS Jellyfin Client
 * Uses window.jsmediatags CDN for robust MP3 album art thumbnail & metadata extraction.
 */

import { MediaItem } from './jellyfinApi';

const DB_NAME = 'kns_offline_db_v5';
const DB_VERSION = 1;
const STORE_DOWNLOADS = 'account_scoped_downloads';
const STORE_LOCAL_FILES = 'local_imported_files';
const STORE_PLAYLISTS = 'user_playlists';
const STORE_PROGRESS = 'playback_progress';

export interface AccountScopedDownload {
  compositeKey: string;
  serverUrl: string;
  userId: string;
  itemId: string;
  item: MediaItem;
  blob: Blob;
  mimeType: string;
  status: 'ready' | 'downloading' | 'failed';
  progress: number;
  errorMessage?: string;
  downloadedAt: number;
  size: number;
  playbackPositionTicks?: number;
}

export interface LocalImportedFile {
  id: string;
  name: string;
  title?: string;
  artist?: string;
  type: 'audio' | 'video' | 'other';
  blob: Blob;
  size: number;
  importedAt: number;
  coverUrl?: string; // extracted base64 image or gradient
}

export interface UserPlaylist {
  id: string;
  name: string;
  songIds: string[];
  createdAt: number;
}

class AccountScopedOfflineStorage {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private getDB(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
        request.onupgradeneeded = (event) => {
          const db = (event.target as IDBOpenDBRequest).result;
          if (!db.objectStoreNames.contains(STORE_DOWNLOADS)) {
            db.createObjectStore(STORE_DOWNLOADS, { keyPath: 'compositeKey' });
          }
          if (!db.objectStoreNames.contains(STORE_LOCAL_FILES)) {
            db.createObjectStore(STORE_LOCAL_FILES, { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains(STORE_PLAYLISTS)) {
            db.createObjectStore(STORE_PLAYLISTS, { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains(STORE_PROGRESS)) {
            db.createObjectStore(STORE_PROGRESS, { keyPath: 'compositeKey' });
          }
        };
      });
    }
    return this.dbPromise;
  }

  private getCompositeKey(serverUrl: string, userId: string, itemId: string): string {
    const cleanServer = serverUrl.replace(/\/$/, '').toLowerCase();
    return `${cleanServer}_${userId}_${itemId}`;
  }

  public async saveDownload(
    serverUrl: string,
    userId: string,
    item: MediaItem,
    blob: Blob,
    status: 'ready' | 'downloading' | 'failed' = 'ready',
    progress: number = 100,
    errorMessage?: string
  ): Promise<void> {
    const db = await this.getDB();
    const compositeKey = this.getCompositeKey(serverUrl || 'https://kn.kevx.qzz.io', userId || 'guest', item.Id);

    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_DOWNLOADS, 'readwrite');
      const store = transaction.objectStore(STORE_DOWNLOADS);
      const record: AccountScopedDownload = {
        compositeKey,
        serverUrl: (serverUrl || 'https://kn.kevx.qzz.io').replace(/\/$/, ''),
        userId: userId || 'guest',
        itemId: item.Id,
        item,
        blob,
        mimeType: blob.type || 'video/mp4',
        status,
        progress,
        errorMessage,
        downloadedAt: Date.now(),
        size: blob.size
      };
      const request = store.put(record);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  public async getDownload(itemId: string, serverUrl?: string, userId?: string): Promise<AccountScopedDownload | undefined> {
    const db = await this.getDB();
    const cleanServer = (serverUrl || 'https://kn.kevx.qzz.io').replace(/\/$/, '').toLowerCase();
    const cleanUser = userId || 'guest';
    const compositeKey = this.getCompositeKey(cleanServer, cleanUser, itemId);

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_DOWNLOADS, 'readonly');
      const store = transaction.objectStore(STORE_DOWNLOADS);
      const request = store.get(compositeKey);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  public async getAllDownloads(): Promise<AccountScopedDownload[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_DOWNLOADS, 'readonly');
      const store = transaction.objectStore(STORE_DOWNLOADS);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  public async getAllDownloadsForUser(serverUrl: string, userId: string): Promise<AccountScopedDownload[]> {
    const db = await this.getDB();
    const cleanServer = (serverUrl || 'https://kn.kevx.qzz.io').replace(/\/$/, '').toLowerCase();
    const cleanUser = userId || 'guest';

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_DOWNLOADS, 'readonly');
      const store = transaction.objectStore(STORE_DOWNLOADS);
      const request = store.getAll();
      request.onsuccess = () => {
        const all: AccountScopedDownload[] = request.result || [];
        const scoped = all.filter(
          (d) => d.serverUrl.toLowerCase() === cleanServer && d.userId === cleanUser
        );
        resolve(scoped);
      };
      request.onerror = () => reject(request.error);
    });
  }

  public async removeDownload(itemId: string, serverUrl?: string, userId?: string): Promise<void> {
    const db = await this.getDB();
    const cleanServer = (serverUrl || 'https://kn.kevx.qzz.io').replace(/\/$/, '').toLowerCase();
    const cleanUser = userId || 'guest';
    const compositeKey = this.getCompositeKey(cleanServer, cleanUser, itemId);

    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_DOWNLOADS, 'readwrite');
      const store = transaction.objectStore(STORE_DOWNLOADS);
      const request = store.delete(compositeKey);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  public async saveLocalFile(file: File): Promise<LocalImportedFile> {
    const id = `local-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const fileType = file.type.startsWith('audio') ? 'audio' : file.type.startsWith('video') ? 'video' : 'other';
    const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_.-]/g, ' ');

    const fallbackGradient = 'from-purple-600 to-indigo-800';

    return new Promise<LocalImportedFile>((resolve) => {
      const jsmediatags = (window as any).jsmediatags;
      if (!jsmediatags) {
        // Fallback if CDN not loaded
        const record: LocalImportedFile = {
          id,
          name: file.name,
          title: cleanName,
          artist: 'Unknown Artist',
          type: fileType,
          blob: file,
          size: file.size,
          importedAt: Date.now(),
          coverUrl: fallbackGradient
        };
        this.persistLocalFile(record).then(() => resolve(record));
        return;
      }

      jsmediatags.read(file, {
        onSuccess: (tag: any) => {
          const { title, artist, picture } = tag.tags || {};
          let coverUrl: string | undefined = undefined;

          if (picture) {
            let base64String = '';
            for (let i = 0; i < picture.data.length; i++) {
              base64String += String.fromCharCode(picture.data[i]);
            }
            coverUrl = `data:${picture.format};base64,${window.btoa(base64String)}`;
          } else {
            coverUrl = fallbackGradient;
          }

          const record: LocalImportedFile = {
            id,
            name: file.name,
            title: title || cleanName,
            artist: artist || 'Unknown Artist',
            type: fileType,
            blob: file,
            size: file.size,
            importedAt: Date.now(),
            coverUrl
          };

          this.persistLocalFile(record).then(() => resolve(record));
        },
        onError: () => {
          const record: LocalImportedFile = {
            id,
            name: file.name,
            title: cleanName,
            artist: 'Unknown Artist',
            type: fileType,
            blob: file,
            size: file.size,
            importedAt: Date.now(),
            coverUrl: fallbackGradient
          };
          this.persistLocalFile(record).then(() => resolve(record));
        }
      });
    });
  }

  private async persistLocalFile(record: LocalImportedFile): Promise<void> {
    const db = await this.getDB();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_LOCAL_FILES, 'readwrite');
      const store = transaction.objectStore(STORE_LOCAL_FILES);
      const request = store.put(record);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  public async getAllLocalFiles(): Promise<LocalImportedFile[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_LOCAL_FILES, 'readonly');
      const store = transaction.objectStore(STORE_LOCAL_FILES);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  public async removeLocalFile(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_LOCAL_FILES, 'readwrite');
      const store = transaction.objectStore(STORE_LOCAL_FILES);
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  public async saveProgressLocally(itemId: string, positionTicks: number, durationTicks?: number, serverUrl?: string, userId?: string): Promise<void> {
    const db = await this.getDB();
    const cleanServer = (serverUrl || 'https://kn.kevx.qzz.io').replace(/\/$/, '').toLowerCase();
    const cleanUser = userId || 'guest';
    const compositeKey = this.getCompositeKey(cleanServer, cleanUser, itemId);

    const existing = await this.getDownload(itemId, cleanServer, cleanUser);
    if (existing) {
      existing.playbackPositionTicks = positionTicks;
      await this.saveDownload(cleanServer, cleanUser, existing.item, existing.blob, existing.status, existing.progress);
    }
  }

  public async createPlaylist(name: string): Promise<UserPlaylist> {
    const db = await this.getDB();
    const id = `playlist-${Date.now()}`;
    const record: UserPlaylist = {
      id,
      name,
      songIds: [],
      createdAt: Date.now()
    };
    return new Promise<UserPlaylist>((resolve, reject) => {
      const transaction = db.transaction(STORE_PLAYLISTS, 'readwrite');
      const store = transaction.objectStore(STORE_PLAYLISTS);
      const request = store.put(record);
      request.onsuccess = () => resolve(record);
      request.onerror = () => reject(request.error);
    });
  }

  public async getAllPlaylists(): Promise<UserPlaylist[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_PLAYLISTS, 'readonly');
      const store = transaction.objectStore(STORE_PLAYLISTS);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  public async updatePlaylist(playlist: UserPlaylist): Promise<void> {
    const db = await this.getDB();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_PLAYLISTS, 'readwrite');
      const store = transaction.objectStore(STORE_PLAYLISTS);
      const request = store.put(playlist);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  public async deletePlaylist(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_PLAYLISTS, 'readwrite');
      const store = transaction.objectStore(STORE_PLAYLISTS);
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
}

export const offlineStorage = new AccountScopedOfflineStorage();

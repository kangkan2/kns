export interface JellyfinAuthResult {
  AccessToken: string;
  ServerId: string;
  User: {
    Id: string;
    Name: string;
    ServerId: string;
  };
}

export interface MediaItem {
  Id: string;
  Name: string;
  ServerId?: string;
  RunTimeTicks?: number;
  Type: string;
  MediaType?: string;
  ImageTags?: {
    Primary?: string;
    Backdrop?: string;
    Logo?: string;
  };
  BackdropImageTags?: {
    Primary?: string;
    Backdrop?: string;
    [key: string]: any;
  };
  SeriesName?: string;
  CommunityRating?: number;
  ProductionYear?: number;
  Overview?: string;
  AlbumArtist?: string;
  Artists?: string[];
  MediaSources?: Array<{
    Id: string;
    Container: string;
    Size?: number;
  }>;
}

export class JellyfinApiService {
  private serverUrl: string = 'https://kn.kevx.qzz.io';
  private accessToken: string | null = localStorage.getItem('kns_access_token');
  private userId: string | null = localStorage.getItem('kns_user_id');

  constructor() {
    const savedServer = localStorage.getItem('kns_server_url');
    if (savedServer) {
      this.serverUrl = savedServer.replace(/\/$/, '');
    }
  }

  public getServerUrl(): string {
    return this.serverUrl;
  }

  public setServerUrl(url: string) {
    this.serverUrl = url.replace(/\/$/, '');
    localStorage.setItem('kns_server_url', this.serverUrl);
  }

  public getAccessToken(): string | null {
    return this.accessToken;
  }

  public getUserId(): string {
    if (!this.userId) {
      this.userId = localStorage.getItem('kns_user_id') || 'guest';
    }
    return this.userId;
  }

  public setCredentials(token: string, userId: string) {
    this.accessToken = token;
    this.userId = userId;
    localStorage.setItem('kns_access_token', token);
    localStorage.setItem('kns_user_id', userId);
  }

  public clearCredentials() {
    this.accessToken = null;
    this.userId = null;
    localStorage.removeItem('kns_access_token');
    localStorage.removeItem('kns_user_id');
  }

  private getHeaders(): HeadersInit {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Emby-Authorization': `MediaBrowser Client="KNS", Device="Web Browser", DeviceId="kns-client-${Math.random().toString(36).substring(2)}", Version="10.8.0"`
    };
    if (this.accessToken) {
      headers['X-Emby-Token'] = this.accessToken;
      headers['Authorization'] = `MediaBrowser Client="KNS", Device="Web Browser", DeviceId="kns-client", Version="10.8.0", Token="${this.accessToken}"`;
    }
    return headers;
  }

  public async pingServer(): Promise<boolean> {
    try {
      const res = await fetch(`${this.serverUrl}/system/info/public`, {
        method: 'GET',
        headers: this.getHeaders(),
        signal: AbortSignal.timeout(5000)
      });
      return res.ok;
    } catch {
      try {
        const res2 = await fetch(`${this.serverUrl}/system/info`, {
          method: 'GET',
          headers: this.getHeaders(),
          signal: AbortSignal.timeout(5000)
        });
        return res2.ok;
      } catch {
        return false;
      }
    }
  }

  public async authenticate(username: string, pw: string): Promise<JellyfinAuthResult> {
    const res = await fetch(`${this.serverUrl}/Users/AuthenticateByName`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Emby-Authorization': 'MediaBrowser Client="KNS", Device="Web Browser", DeviceId="kns-client", Version="10.8.0"'
      },
      body: JSON.stringify({
        Username: username,
        Pw: pw
      })
    });
    if (!res.ok) throw new Error('Authentication failed. Check credentials.');
    const data: JellyfinAuthResult = await res.json();
    this.setCredentials(data.AccessToken, data.User.Id);
    return data;
  }

  public async getLibraries(): Promise<MediaItem[]> {
    const uid = this.getUserId();
    try {
      const res = await fetch(`${this.serverUrl}/Users/${uid}/Views`, {
        headers: this.getHeaders()
      });
      if (!res.ok) throw new Error('Failed views');
      const data = await res.json();
      return data.Items || [];
    } catch {
      try {
        const pubRes = await fetch(`${this.serverUrl}/Items?Recursive=true&IncludeItemTypes=Audio&Limit=50`, {
          headers: this.getHeaders()
        });
        if (!pubRes.ok) return [];
        const pubData = await pubRes.json();
        return pubData.Items || [];
      } catch {
        return [];
      }
    }
  }

  public async getItems(params?: {
    parentId?: string;
    includeItemTypes?: string;
    searchTerm?: string;
    limit?: number;
    sortBy?: string;
    sortOrder?: string;
  }): Promise<MediaItem[]> {
    const uid = this.getUserId();
    const queryParams = new URLSearchParams();
    queryParams.append('userId', uid);
    queryParams.append('Recursive', 'true');
    if (params?.parentId) queryParams.append('ParentId', params.parentId);
    if (params?.includeItemTypes) queryParams.append('IncludeItemTypes', params.includeItemTypes);
    if (params?.searchTerm) queryParams.append('SearchTerm', params.searchTerm);
    if (params?.limit) queryParams.append('Limit', params.limit.toString());
    if (params?.sortBy) queryParams.append('SortBy', params.sortBy);
    if (params?.sortOrder) queryParams.append('SortOrder', params.sortOrder);
    queryParams.append('Fields', 'Overview,PrimaryImageAspectRatio,UserData,MediaSources,ProductionYear,RunTimeTicks');

    try {
      const res = await fetch(`${this.serverUrl}/Users/${uid}/Items?${queryParams.toString()}`, {
        headers: this.getHeaders()
      });
      if (!res.ok) throw new Error('Failed user items');
      const data = await res.json();
      return data.Items || [];
    } catch {
      try {
        const pubUrl = new URL(`${this.serverUrl}/Items`);
        pubUrl.searchParams.append('Recursive', 'true');
        if (params?.includeItemTypes) pubUrl.searchParams.append('IncludeItemTypes', params.includeItemTypes);
        if (params?.searchTerm) pubUrl.searchParams.append('SearchTerm', params.searchTerm);
        if (params?.limit) pubUrl.searchParams.append('Limit', params.limit.toString());
        const pubRes = await fetch(pubUrl.toString(), { headers: this.getHeaders() });
        if (!pubRes.ok) return [];
        const pubData = await pubRes.json();
        return pubData.Items || [];
      } catch {
        return [];
      }
    }
  }

  public async getItem(itemId: string): Promise<MediaItem> {
    const uid = this.getUserId();
    try {
      const res = await fetch(`${this.serverUrl}/Users/${uid}/Items/${itemId}`, {
        headers: this.getHeaders()
      });
      if (!res.ok) throw new Error('Failed item details');
      return await res.json();
    } catch {
      const pubRes = await fetch(`${this.serverUrl}/Items/${itemId}`, {
        headers: this.getHeaders()
      });
      if (!pubRes.ok) throw new Error('Failed to fetch item details');
      return await pubRes.json();
    }
  }

  public getImageUrl(itemId: string, tag?: string, type: 'Primary' | 'Backdrop' = 'Primary'): string {
    const tagParam = tag ? `&tag=${tag}` : '';
    return `${this.serverUrl}/Items/${itemId}/Images/${type}?maxWidth=800${tagParam}&api_key=${this.accessToken || ''}`;
  }

  public getStreamUrl(itemId: string): string {
    return `${this.serverUrl}/Videos/${itemId}/stream?static=true&api_key=${this.accessToken || ''}`;
  }

  public async downloadItemBlob(itemId: string): Promise<Blob> {
    const streamUrl = this.getStreamUrl(itemId);
    const res = await fetch(streamUrl, {
      headers: this.getHeaders()
    });
    if (!res.ok) throw new Error('Failed to download media stream');
    return await res.blob();
  }

  public async reportPlaybackStart(itemId: string, positionTicks: number = 0) {
    if (!this.userId) return;
    try {
      await fetch(`${this.serverUrl}/Sessions/Playing`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          ItemId: itemId,
          PositionTicks: positionTicks,
          IsPaused: false
        })
      });
    } catch (e) {
      console.warn('Failed to report playback start', e);
    }
  }

  public async reportPlaybackProgress(itemId: string, positionTicks: number, isPaused: boolean = false) {
    if (!this.userId) return;
    try {
      await fetch(`${this.serverUrl}/Sessions/Playing/Progress`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          ItemId: itemId,
          PositionTicks: positionTicks,
          IsPaused: isPaused
        })
      });
    } catch (e) {
      console.warn('Failed to report playback progress', e);
    }
  }

  public async reportPlaybackStopped(itemId: string, positionTicks: number) {
    if (!this.userId) return;
    try {
      await fetch(`${this.serverUrl}/Sessions/Playing/Stopped`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          ItemId: itemId,
          PositionTicks: positionTicks
        })
      });
    } catch (e) {
      console.warn('Failed to report playback stopped', e);
    }
  }
}

export const jellyfinApi = new JellyfinApiService();

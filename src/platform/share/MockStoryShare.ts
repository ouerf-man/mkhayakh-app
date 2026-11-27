import type { StoryShare } from '../StoryShare';

export class MockStoryShare implements StoryShare {
  instagram: boolean;
  calls: { method: string; args: unknown }[] = [];
  constructor(o: { instagram?: boolean } = {}) {
    this.instagram = o.instagram ?? true;
  }
  async canShareToInstagram() {
    return this.instagram;
  }
  async shareToInstagramStory(args: { backgroundUri: string; stickerUri: string; topColor: string; bottomColor: string }) {
    this.calls.push({ method: 'shareToInstagramStory', args });
    return true;
  }
  async shareImage(args: { uri: string; message: string }) {
    this.calls.push({ method: 'shareImage', args });
    return true;
  }
}

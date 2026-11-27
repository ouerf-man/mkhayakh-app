import type { StoryShare } from '../StoryShare';

export class MockStoryShare implements StoryShare {
  instagram: boolean;
  calls: { method: string; args: unknown }[] = [];
  storyResult: boolean;
  constructor(o: { instagram?: boolean; storyResult?: boolean } = {}) {
    this.instagram = o.instagram ?? true;
    this.storyResult = o.storyResult ?? true;
  }
  async canShareToInstagram() {
    return this.instagram;
  }
  async shareToInstagramStory(args: { backgroundUri: string; stickerUri: string; topColor: string; bottomColor: string }) {
    this.calls.push({ method: 'shareToInstagramStory', args });
    return this.storyResult;
  }
  async shareImage(args: { uri: string; message: string }) {
    this.calls.push({ method: 'shareImage', args });
    return true;
  }
}

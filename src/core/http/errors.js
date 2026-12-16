export class HttpError extends Error {
  constructor(message, { status = 0, url = '' } = {}) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.url = url;
  }
}

export class RobotsBlockedError extends Error {
  constructor(url) {
    super(`robots.txt no permite rastrear ${url}`);
    this.name = 'RobotsBlockedError';
    this.url = url;
  }
}

let frame = '';
export function setVideoFrame(url) {
  frame = url;
}
export function takeVideoFrame() {
  const url = frame;
  frame = '';
  return url;
}

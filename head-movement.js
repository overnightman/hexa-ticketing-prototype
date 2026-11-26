const headPrompts = [
  ["center","Center your face in the preview and hold still."],
  ["left","Move your head toward the left side of the preview."],
  ["right","Now move your head toward the right side of the preview."]
];
let classifyFace;

function watchHeadMovement(video, report, complete) {
  if (!video.videoWidth || !video.videoHeight) throw new Error("Waiting for camera frames");
  const scale = Math.min(1,192 / Math.max(video.videoWidth,video.videoHeight));
  const width = Math.round(video.videoWidth * scale);
  const height = Math.round(video.videoHeight * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d",{willReadFrequently:true});
  if (!context) throw new Error("Camera frame processing is unavailable");

  const pixels = new Uint8Array(width * height);
  const frame = {pixels,nrows:height,ncols:width,ldim:width};
  const shortSide = Math.min(width,height);
  const options = {shiftfactor:0.12,scalefactor:1.15,minsize:Math.max(16,Math.round(shortSide * 0.18)),maxsize:shortSide * 0.9};
  classifyFace ??= pico.unpack_cascade(Uint8Array.from(atob("/* PICO_FACE_MODEL */"),char => char.charCodeAt(0)));
  const deadline = performance.now() + 25000;
  let step = 0;
  let stableFrames = 0;
  let lastFrameTime = -1;
  let centeredX, requiredShift;

  function sample() {
    if (performance.now() >= deadline) {
      finish(false,"Head movement timed out. Keep your face in view and try again.");
      return;
    }
    if (video.readyState < 2 || video.currentTime === lastFrameTime) return;
    lastFrameTime = video.currentTime;

    context.drawImage(video,0,0,width,height);
    const rgba = context.getImageData(0,0,width,height).data;
    for (let index = 0; index < pixels.length; index++) {
      const offset = index * 4;
      pixels[index] = 0.299 * rgba[offset] + 0.587 * rgba[offset+1] + 0.114 * rgba[offset+2];
    }
    const candidates = pico.run_cascade(frame,classifyFace,options);
    const faces = pico.cluster_detections(candidates,0.2).filter(face => face[3] >= 24);
    const [direction,prompt] = headPrompts[step];

    if (faces.length !== 1) {
      stableFrames = 0;
      report(direction,faces.length ? "Keep just one face in the preview." : prompt);
      return;
    }
    report(direction,prompt);

    const [,faceColumn,faceSize] = faces[0];
    const x = 1 - faceColumn / width; // The visible camera preview is mirrored.
    const inPosition = step === 0 ? Math.abs(x - 0.5) <= 0.16 :
      step === 1 ? x <= centeredX - requiredShift : x >= centeredX + requiredShift;
    stableFrames = inPosition ? stableFrames + 1 : 0;
    if (stableFrames < 2) return;

    if (step === 0) {
      centeredX = x;
      requiredShift = Math.max(0.085,Math.min(0.14,0.32 * faceSize / width));
    }
    step++;
    stableFrames = 0;
    if (step === headPrompts.length) finish(true);
    else report(...headPrompts[step]);
  }

  function finish(passed,message) {
    clearInterval(timer);
    complete(passed,message);
  }

  report(...headPrompts[0]);
  const timer = setInterval(() => {
    try {
      sample();
    } catch {
      finish(false,"The camera frames couldn’t be read. Try again.");
    }
  },125);
  return () => clearInterval(timer);
}
